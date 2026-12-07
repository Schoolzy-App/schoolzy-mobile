import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import * as TaskManager from "expo-task-manager";

import { B } from "@/components/busTracking/strings";
import { busTripApi } from "@/services/api/busTracking";
import { tokenStorage } from "@/services/api/tokenStorage";
import {
  ApiError,
  BUS_POINT_MAX_AGE_MS,
  BUS_POINTS_MAX,
  BusTrackingErrorCode,
  type BusLocationPoint,
  type BusTripDirection,
  type BusTripDto,
} from "@/types/api";
import { createLogger } from "@/utils/logger";

const log = createLogger("bus:tracker");

/**
 * The bus phone's location sender.
 *
 * While a trip runs, GPS fixes come in from the OS (also with the app in the
 * background: a TaskManager task, with an Android foreground-service
 * notification), are queued here and uploaded every `sendIntervalSeconds`.
 * Without internet the queue keeps growing and goes out in batches of up to
 * 100 once the connection is back; fixes older than an hour are dropped, as
 * the server would refuse them.
 *
 * When background permission is refused, fixes are taken with a foreground
 * watch instead: tracking then only runs while the app is open (the running
 * screen keeps the display awake for that).
 *
 * State is module-level so the background task and the screen share it; the
 * screen subscribes with `useBusTracker`.
 */

export const BUS_TRIP_TASK = "schoolzy-bus-trip-location";

const KEY_ACTIVE_TRIP = "bus_trip_active";
/** Keep at most this many fixes while offline (~3 h at 15 s), newest win. */
const QUEUE_CAP = 720;

export interface ActiveTrip {
  tripId: number;
  direction: BusTripDirection;
  startedAtUtc: string;
  intervalSeconds: number;
}

export type TrackerMode = "background" | "foreground";

/** featureOff: the school switched bus tracking off (403 FeatureDisabled). */
export type TrackerStop = "ended" | "notActive" | "denied" | "signedOut" | "featureOff";

export interface TrackerState {
  trip: ActiveTrip | null;
  /** How the fixes are taken; null while stopped. */
  mode: TrackerMode | null;
  /** Fixes waiting to be sent. */
  queued: number;
  /** Last successful upload (epoch ms). */
  lastSentAt: number | null;
  /** Last GPS fix received (epoch ms). */
  lastFixAt: number | null;
  /** Accuracy of the last fix, metres. */
  lastAccuracy: number | null;
  /** The last upload failed for lack of connection (points kept). */
  offline: boolean;
  /** Why tracking stopped on its own (cleared on the next start). */
  stopped: TrackerStop | null;
}

let state: TrackerState = {
  trip: null,
  mode: null,
  queued: 0,
  lastSentAt: null,
  lastFixAt: null,
  lastAccuracy: null,
  offline: false,
  stopped: null,
};

const listeners = new Set<() => void>();

function setState(patch: Partial<TrackerState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const busTracker = {
  getState: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

// ─── Queue ───────────────────────────────────────────────────────────────────

let queue: BusLocationPoint[] = [];
let lastQueuedAt = 0;
let lastFlushAt = 0;
let flushing: Promise<void> | null = null;

function toPoint(loc: Location.LocationObject): BusLocationPoint {
  const { latitude, longitude, speed, heading } = loc.coords;
  return {
    latitude: Math.round(latitude * 1e6) / 1e6,
    longitude: Math.round(longitude * 1e6) / 1e6,
    // m/s → km/h; the OS reports -1 / null when unknown.
    speedKmh: speed != null && speed >= 0 ? Math.round(speed * 3.6 * 10) / 10 : null,
    heading: heading != null && heading >= 0 ? Math.round(heading) : null,
    recordedAtUtc: new Date(loc.timestamp).toISOString(),
  };
}

/** Called with every batch of fixes from the OS. */
export async function handleFixes(locations: Location.LocationObject[]) {
  const trip = state.trip ?? (await loadActiveTrip());
  if (!trip) return;
  if (!state.trip) setState({ trip });

  const intervalMs = trip.intervalSeconds * 1000;
  // iOS ignores timeInterval and reports by distance: keep about three fixes
  // per send interval so a long queue stays meaningful but small.
  const minGap = Math.max(4000, intervalMs / 3);
  for (const loc of [...locations].sort((a, b) => a.timestamp - b.timestamp)) {
    if (loc.timestamp - lastQueuedAt < minGap) continue;
    queue.push(toPoint(loc));
    lastQueuedAt = loc.timestamp;
  }
  if (queue.length > QUEUE_CAP) queue = queue.slice(-QUEUE_CAP);

  const last = locations[locations.length - 1];
  setState({
    queued: queue.length,
    lastFixAt: last ? last.timestamp : state.lastFixAt,
    lastAccuracy: last?.coords.accuracy ?? state.lastAccuracy,
  });

  if (Date.now() - lastFlushAt >= intervalMs - 1000) void flush();
}

/** Uploads the queue in batches of 100. Single-flight. */
export function flush(): Promise<void> {
  flushing ??= doFlush().finally(() => {
    flushing = null;
  });
  return flushing;
}

async function doFlush() {
  const trip = state.trip;
  if (!trip) return;
  lastFlushAt = Date.now();
  // A background start (headless JS) has no in-memory tokens yet.
  if (!tokenStorage.getCached()) await tokenStorage.load();

  while (queue.length > 0 && state.trip?.tripId === trip.tripId) {
    const cutoff = Date.now() - BUS_POINT_MAX_AGE_MS + 60_000;
    queue = queue.filter((p) => !p.recordedAtUtc || Date.parse(p.recordedAtUtc) > cutoff);
    const batch = queue.slice(0, BUS_POINTS_MAX);
    if (batch.length === 0) break;

    try {
      await busTripApi.locations(trip.tripId, batch);
      queue = queue.slice(batch.length);
      setState({ queued: queue.length, lastSentAt: Date.now(), offline: false });
    } catch (e) {
      const err = e instanceof ApiError ? e : null;
      const code = err?.errors[0];
      if (
        code === BusTrackingErrorCode.TripNotActive ||
        code === BusTrackingErrorCode.TripNotFound
      ) {
        log.warn("trip is no longer active — stopping", { tripId: trip.tripId });
        await stopTracking("notActive");
        return;
      }
      if (err?.disabledFeature) {
        log.warn("bus tracking is turned off by the school — stopping", { tripId: trip.tripId });
        await stopTracking("featureOff");
        return;
      }
      if (err?.status === 401 || err?.status === 403) {
        log.warn("upload refused — stopping", { status: err.status, code });
        await stopTracking("signedOut");
        return;
      }
      if (err && err.status >= 400 && err.status < 500) {
        // A point the server won't take would block the queue forever.
        log.warn("upload rejected — dropping the batch", { status: err.status, code });
        queue = queue.slice(batch.length);
        setState({ queued: queue.length });
        continue;
      }
      // Network error or 5xx: keep the points, try again with the next fix.
      setState({ offline: true });
      return;
    }
  }
}

// ─── Persistence ─────────────────────────────────────────────────────────────

async function saveActiveTrip(trip: ActiveTrip | null) {
  if (trip) await SecureStore.setItemAsync(KEY_ACTIVE_TRIP, JSON.stringify(trip));
  else await SecureStore.deleteItemAsync(KEY_ACTIVE_TRIP);
}

async function loadActiveTrip(): Promise<ActiveTrip | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY_ACTIVE_TRIP);
    return raw ? (JSON.parse(raw) as ActiveTrip) : null;
  } catch {
    return null;
  }
}

// ─── Start / stop ────────────────────────────────────────────────────────────

let watch: Location.LocationSubscription | null = null;

export type StartResult = "background" | "foreground" | "denied";

/**
 * Starts (or resumes) sending fixes for a running trip. Asks for location
 * permission: background first, falling back to foreground-only.
 */
export async function startTracking(
  trip: BusTripDto,
  intervalSeconds: number,
): Promise<StartResult> {
  const active: ActiveTrip = {
    tripId: trip.tripId,
    direction: trip.direction,
    startedAtUtc: trip.startedAtUtc,
    intervalSeconds: Math.max(5, intervalSeconds || 15),
  };

  if (state.trip?.tripId === active.tripId && state.mode) return state.mode;
  // The screen and the start button may both ask at once: one start per trip.
  if (starting?.tripId === active.tripId) return starting.result;
  const result = doStart(active);
  starting = { tripId: active.tripId, result };
  try {
    return await result;
  } finally {
    if (starting?.result === result) starting = null;
  }
}

let starting: { tripId: number; result: Promise<StartResult> } | null = null;

async function doStart(active: ActiveTrip): Promise<StartResult> {
  // Same trip without a mode: the app was restarted mid-trip and the OS
  // relaunched the location task first (it set the trip from storage). Keep
  // its queue and register again, which also brings back the foreground
  // service: Android can't start it while the app is in the background.
  const resuming = state.trip?.tripId === active.tripId;
  if (state.trip && !resuming) await stopTracking();

  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== "granted") {
    setState({ stopped: "denied" });
    return "denied";
  }

  if (!resuming) {
    queue = [];
    lastQueuedAt = 0;
    lastFlushAt = 0;
  }
  setState({
    trip: active,
    mode: null,
    queued: queue.length,
    lastSentAt: resuming ? state.lastSentAt : null,
    offline: false,
    stopped: null,
  });
  await saveActiveTrip(active);

  let background = false;
  try {
    background = (await Location.requestBackgroundPermissionsAsync()).status === "granted";
  } catch (e) {
    log.warn("background permission request failed", { message: (e as Error)?.message });
  }

  if (background) {
    try {
      await Location.startLocationUpdatesAsync(BUS_TRIP_TASK, {
        accuracy: Location.Accuracy.High,
        timeInterval: active.intervalSeconds * 1000,
        distanceInterval: 0,
        activityType: Location.ActivityType.AutomotiveNavigation,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: B.notificationTitle,
          notificationBody: B.notificationBody,
          killServiceOnDestroy: false,
        },
      });
      setState({ mode: "background" });
      log.info("tracking started (background)", { tripId: active.tripId });
      return "background";
    } catch (e) {
      log.warn("background updates failed — using foreground watch", {
        message: (e as Error)?.message,
      });
    }
  }

  watch?.remove();
  watch = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.High,
      timeInterval: active.intervalSeconds * 1000,
      distanceInterval: 0,
    },
    (loc) => void handleFixes([loc]),
  );
  setState({ mode: "foreground" });
  log.info("tracking started (foreground only)", { tripId: active.tripId });
  return "foreground";
}

/** Stops the fixes and forgets the trip. Safe to call when not running. */
export async function stopTracking(reason?: TrackerStop) {
  watch?.remove();
  watch = null;
  try {
    if (await Location.hasStartedLocationUpdatesAsync(BUS_TRIP_TASK)) {
      await Location.stopLocationUpdatesAsync(BUS_TRIP_TASK);
    }
  } catch (e) {
    log.warn("could not stop location updates", { message: (e as Error)?.message });
  }
  queue = [];
  await saveActiveTrip(null);
  setState({ trip: null, mode: null, queued: 0, offline: false, stopped: reason ?? null });
}

/** Sends what is queued (best effort), then ends the trip on the server. */
export async function endTrip(tripId: number): Promise<BusTripDto> {
  await flush().catch(() => undefined);
  const ended = await busTripApi.end(tripId);
  await stopTracking("ended");
  return ended;
}

// ─── Background task ─────────────────────────────────────────────────────────

/**
 * Must run at module scope before the app mounts (imported from index.js),
 * so a background relaunch finds the task.
 */
export function defineBusTripTask() {
  if (TaskManager.isTaskDefined(BUS_TRIP_TASK)) return;
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
    BUS_TRIP_TASK,
    async ({ data, error }) => {
      if (error) {
        log.warn("location task error", { message: error.message });
        return;
      }
      if (data?.locations?.length) await handleFixes(data.locations);
    },
  );
}
