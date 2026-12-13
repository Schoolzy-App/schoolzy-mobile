import { FeatureFlags } from "@/constants/featureFlags";
import { ensureFeatures, getKnownFeatures, useServerFeature } from "@/hooks/queries/useFeatures";

/**
 * The learning plan (People of Determination) is offered when this app ships
 * it AND the school has the `inclusion` switch on. False while the switches
 * aren't known yet, so nothing flashes in.
 */
export function useLearningPlanEnabled(): boolean {
  const serverOn = useServerFeature("inclusion");
  return FeatureFlags.inclusion && serverOn;
}

/** Non-hook twin for imperative call sites. */
export function isLearningPlanEnabled(): boolean {
  return FeatureFlags.inclusion && getKnownFeatures()?.inclusion === true;
}

/**
 * For notification taps: a cold start may arrive before the switches are
 * read, so they're fetched first; unknown counts as off.
 */
export async function checkLearningPlanEnabled(): Promise<boolean> {
  if (!FeatureFlags.inclusion) return false;
  const features = getKnownFeatures() ?? (await ensureFeatures());
  return features?.inclusion === true;
}
