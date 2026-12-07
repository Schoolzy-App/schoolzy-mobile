import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { queryKeys } from "@/hooks/queries/queryKeys";
import { ensureFeatures } from "@/hooks/queries/useFeatures";
import {
  busTrackingOffError,
  isBusTrackingOffError,
} from "@/hooks/useBusTrackingFeature";
import { queryClient } from "@/providers/QueryProvider";
import { authApi, setUnauthorizedHandler } from "@/services/api";
import {
  clearBiometricEnrollment,
  getEnrollment,
  readBiometricToken,
  setLastLoginIdentifier,
} from "@/services/biometric";
import { stopTracking } from "@/services/busTrip/tracker";
import { getDeviceId } from "@/services/deviceId";
import {
  onTokenRefresh,
  registerDeviceToken,
  registerForPushNotifications,
  unregisterForPushNotifications,
} from "@/services/notifications";
import { ApiError, type AppRole, type AuthSession, type AuthUser } from "@/types/api";
import { DEMO_MODE, DEMO_STUDENT } from "@/services/demo/demoMode";
import { resolveAppRole } from "@/utils/appRole";
import { createLogger } from "@/utils/logger";

const log = createLogger("auth");

// ─── Context ──────────────────────────────────────────────────────────────────
interface AuthContextValue {
  /** Whether the user is currently signed in. */
  authenticated: boolean;
  /** The signed-in user, when the login response exposed one. */
  user: AuthUser | null;
  /**
   * Which app to show: the parent app, the student app or the bus tracking
   * mode. Null only while signed out. Derived from the login response's
   * `UserType`.
   */
  role: AppRole | null;
  /** True until the persisted session has been restored on app start. */
  isRestoring: boolean;
  /** True while a login request is in flight. */
  isLoggingIn: boolean;
  /** Sign in with email + password. Throws `ApiError` on failure. */
  login: (email: string, password: string) => Promise<void>;
  /**
   * Sign in with the device's biometric credential. One scan: reading the
   * credential is the prompt.
   * - `"cancelled"`: the scan was cancelled or failed; nothing changed.
   * - `"invalidated"`: the device's biometrics changed; enrollment cleared.
   * - `"rejected"`: the server refused the credential (401 — e.g. the password
   *   changed); enrollment cleared.
   * Throws `ApiError` for anything else (network, lockout, …); enrollment kept.
   */
  loginWithBiometric: (
    label: string,
  ) => Promise<"ok" | "cancelled" | "invalidated" | "rejected">;
  /** Sign out, clear tokens and drop all cached server state. */
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Shown when an account type the app has no version for signs in. */
const UNSUPPORTED_ACCOUNT_MESSAGE =
  "This account type can't be used in the app yet.";

/** Shown when a student signs in while the school has the student app off. */
const STUDENT_APP_OFF_MESSAGE =
  "The student app is turned off by your school. Contact the school if you need it.";

/** A server refusal because the school turned the student app off. */
function asStudentAppOff(error: unknown): unknown {
  return error instanceof ApiError && error.disabledFeature === "studentApp"
    ? new ApiError(STUDENT_APP_OFF_MESSAGE, 403, error.errors, false, "studentApp")
    : error;
}

/**
 * Refuses a freshly issued session whose account type has no app (teacher,
 * staff, …). The server refuses those too; this is the app's own check, so a
 * new server-side type can never land in the parent app by default.
 */
async function assertSupportedRole(session: AuthSession): Promise<AppRole> {
  const role = resolveAppRole(session.user);
  // A bus phone while the school has bus tracking off: the server refuses the
  // login itself (403 FeatureDisabled); this covers a server that let it
  // through. Only a known "off" refuses: unknown switches leave it to the API.
  if (role === "bus" && (await ensureFeatures())?.busTracking === false) {
    log.warn("bus tracking is turned off by the school — discarding bus session");
    await authApi.logout().catch(() => undefined);
    throw busTrackingOffError();
  }

  // The school's switch. Usually the server already refused the login; this
  // covers a server that doesn't check yet. Unknown switches (offline, never
  // fetched) let the server decide.
  if (role === "student") {
    const features = await ensureFeatures();
    if (features && !features.studentApp) {
      log.warn("student app is turned off by the school — discarding session");
      await authApi.logout().catch(() => {
        /* tokens are cleared locally either way */
      });
      throw new ApiError(STUDENT_APP_OFF_MESSAGE, 403, [], false, "studentApp");
    }
  }

  if (role) return role;
  log.warn("unsupported account type — discarding session", {
    userType: session.user?.userType,
  });
  await authApi.logout().catch(() => {
    /* tokens are cleared locally either way */
  });
  throw new ApiError(UNSUPPORTED_ACCOUNT_MESSAGE, 403);
}

/**
 * Push is for parents and students. A bus login gets 403
 * AccountTypeNotAllowed on the device endpoints, so it never registers
 * (or unregisters) a device.
 */
const wantsPush = (user: AuthUser | null) => resolveAppRole(user) !== "bus";

// ─── Provider ─────────────────────────────────────────────────────────────────
interface AuthProviderProps {
  children: React.ReactNode;
  /** Optional initial state — useful for tests or feature toggles. */
  initialAuthenticated?: boolean;
}

export function AuthProvider({
  children,
  initialAuthenticated = false,
}: AuthProviderProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  /** Local teardown — no server call. Used by both logout and 401 handling. */
  const clearSession = useCallback(() => {
    log.info("clearing local session + query cache");
    setAuthenticated(false);
    setUser(null);
    // A bus phone that signs out must not keep sending its location.
    void stopTracking("signedOut");
    // Drop cached server state so the next account never sees stale data.
    // The feature switches are the school's, not the account's: keep them so
    // the login screen doesn't lose them (useFeatureSwitchesSync refetches).
    const features = queryClient.getQueryData(queryKeys.features.all);
    queryClient.clear();
    if (features) queryClient.setQueryData(queryKeys.features.all, features);
  }, []);

  // ── Restore a persisted session on start ────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    (async () => {
      // Demo mode (dev bundles only): start signed in as a made-up student.
      if (DEMO_MODE) {
        log.info("demo mode — signed in as a demo student, no server");
        setUser(DEMO_STUDENT);
        setAuthenticated(true);
        setIsRestoring(false);
        return;
      }
      try {
        const session = await authApi.restoreSession();
        if (cancelled) return;

        log.info(
          session
            ? `session restored for ${session.user?.email ?? "(unknown user)"}`
            : "no stored session — showing login",
        );

        if (session && !resolveAppRole(session.user)) {
          // A stored session with a type the app can't show: drop it.
          log.warn("stored session has an unsupported account type — signing out");
          await authApi.logout().catch(() => undefined);
          return;
        }

        if (session) {
          setUser(session.user);
          setAuthenticated(true);
          // Re-assert the device token — it may have rotated while signed out.
          if (wantsPush(session.user)) void registerForPushNotifications();
        }
      } finally {
        if (!cancelled) setIsRestoring(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // ── Tear the session down when a refresh fails anywhere in the app ──────
  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  // ── Re-register whenever Firebase rotates the FCM token ─────────────────
  useEffect(() => {
    if (!authenticated || !wantsPush(user)) return;
    const unsubscribe = onTokenRefresh((token) => {
      void registerDeviceToken(token);
    });
    return unsubscribe;
  }, [authenticated, user]);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoggingIn(true);
    try {
      log.info(`login attempt for ${email}`);
      const session = await authApi.login({ email, password }).catch((e) => {
        throw asStudentAppOff(e);
      });
      await assertSupportedRole(session);
      log.info("login succeeded ✓", {
        user: session.user,
        hasRefreshToken: !!session.tokens.refreshToken,
        expiresAt: session.tokens.expiresAt,
      });

      /**
       * Biometric enrollment belongs to whoever turned it on. A different
       * parent signing in on this phone must not keep a button that would
       * sign them in as someone else, so it is dropped here. Best-effort: a
       * keychain hiccup must not fail a login that already succeeded.
       */
      try {
        const id = email.trim().toLowerCase();
        const enrollment = await getEnrollment();
        if (enrollment && enrollment.identifier !== id) {
          log.info("different account signed in — clearing biometric enrollment");
          await clearBiometricEnrollment();
        }
        await setLastLoginIdentifier(id);
      } catch (e) {
        log.warn("could not update biometric enrollment after login", {
          message: (e as Error)?.message,
        });
      }

      setUser(session.user);
      setAuthenticated(true);

      // Fire-and-forget: a push-registration failure must not fail the login.
      if (wantsPush(session.user)) void registerForPushNotifications();
    } catch (e) {
      log.error("login failed ✕", { message: (e as Error)?.message });
      // The bus login answers 403 FeatureDisabled while the module is off.
      if (isBusTrackingOffError(e)) throw busTrackingOffError();
      throw e;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  /**
   * Exchanges the device-bound biometric credential for a brand-new session.
   * The password is never on the device, and logout does not affect this
   * credential — only the server (password change, revoke, expiry) or the
   * device (biometrics changed) can end it.
   */
  const loginWithBiometric = useCallback(async (label: string) => {
    const read = await readBiometricToken(label);
    if (read.status === "cancelled") {
      log.info("biometric scan cancelled (error code/message in the biometric log)");
      return "cancelled" as const;
    }
    if (read.status === "invalidated") {
      log.warn("biometric credential unreadable — device biometrics changed");
      await clearBiometricEnrollment();
      return "invalidated" as const;
    }

    setIsLoggingIn(true);
    try {
      const session = await authApi
        .biometricLogin(await getDeviceId(), read.token)
        .catch((e) => {
          throw asStudentAppOff(e);
        });
      await assertSupportedRole(session);
      log.info("biometric login succeeded ✓", {
        user: session.user,
        hasRefreshToken: !!session.tokens.refreshToken,
      });
      setUser(session.user);
      setAuthenticated(true);

      // Fire-and-forget: a push-registration failure must not fail the login.
      if (wantsPush(session.user)) void registerForPushNotifications();
      return "ok" as const;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        log.warn("biometric credential rejected by server — clearing enrollment");
        await clearBiometricEnrollment();
        return "rejected" as const;
      }
      log.error("biometric login failed ✕", { message: (e as Error)?.message });
      if (isBusTrackingOffError(e)) throw busTrackingOffError();
      throw e;
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    log.info("logging out");
    try {
      // Unregister first: the call is authenticated, so it has to happen
      // before the tokens are cleared.
      if (wantsPush(user)) await unregisterForPushNotifications();
      await authApi.logout();
      log.info("logout complete ✓");
    } catch (e) {
      log.error("logout call failed — clearing session anyway", {
        message: (e as Error)?.message,
      });
    } finally {
      clearSession();
    }
  }, [clearSession, user]);

  const role = authenticated ? resolveAppRole(user) : null;

  const value = useMemo<AuthContextValue>(
    () => ({
      authenticated,
      user,
      role,
      isRestoring,
      isLoggingIn,
      login,
      loginWithBiometric,
      logout,
    }),
    [
      authenticated,
      user,
      role,
      isRestoring,
      isLoggingIn,
      login,
      loginWithBiometric,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
