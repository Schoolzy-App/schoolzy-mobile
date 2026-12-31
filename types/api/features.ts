/**
 * The school's mobile feature switches — `GET /api/v1/features`.
 *
 * Set on the web (SuperAdmin → Integration Settings → "Mobile features").
 * Anonymous, so it works before login and for every account type. Server:
 * Schoolzy-LMS PR 270 (`feature/mobile-feature-switches`).
 *
 * A switch the server doesn't send counts as on. When a switch is off, every
 * endpoint of that module answers 403 with `errors: ["FeatureDisabled"]` and
 * `data: { feature: "<key>" }`.
 */
export interface ServerFeatures {
  meals: boolean;
  finance: boolean;
  wallet: boolean;
  complaints: boolean;
  transport: boolean;
  onlinePayment: boolean;
  mealOrdering: boolean;
  homeLocation: boolean;
  busTracking: boolean;
  parentsEvening: boolean;
  behaviour: boolean;
  wellbeing: boolean;
  studentApp: boolean;
  consentForms: boolean;
  /** People of Determination: the child's learning plan (IEP / ALP). */
  inclusion: boolean;
}

export type ServerFeatureKey = keyof ServerFeatures;

export const SERVER_FEATURE_KEYS: readonly ServerFeatureKey[] = [
  "meals",
  "finance",
  "wallet",
  "complaints",
  "transport",
  "onlinePayment",
  "mealOrdering",
  "homeLocation",
  "busTracking",
  "parentsEvening",
  "behaviour",
  "wellbeing",
  "studentApp",
  "consentForms",
  "inclusion",
];

/** What the server sends; any field may be missing. */
export type ServerFeaturesDto = Partial<Record<ServerFeatureKey, boolean | null>>;

/** Missing or null → on; only an explicit `false` turns a feature off. */
export function parseServerFeatures(dto: ServerFeaturesDto | null | undefined): ServerFeatures {
  const result = {} as ServerFeatures;
  for (const key of SERVER_FEATURE_KEYS) result[key] = dto?.[key] !== false;
  return result;
}

/** The `errors[0]` key the server uses when a module is switched off. */
export const FEATURE_DISABLED_ERROR = "FeatureDisabled";
