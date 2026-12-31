/**
 * Per-app feature configuration.
 *
 * These flags differ per school, so they live with the rest of the white-label
 * config in `apps/<variant>.ts` rather than being global. Read them through
 * `FeatureFlags` in `constants/featureFlags.ts` — never import an app's config
 * directly in a screen — so the environment override keeps working.
 *
 * `darkMode` is deliberately NOT here: it is a product-wide decision and it
 * also drives the native `userInterfaceStyle` in `app.config.ts`, which cannot
 * be resolved per app at runtime.
 */
export interface AppFeatures {
  /** Chat tab in the bottom navigation bar. */
  chatTab: boolean;
  /**
   * Requests as a bottom-bar tab. When true the Account screen drops its
   * Requests row, so the two placements stay mutually exclusive.
   */
  requestsTab: boolean;
  /**
   * Gate Requests as a bottom-bar tab. Independent of the Account row, which
   * stays either way.
   */
  gateRequestsTab: boolean;
  /**
   * Home location (bus tracking, step 1): the Account row and screens where a
   * parent pins the child's home once and later requests changes. Needs a
   * dev/production build that includes MapLibre and expo-location.
   */
  homeLocation: boolean;
  /**
   * Live bus tracking: the parent "Bus" screen, bus-near notifications, and
   * the bus phone's tracking mode (a login of type "Bus"). Off: bus logins are
   * refused like any other unsupported account type. Needs a dev/production
   * build with expo-task-manager and background location.
   */
  busTracking: boolean;
  /**
   * Parents' Evening booking: the More-menu and Account entries, the
   * quick action and opening type-30 notifications. The screens stay
   * registered either way.
   */
  parentsEvening: boolean;
  /**
   * Whether student accounts may sign in and get the student app. Off: a
   * student login is refused with the "account type" message, as today.
   */
  studentApp: boolean;
  /**
   * Safe Space (student wellbeing cases) inside the student app. Needs its
   * backend — see docs/student-app-plan.md.
   */
  safeSpace: boolean;
  /**
   * Counsellor appointments (parent side): the More-menu and Account entries,
   * the quick action and opening type-30 notifications. Also needs the
   * school's `wellbeing` switch. The screens stay registered either way.
   */
  counsellorAppointments: boolean;
  /**
   * Behaviour + house points: the Behaviour module on the child dashboard,
   * its push routing and the notification choice on Account.
   */
  behaviour: boolean;
  /**
   * Consent forms (list, answer, pay). The school's `consentForms` switch
   * decides inside this: both must be on for any entry point to show.
   */
  consentForms: boolean;
  /**
   * People of Determination: the child's learning plan (IEP / ALP) — the
   * child-page tile and attention row, the plan and decision screens, and
   * opening type-50 notifications — the daily book (tile, days, note and
   * replies, type-52 notifications) and therapy sessions (tile, schedule,
   * session summaries, month PDF, type-53 notifications), the shadow
   * teacher (tile, schedule, Reception attendance, month PDF) and the
   * behaviour plan (tile, plan, "I've read it", PDF, type-57 notifications). The school's
   * `inclusion` switch decides
   * inside this: both must be on.
   */
  inclusion: boolean;
  /** Payment methods offered on the Payment Details screen. */
  paymentMethods: {
    applePay: boolean;
    instapay: boolean;
    wallet: boolean;
  };
}

/**
 * Baseline every app starts from. Spread it and override only what differs:
 *
 *   features: { ...DEFAULT_FEATURES, chatTab: true }
 */
export const DEFAULT_FEATURES: AppFeatures = {
  chatTab: false,
  requestsTab: true,
  gateRequestsTab: true,
  homeLocation: false,
  // Off until the backend (feature/bus-trip-tracking) ships; try it locally
  // with EXPO_PUBLIC_ENABLE_BUS_TRACKING=1 (and EXPO_PUBLIC_BUS_TRACKING_MOCK=1).
  busTracking: false,
  parentsEvening: true,
  // Both stay off until their backend ships; try them locally with
  // EXPO_PUBLIC_ENABLE_STUDENT_APP=1 / EXPO_PUBLIC_ENABLE_SAFE_SPACE=1.
  studentApp: false,
  safeSpace: false,
  counsellorAppointments: true,
  behaviour: true,
  consentForms: true,
  inclusion: true,
  paymentMethods: {
    // InstaPay -> POST /student-payments/online (proof upload, starts Pending).
    // Wallet   -> POST /student-payments/wallet (completes immediately).
    // Apple Pay has no backend counterpart, so it stays off.
    applePay: false,
    instapay: true,
    wallet: true,
  },
};
