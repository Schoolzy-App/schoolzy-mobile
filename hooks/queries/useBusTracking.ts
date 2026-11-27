import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";

import { busTrackingApi, busTripApi } from "@/services/api";
import { busTracker, type TrackerState } from "@/services/busTrip/tracker";

import { queryKeys } from "./queryKeys";

/** The bus phone: its bus, riders and the running trip. */
export function useBusTripOverview() {
  return useQuery({
    queryKey: queryKeys.busTracking.trip(),
    queryFn: () => busTripApi.current(),
  });
}

/** Today's riders on a running trip, in order. */
export function useBusTripStops(tripId: number | null) {
  return useQuery({
    queryKey: queryKeys.busTracking.stops(tripId ?? 0),
    queryFn: () => busTripApi.stops(tripId!),
    enabled: tripId != null,
    refetchInterval: 30_000,
  });
}

/** The location sender's state (queue, last send, GPS), live. */
export function useBusTracker(): TrackerState {
  return useSyncExternalStore(busTracker.subscribe, busTracker.getState, busTracker.getState);
}

/**
 * Parents: each child's bus. Polls as a fallback; faster while the live hub
 * is down (`live` false).
 */
export function useParentBusTracking({ live }: { live: boolean }) {
  return useQuery({
    queryKey: queryKeys.busTracking.parent(),
    queryFn: () => busTrackingApi.overview(),
    refetchInterval: live ? 30_000 : 15_000,
  });
}

/** Epoch ms, re-rendering every `everyMs` — for timers and "x s ago". */
export function useNow(everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
