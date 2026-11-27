import {
  ApiError,
  BUS_POINTS_MAX,
  BusTrackingErrorCode,
  BusTripDirection,
  BusTripStatus,
  type BusLocationPoint,
  type BusPositionDto,
  type BusTripDto,
  type BusTripOverviewDto,
  type ParentBusTrackingDto,
} from "@/types/api";

/**
 * In-memory stand-in for the bus-tracking API
 * (`EXPO_PUBLIC_BUS_TRACKING_MOCK=1`), following the server rules: one running
 * trip per bus, repeating a start returns it, the other direction is a 409,
 * uploads to an ended trip are a 409.
 *
 * The parent side plays a bus driving towards the first child's home, so the
 * map, distance and ETA move without a backend.
 */

const delay = <T,>(value: T, ms = 400) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

const fail = (status: number, code: string, message: string): never => {
  throw new ApiError(message, status, [code]);
};

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

// ─── Bus phone ───────────────────────────────────────────────────────────────

const BUS_ID = 7;
let nextTripId = 500;
let phoneTrip: BusTripDto | null = null;

function phoneOverview(): BusTripOverviewDto {
  return {
    busId: BUS_ID,
    busName: "Bus 7 — Maadi",
    plateNumber: "ABC 1234",
    ridersCount: 14,
    ridersWithHomeCount: 11,
    activeTrip: phoneTrip ? clone(phoneTrip) : null,
    sendIntervalSeconds: 15,
  };
}

// ─── Parent ──────────────────────────────────────────────────────────────────

const HOME = { latitude: 30.0626, longitude: 31.2497 };
/** Where the simulated bus starts, ~4 km south of the home. */
const ROUTE_START = { latitude: 30.0285, longitude: 31.2312 };
/** One simulated lap from the route start to the home. */
const LAP_MS = 6 * 60 * 1000;
const tripStartedAt = Date.now() - 60 * 1000;

/** The simulated position right now, sliding from the route start to home. */
export function mockBusPosition(now = Date.now()): BusPositionDto {
  const t = ((now - tripStartedAt) % LAP_MS) / LAP_MS;
  // A gentle S so the bus doesn't move in a ruler-straight line.
  const wobble = Math.sin(t * Math.PI * 3) * 0.0025;
  return {
    busId: BUS_ID,
    tripId: 401,
    direction: BusTripDirection.Afternoon,
    latitude: ROUTE_START.latitude + (HOME.latitude - ROUTE_START.latitude) * t,
    longitude: ROUTE_START.longitude + (HOME.longitude - ROUTE_START.longitude) * t + wobble,
    speedKmh: 24,
    heading: 25,
    atUtc: new Date(now).toISOString(),
  };
}

function parentOverview(): ParentBusTrackingDto {
  const position = mockBusPosition();
  const trip: BusTripDto = {
    tripId: 401,
    busId: BUS_ID,
    direction: BusTripDirection.Afternoon,
    status: BusTripStatus.Active,
    startedAtUtc: new Date(tripStartedAt).toISOString(),
    endedAtUtc: null,
    position,
    isLive: true,
  };
  return {
    hubPath: "/hubs/bus-tracking",
    nearRadiusMeters: 800,
    liveWindowMinutes: 3,
    students: [
      {
        studentId: 101,
        name: "Omar Hassan",
        className: "Grade 4 - A",
        bus: {
          studentId: 101,
          busId: BUS_ID,
          busName: "Bus 7 — Maadi",
          plateNumber: "ABC 1234",
          homeLatitude: HOME.latitude,
          homeLongitude: HOME.longitude,
          trip,
          distanceMeters: null,
          etaMinutes: null,
          nearAlertSent: false,
        },
      },
      {
        studentId: 102,
        name: "Laila Hassan",
        className: "Grade 1 - B",
        bus: {
          studentId: 102,
          busId: 9,
          busName: "Bus 9 — Zamalek",
          plateNumber: "XYZ 5678",
          homeLatitude: null,
          homeLongitude: null,
          trip: null,
          distanceMeters: null,
          etaMinutes: null,
          nearAlertSent: false,
        },
      },
      {
        studentId: 103,
        name: "Youssef Hassan",
        className: "KG 2",
        bus: {
          studentId: 103,
          busId: null,
          busName: null,
          plateNumber: null,
          homeLatitude: null,
          homeLongitude: null,
          trip: null,
          distanceMeters: null,
          etaMinutes: null,
          nearAlertSent: false,
        },
      },
    ],
  };
}

export const busTrackingMock = {
  current: () => delay(phoneOverview()),

  start(direction: BusTripDirection): Promise<BusTripDto> {
    if (direction !== BusTripDirection.Morning && direction !== BusTripDirection.Afternoon) {
      fail(400, BusTrackingErrorCode.InvalidDirection, "Choose morning or afternoon.");
    }
    if (phoneTrip && phoneTrip.direction !== direction) {
      fail(409, BusTrackingErrorCode.OtherTripActive, "Another trip is already running for this bus.");
    }
    phoneTrip ??= {
      tripId: nextTripId++,
      busId: BUS_ID,
      direction,
      status: BusTripStatus.Active,
      startedAtUtc: new Date().toISOString(),
      endedAtUtc: null,
      position: null,
      isLive: false,
    };
    return delay(clone(phoneTrip));
  },

  locations(tripId: number, points: BusLocationPoint[]): Promise<BusPositionDto> {
    if (!phoneTrip || phoneTrip.tripId !== tripId) {
      fail(409, BusTrackingErrorCode.TripNotActive, "This trip has ended.");
    }
    if (points.length === 0) fail(400, BusTrackingErrorCode.NoPoints, "No points.");
    if (points.length > BUS_POINTS_MAX) fail(400, BusTrackingErrorCode.InvalidPoint, "Too many points.");
    const last = points[points.length - 1];
    const position: BusPositionDto = {
      busId: BUS_ID,
      tripId,
      direction: phoneTrip!.direction,
      latitude: last.latitude,
      longitude: last.longitude,
      speedKmh: last.speedKmh ?? null,
      heading: last.heading ?? null,
      atUtc: last.recordedAtUtc ?? new Date().toISOString(),
    };
    phoneTrip = { ...phoneTrip!, position, isLive: true };
    return delay(clone(position), 250);
  },

  end(tripId: number): Promise<BusTripDto> {
    if (!phoneTrip || phoneTrip.tripId !== tripId) {
      fail(404, BusTrackingErrorCode.TripNotFound, "Trip not found.");
    }
    const ended: BusTripDto = {
      ...phoneTrip!,
      status: BusTripStatus.Ended,
      endedAtUtc: new Date().toISOString(),
      isLive: false,
    };
    phoneTrip = null;
    return delay(ended);
  },

  parent: () => delay(parentOverview()),
};
