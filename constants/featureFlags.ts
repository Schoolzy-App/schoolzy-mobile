import { AppConfig } from "@/apps";

/**
 * Build-time feature flags.
 *
 * Resolution order, highest priority first:
 *
 * 1. `EXPO_PUBLIC_*` environment variable — a local/QA override, inlined at
 *    bundle time.
 * 2. The active app's `features` block in `apps/<variant>.ts` — the committed
 *    source of truth for what each school ships with.
 *
 * Ship changes by editing the app's config and running `eas update`; the
 * environment variables are for trying something locally, not for releases.
 * `darkMode` is the exception — it has no per-app entry because it also drives
 * the native `userInterfaceStyle`, so changing it needs `eas build`.
 */

/** `"1"` / `"true"` → true, `"0"` / `"false"` → false, anything else → fallback. */
function envFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return fallback;
}

const appFeatures = AppConfig.features;

export const FeatureFlags = {
  /**
   * Whether the app may follow the device's dark colour scheme.
   *
   * Disabled: the app renders in light mode regardless of the system setting.
   * The dark palettes in `apps/<variant>.ts` are kept intact so this can be
   * switched back on without redoing any theming work.
   *
   * Override for testing with `EXPO_PUBLIC_ENABLE_DARK_MODE=1`.
   */
  darkMode: envFlag(process.env.EXPO_PUBLIC_ENABLE_DARK_MODE, false),

  /**
   * Whether the Chat tab appears in the bottom navigation bar.
   *
   * When off the tab is not registered at all, so `ChattingScreen` is never
   * mounted. `ChatWithSchool` stays reachable as a root screen, so any other
   * entry point to it keeps working.
   *
   * Per-app default in `apps/<variant>.ts`; override with
   * `EXPO_PUBLIC_ENABLE_CHAT_TAB=1`.
   */
  chatTab: envFlag(process.env.EXPO_PUBLIC_ENABLE_CHAT_TAB, appFeatures.chatTab),

  /**
   * Whether Requests appears as a tab in the bottom navigation bar.
   *
   * The two placements are mutually exclusive by design: when this is on the
   * tab is shown and the Requests row is removed from the Account screen; when
   * it is off the tab disappears and the Account row comes back. Requests is
   * therefore always reachable through exactly one route.
   *
   * Override with `EXPO_PUBLIC_ENABLE_REQUESTS_TAB=0`.
   */
  requestsTab: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_REQUESTS_TAB,
    appFeatures.requestsTab,
  ),

  /**
   * Whether Gate Requests appears as a tab in the bottom navigation bar.
   *
   * Off by default: Gate Requests is reachable from the Account screen either
   * way, so this only adds a second entry point. Pressing the tab pushes the
   * root `GateRequests` screen.
   *
   * Override with `EXPO_PUBLIC_ENABLE_GATE_REQUESTS_TAB=1`.
   */
  gateRequestsTab: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_GATE_REQUESTS_TAB,
    appFeatures.gateRequestsTab,
  ),

  /**
   * Whether the Home location row and screens are available.
   *
   * Per-app default in `apps/<variant>.ts`; override with
   * `EXPO_PUBLIC_ENABLE_HOME_LOCATION=1`.
   */
  homeLocation: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_HOME_LOCATION,
    appFeatures.homeLocation,
  ),

  /**
   * Live bus tracking: the parent Bus screen and the bus phone's tracking
   * mode. When off, a bus login is refused like any other unsupported type.
   *
   * Override with `EXPO_PUBLIC_ENABLE_BUS_TRACKING=1`.
   */
  busTracking: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_BUS_TRACKING,
    appFeatures.busTracking,
  ),

  /**
   * Whether Parents' Evening booking is offered (More menu, Account tile,
   * quick action, notification taps). On by default; a school without
   * parents' evenings simply sees an empty list.
   *
   * Override with `EXPO_PUBLIC_ENABLE_PARENTS_EVENING=0`.
   */
  parentsEvening: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_PARENTS_EVENING,
    appFeatures.parentsEvening,
  ),

  /**
   * Whether student accounts get the student app. When off, a student login
   * is refused like any other unsupported account type.
   *
   * Override with `EXPO_PUBLIC_ENABLE_STUDENT_APP=1`.
   */
  studentApp: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_STUDENT_APP,
    appFeatures.studentApp,
  ),

  /**
   * Safe Space (student wellbeing cases) in the student app.
   *
   * Override with `EXPO_PUBLIC_ENABLE_SAFE_SPACE=1`.
   */
  safeSpace: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_SAFE_SPACE,
    appFeatures.safeSpace,
  ),

  /**
   * Whether counsellor appointments are offered to parents (More menu,
   * Account tile, quick action, notification taps). On by default; the
   * school's `wellbeing` switch must also be on — read the effective value
   * with `useCounsellorAppointmentsEnabled()` / `isCounsellorAppointmentsEnabled()`.
   *
   * Override with `EXPO_PUBLIC_ENABLE_COUNSELLOR_APPOINTMENTS=0`.
   */
  counsellorAppointments: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_COUNSELLOR_APPOINTMENTS,
    appFeatures.counsellorAppointments,
  ),

  /**
   * Whether the Behaviour module (points, house, certificates) is offered:
   * the tile on the child dashboard, the Home quick-action code and the
   * "Behaviour notifications" choice on Account. On for every app.
   *
   * Override with `EXPO_PUBLIC_ENABLE_BEHAVIOUR=0`.
   */
  behaviour: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_BEHAVIOUR,
    appFeatures.behaviour,
  ),

  /**
   * Whether this app ships Consent forms.
   *
   * The outer limit only: the school's `consentForms` switch (GET
   * /api/v1/features) must also be on, so read the effective value through
   * `useConsentFormsEnabled()` / `isConsentFormsEnabled()`, not this flag.
   * When off, the screens aren't registered and every entry point (More menu,
   * Account tile, Home attention item, notifications) is hidden.
   *
   * Per-app default in `apps/<variant>.ts`; override with
   * `EXPO_PUBLIC_ENABLE_CONSENT_FORMS=0`.
   */
  consentForms: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_CONSENT_FORMS,
    appFeatures.consentForms,
  ),

  /**
   * Whether this app ships the learning plan (People of Determination).
   *
   * The outer limit only: the school's `inclusion` switch must also be on, so
   * read the effective value through `useLearningPlanEnabled()` /
   * `isLearningPlanEnabled()`. Off: no tile, attention row or notification
   * route, and the screens aren't registered.
   *
   * Override with `EXPO_PUBLIC_ENABLE_INCLUSION=0`.
   */
  inclusion: envFlag(
    process.env.EXPO_PUBLIC_ENABLE_INCLUSION,
    appFeatures.inclusion,
  ),

  /**
   * Which payment methods are offered on the Payment Details screen.
   *
   * Only InstaPay is live today — Apple Pay and the in-app wallet have no
   * payment-submission endpoint behind them, so offering them would show a
   * success screen that never reached the server. Each can be switched on
   * independently, per app, once its backend exists.
   */
  paymentMethods: {
    /** `EXPO_PUBLIC_ENABLE_APPLE_PAY=1` */
    applePay: envFlag(
      process.env.EXPO_PUBLIC_ENABLE_APPLE_PAY,
      appFeatures.paymentMethods.applePay,
    ),
    /** `EXPO_PUBLIC_ENABLE_INSTAPAY=0` */
    instapay: envFlag(
      process.env.EXPO_PUBLIC_ENABLE_INSTAPAY,
      appFeatures.paymentMethods.instapay,
    ),
    /** `EXPO_PUBLIC_ENABLE_WALLET=1` */
    wallet: envFlag(
      process.env.EXPO_PUBLIC_ENABLE_WALLET,
      appFeatures.paymentMethods.wallet,
    ),
  },
} as const;

export type FeatureFlagKey = keyof typeof FeatureFlags;
