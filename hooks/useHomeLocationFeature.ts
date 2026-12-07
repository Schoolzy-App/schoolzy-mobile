import { FeatureFlags } from "@/constants/featureFlags";
import { ensureFeatures, getKnownFeatures, useServerFeature } from "@/hooks/queries/useFeatures";

/**
 * Home location is on when the build includes it (MapLibre, per-app flag)
 * AND the school has the `homeLocation` switch on. False while the switches
 * aren't known yet, so a switched-off module never flashes in.
 */
export function useHomeLocationEnabled(): boolean {
  const server = useServerFeature("homeLocation");
  return FeatureFlags.homeLocation && server;
}

/** Same, without subscribing (imperative call sites). */
export function isHomeLocationEnabled(): boolean {
  return FeatureFlags.homeLocation && getKnownFeatures()?.homeLocation === true;
}

/** Same, fetching the switches first when they aren't known (cold-start push). */
export async function checkHomeLocationEnabled(): Promise<boolean> {
  if (!FeatureFlags.homeLocation) return false;
  const features = await ensureFeatures();
  return features?.homeLocation === true;
}
