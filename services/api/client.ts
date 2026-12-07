import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";

import {
  ApiError,
  FEATURE_DISABLED_ERROR,
  FEATURE_DISABLED_MESSAGE,
  type ApiResponse,
  type AuthTokens,
} from "@/types/api";
import { createIdempotencyKey } from "@/utils/idempotency";
import { createLogger } from "@/utils/logger";

import {
  API_BASE_URL,
  API_TIMEOUT_MS,
  API_VERSION,
  ROUTES,
  isMobileRoute,
} from "./config";
import { tokenStorage } from "./tokenStorage";
import { demoAdapter } from "../demo/demoAdapter";
import { DEMO_MODE } from "../demo/demoMode";

const log = createLogger("api");

/**
 * Per-request flags callers may set. `_skipBodyLog` keeps the request and
 * response bodies out of the log entirely — for calls whose body is a secret
 * the redaction list may not know about (the biometric credential).
 */
export type RequestFlags = {
  _skipBodyLog?: boolean;
};

/**
 * Marks a request as already retried so a failed refresh can't loop, and
 * carries the start time so responses can report their duration.
 */
type RetriableConfig = InternalAxiosRequestConfig &
  RequestFlags & {
    _retried?: boolean;
    _startedAt?: number;
  };

/**
 * Called when the session can no longer be recovered (refresh failed or no
 * refresh token). `AuthContext` registers a handler here so a 401 anywhere in
 * the app tears the session down exactly once.
 */
type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

/**
 * Called when any endpoint answers 403 FeatureDisabled, so the app re-reads
 * the school's switches and hides the module. Registered by the query layer.
 */
type FeatureDisabledHandler = (feature: string) => void;
let onFeatureDisabled: FeatureDisabledHandler | null = null;

export function setFeatureDisabledHandler(handler: FeatureDisabledHandler | null) {
  onFeatureDisabled = handler;
}

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
  headers: { Accept: "application/json" },
});

// Demo mode (dev bundles only): answer from local made-up data, no network.
if (DEMO_MODE) api.defaults.adapter = demoAdapter;

// ─── Request: attach bearer token + api-version ──────────────────────────────
api.interceptors.request.use((config) => {
  const tokens = tokenStorage.getCached();
  if (tokens?.accessToken) {
    config.headers.set("Authorization", `Bearer ${tokens.accessToken}`);
  }

  // Only the /api/mobile/* surface declares the api-version query parameter.
  if (config.url && isMobileRoute(config.url)) {
    config.params = { "api-version": API_VERSION, ...(config.params ?? {}) };
  }

  /**
   * Idempotency-Key on every mutating request.
   *
   * The backend rejects commands without one ("Invalid Idempotency-Key", 400) —
   * it is not limited to payments. Adding it here covers every write, including
   * ones added later, and is harmless on endpoints that ignore it.
   *
   * Callers that implement the full retry policy (payments, cafeteria checkout)
   * set their own key and manage its lifetime; theirs is never overwritten. The
   * 401-refresh retry re-sends this same config, so a retried request keeps the
   * key it first went out with — which is exactly what the policy requires.
   */
  const method = config.method?.toUpperCase();
  if (method && method !== "GET" && method !== "HEAD") {
    if (!config.headers.get("Idempotency-Key")) {
      config.headers.set("Idempotency-Key", createIdempotencyKey());
    }
  }

  const retriable = config as RetriableConfig;
  retriable._startedAt = Date.now();

  log.info(`→ ${config.method?.toUpperCase()} ${config.url}`, {
    params: config.params,
    // FormData has no useful JSON representation.
    body: retriable._skipBodyLog
      ? "«omitted»"
      : config.data instanceof FormData
        ? "«multipart/form-data»"
        : config.data,
    authenticated: !!tokens?.accessToken,
  });

  return config;
});

// ─── Token refresh (single-flight, queues concurrent 401s) ───────────────────
let refreshPromise: Promise<AuthTokens | null> | null = null;

/**
 * Uses a bare axios call rather than the shared instance so a failing refresh
 * cannot re-enter the response interceptor.
 */
async function refreshTokens(): Promise<AuthTokens | null> {
  const current = tokenStorage.getCached();
  if (!current?.refreshToken) return null;

  try {
    const { data } = await axios.post(
      `${API_BASE_URL}${ROUTES.auth.refreshToken}`,
      { refreshToken: current.refreshToken },
      { timeout: API_TIMEOUT_MS, headers: { Accept: "application/json" } },
    );

    const tokens = extractTokens(data);
    if (!tokens) return null;

    await tokenStorage.save(tokens);
    return tokens;
  } catch (error) {
    // The school switched the account's module off (a bus phone while bus
    // tracking is off): the session isn't wrong, so it isn't signed out. The
    // switches are re-read and the module's "turned off" screen takes over.
    const response = axios.isAxiosError(error) ? error.response : undefined;
    const envelope = response?.data as Partial<ApiResponse<unknown>> | undefined;
    if (response?.status === 403 && envelope?.errors?.includes(FEATURE_DISABLED_ERROR)) {
      const feature =
        (envelope.data as { feature?: string } | null | undefined)?.feature ?? "unknown";
      log.warn(`token refresh refused: feature "${feature}" is turned off by the school`);
      onFeatureDisabled?.(feature);
      throw new ApiError(FEATURE_DISABLED_MESSAGE, 403, envelope.errors, false, feature);
    }
    return null;
  }
}

/**
 * Pulls a token pair out of an auth response.
 *
 * ⚠️ Auth responses are undocumented in the Swagger spec, so this accepts the
 * common ASP.NET shapes: a bare object, an `{ data }` envelope, and both
 * camelCase and PascalCase keys. Tighten it once the real shape is confirmed.
 */
export function extractTokens(payload: unknown): AuthTokens | null {
  if (!payload || typeof payload !== "object") return null;

  const root = payload as Record<string, unknown>;
  const body = (
    root.data && typeof root.data === "object" ? root.data : root
  ) as Record<string, unknown>;

  const accessToken =
    (body.accessToken as string) ??
    (body.AccessToken as string) ??
    (body.token as string) ??
    (body.Token as string) ??
    (body.access_token as string);

  if (!accessToken || typeof accessToken !== "string") return null;

  const refreshToken =
    (body.refreshToken as string) ??
    (body.RefreshToken as string) ??
    (body.refresh_token as string) ??
    null;

  // Accept either an absolute expiry timestamp or a TTL in seconds.
  let expiresAt: number | null = null;
  const rawExpiresAt = body.expiresAt ?? body.ExpiresAt ?? body.expires_at;
  const rawExpiresIn = body.expiresIn ?? body.ExpiresIn ?? body.expires_in;

  if (typeof rawExpiresAt === "string" || typeof rawExpiresAt === "number") {
    const parsed = new Date(rawExpiresAt).getTime();
    if (!Number.isNaN(parsed)) expiresAt = parsed;
  } else if (typeof rawExpiresIn === "number") {
    expiresAt = Date.now() + rawExpiresIn * 1000;
  }

  return { accessToken, refreshToken, expiresAt };
}

// ─── Response: unwrap envelope, normalize errors, refresh on 401 ─────────────
api.interceptors.response.use(
  (response) => {
    const config = response.config as RetriableConfig;
    const ms = config._startedAt ? Date.now() - config._startedAt : undefined;

    log.info(
      `← ${response.status} ${config.method?.toUpperCase()} ${config.url}${
        ms != null ? ` (${ms}ms)` : ""
      }`,
      config._skipBodyLog ? "«omitted»" : response.data,
    );

    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const ms = config?._startedAt ? Date.now() - config._startedAt : undefined;

    // Network / timeout — never reached the server.
    if (!error.response) {
      log.error(
        `✕ NETWORK ${config?.method?.toUpperCase()} ${config?.url}${
          ms != null ? ` (${ms}ms)` : ""
        }`,
        { message: error.message, code: error.code, baseURL: API_BASE_URL },
      );
      throw new ApiError(
        error.message || "Network request failed",
        0,
        [],
        true,
      );
    }

    const { status, data } = error.response;

    log.error(
      `← ${status} ${config?.method?.toUpperCase()} ${config?.url}${
        ms != null ? ` (${ms}ms)` : ""
      }`,
      config?._skipBodyLog ? "«omitted»" : data,
    );

    /**
     * A 401 from these means "these credentials are wrong", not "the access
     * token expired" — refreshing would be meaningless, and a failed refresh
     * would sign out (and clear) a session the caller never had. The caller
     * handles the error itself; e.g. a rejected biometric login clears only
     * the biometric enrollment.
     */
    const url = config?.url ?? "";
    const isAuthCall = [
      ROUTES.auth.refreshToken,
      ROUTES.auth.login,
      ROUTES.auth.biometricLogin,
    ].some((route) => url.includes(route));
    if (status === 401 && config && !config._retried && !isAuthCall) {
      config._retried = true;

      log.warn("401 — attempting token refresh");

      refreshPromise = refreshPromise ?? refreshTokens();
      let tokens: AuthTokens | null;
      try {
        tokens = await refreshPromise;
      } finally {
        refreshPromise = null;
      }

      if (tokens?.accessToken) {
        log.info("token refreshed, retrying original request");
        config.headers.set("Authorization", `Bearer ${tokens.accessToken}`);
        return api.request(config);
      }

      log.warn("token refresh failed — signing out");
      await tokenStorage.clear();
      onUnauthorized?.();
    }

    const envelope = data as Partial<ApiResponse<unknown>> | undefined;

    // The school switched this module off: one clear message everywhere
    // instead of a generic error, and the switches are re-read so the module
    // disappears from the app.
    if (status === 403 && envelope?.errors?.includes(FEATURE_DISABLED_ERROR)) {
      const feature =
        (envelope.data as { feature?: string } | null | undefined)?.feature ?? "unknown";
      log.warn(`feature "${feature}" is turned off by the school`);
      onFeatureDisabled?.(feature);
      throw new ApiError(FEATURE_DISABLED_MESSAGE, status, envelope.errors, false, feature);
    }

    const message =
      envelope?.message ||
      envelope?.errors?.[0] ||
      error.message ||
      "Request failed";

    throw new ApiError(message, status, envelope?.errors ?? []);
  },
);

/**
 * Unwraps the `ApiResponse<T>` envelope used by `/api/mobile/*`.
 * Throws when the server reports `success: false` so failures surface the same
 * way as HTTP errors.
 */
export async function request<T>(
  config: AxiosRequestConfig & RequestFlags,
): Promise<T> {
  const response = await api.request<ApiResponse<T>>(config);
  const body = response.data;

  // Most routes spell the flag `success`; a few use `isSuccess`. Missing the
  // second spelling would return the whole envelope instead of `data`.
  const enveloped =
    !!body &&
    typeof body === "object" &&
    ("success" in body || "isSuccess" in body);

  if (enveloped) {
    const ok = body.success ?? body.isSuccess;
    if (!ok) {
      log.error(`✕ envelope success=false for ${config.url}`, {
        message: body.message,
        errors: body.errors,
      });
      throw new ApiError(
        body.message || body.errors?.[0] || "Request failed",
        response.status,
        body.errors ?? [],
      );
    }
    return body.data;
  }

  // Endpoints outside the mobile surface return their payload unwrapped.
  return body as unknown as T;
}

/** Issues a request without envelope unwrapping (binary downloads, auth). */
export async function requestRaw<T>(
  config: AxiosRequestConfig & RequestFlags,
): Promise<T> {
  const response = await api.request<T>(config);
  return response.data;
}
