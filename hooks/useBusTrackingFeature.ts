import { FeatureFlags } from "@/constants/featureFlags";
import { ensureFeatures, getKnownFeatures, useServerFeature } from "@/hooks/queries/useFeatures";
import { ApiError, FEATURE_DISABLED_ERROR } from "@/types/api";

/** Shown when a bus phone signs in (or refreshes) while the module is off. */
export const BUS_TRACKING_OFF_MESSAGE = "Bus tracking is turned off by your school";

/**
 * Bus tracking is on when the build includes it AND the school has the
 * `busTracking` switch on. False while the switches aren't known yet, so a
 * switched-off module never flashes in.
 */
export function useBusTrackingEnabled(): boolean {
  const server = useServerFeature("busTracking");
  return FeatureFlags.busTracking && server;
}

/** Same, without subscribing (imperative call sites). */
export function isBusTrackingEnabled(): boolean {
  return FeatureFlags.busTracking && getKnownFeatures()?.busTracking === true;
}

/** Same, fetching the switches first when they aren't known (cold-start push). */
export async function checkBusTrackingEnabled(): Promise<boolean> {
  if (!FeatureFlags.busTracking) return false;
  const features = await ensureFeatures();
  return features?.busTracking === true;
}

/** The error a bus login gets while the school has bus tracking off. */
export function busTrackingOffError(): ApiError {
  return new ApiError(BUS_TRACKING_OFF_MESSAGE, 403, [FEATURE_DISABLED_ERROR], false, "busTracking");
}

/** A 403 FeatureDisabled for bus tracking, from any endpoint. */
export function isBusTrackingOffError(error: unknown): error is ApiError {
  return error instanceof ApiError && error.disabledFeature === "busTracking";
}
