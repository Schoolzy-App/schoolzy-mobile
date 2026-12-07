import { FeatureFlags } from "@/constants/featureFlags";
import { getKnownFeatures, useServerFeature } from "@/hooks/queries/useFeatures";

/**
 * Effective switches for the student app: the build flag is the outer limit
 * (what this app ships with), the school's switch decides inside it. Both
 * must be on. Unknown server switches count as off, so nothing flashes in.
 */

/** Safe Space follows the school's Wellbeing switch. */
export function useSafeSpaceEnabled(): boolean {
  const server = useServerFeature("wellbeing");
  return FeatureFlags.safeSpace && server;
}

/** Behaviour points follow the school's Behaviour switch (the server refuses when off). */
export function useStudentBehaviourEnabled(): boolean {
  return useServerFeature("behaviour");
}

/** Same as `useSafeSpaceEnabled`, for code outside React (notification routing). */
export function isSafeSpaceEnabled(): boolean {
  return FeatureFlags.safeSpace && getKnownFeatures()?.wellbeing === true;
}
