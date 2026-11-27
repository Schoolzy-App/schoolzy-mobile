import { useQuery } from "@tanstack/react-query";

import { queryClient } from "@/providers/QueryProvider";
import { featuresApi } from "@/services/api";
import { readCachedFeatures, writeCachedFeatures } from "@/services/featuresCache";
import type { ServerFeatureKey, ServerFeatures } from "@/types/api";

import { queryKeys } from "./queryKeys";

/**
 * GET /api/v1/features, kept fresh so a switch the school flips shows up
 * within one refresh:
 * - fetched at app start (`primeFeatures`) and after every login
 * - refetched when the app comes back to the foreground
 * - refetched when any endpoint answers 403 FeatureDisabled
 *
 * A failed fetch falls back to the last good value on the device, so the app
 * works offline.
 */
async function fetchFeatures(): Promise<ServerFeatures> {
  try {
    const features = await featuresApi.get();
    void writeCachedFeatures(features);
    return features;
  } catch (error) {
    const cached = await readCachedFeatures();
    if (cached) return cached;
    throw error;
  }
}

const featuresQuery = {
  queryKey: queryKeys.features.all,
  queryFn: fetchFeatures,
  staleTime: 30_000,
  refetchOnWindowFocus: "always" as const,
};

export function useFeatures() {
  return useQuery<ServerFeatures, Error>(featuresQuery);
}

/**
 * Whether the school has a feature on. False while it isn't known yet (first
 * start, offline, nothing cached), so a switched-off feature never flashes in.
 */
export function useServerFeature(key: ServerFeatureKey): boolean {
  const { data } = useFeatures();
  return data?.[key] ?? false;
}

/**
 * Seeds the query from the device cache, then fetches. Called once at app
 * start, before any screen reads a switch. The cached value is marked stale
 * so the fetch replaces it as soon as it answers.
 */
export async function primeFeatures(): Promise<void> {
  const cached = await readCachedFeatures();
  if (cached && !queryClient.getQueryData(queryKeys.features.all)) {
    queryClient.setQueryData(queryKeys.features.all, cached, { updatedAt: 0 });
  }
  void queryClient.prefetchQuery(featuresQuery);
}

/** Re-reads the switches now (after login, or a 403 FeatureDisabled). */
export function refreshFeatures(): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.features.all });
}

/**
 * The switches as last known, without subscribing (imperative call sites such
 * as login). Null when nothing is known yet.
 */
export function getKnownFeatures(): ServerFeatures | null {
  return queryClient.getQueryData<ServerFeatures>(queryKeys.features.all) ?? null;
}

/**
 * Fetches the switches if they aren't known yet (login needs them), falling
 * back to whatever is known. Null when the server can't be reached and
 * nothing is cached; then the server decides on its own.
 */
export async function ensureFeatures(): Promise<ServerFeatures | null> {
  try {
    return await queryClient.fetchQuery(featuresQuery);
  } catch {
    return getKnownFeatures();
  }
}
