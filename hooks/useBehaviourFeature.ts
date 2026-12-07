import { FeatureFlags } from "@/constants/featureFlags";
import { getKnownFeatures, useServerFeature } from "@/hooks/queries/useFeatures";

/** Catalogue codes the dashboard uses for the Behaviour module. */
export const BEHAVIOUR_CODES: ReadonlySet<string> = new Set([
  "behaviour",
  "behavior",
  "house-points",
]);

/**
 * Behaviour is offered when this app ships it AND the school has the
 * `behaviour` switch on. False while the switches aren't known yet.
 */
export function useBehaviourEnabled(): boolean {
  const serverOn = useServerFeature("behaviour");
  return FeatureFlags.behaviour && serverOn;
}

/** Non-hook twin for imperative call sites (notification routing). */
export function isBehaviourEnabled(): boolean {
  return FeatureFlags.behaviour && getKnownFeatures()?.behaviour === true;
}
