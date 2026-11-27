import { useEffect } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { setFeatureDisabledHandler } from "@/services/api";

import { primeFeatures, refreshFeatures } from "./queries/useFeatures";

/**
 * Keeps the school's feature switches current. Mounted once at the app root:
 * - loads the cached switches and fetches fresh ones at start
 * - fetches again after every sign-in and sign-out
 * - re-reads them whenever an endpoint answers 403 FeatureDisabled
 * (Returning to the foreground is covered by the query's own focus refetch.)
 */
export function useFeatureSwitchesSync() {
  const { authenticated } = useAuth();

  useEffect(() => {
    setFeatureDisabledHandler(() => refreshFeatures());
    return () => setFeatureDisabledHandler(null);
  }, []);

  useEffect(() => {
    void primeFeatures();
  }, [authenticated]);
}
