import { FeatureFlags } from "@/constants/featureFlags";
import { getKnownFeatures, useServerFeature } from "@/hooks/queries/useFeatures";

/**
 * Effective Consent forms switch: the build flag is the outer limit (what this
 * app ships with), the school's `consentForms` switch decides inside it. Both
 * must be on. An unknown server switch counts as off, so nothing flashes in.
 */
export function useConsentFormsEnabled(): boolean {
  const server = useServerFeature("consentForms");
  return FeatureFlags.consentForms && server;
}

/** Same as `useConsentFormsEnabled`, for code outside React (notification routing). */
export function isConsentFormsEnabled(): boolean {
  return FeatureFlags.consentForms && getKnownFeatures()?.consentForms === true;
}
