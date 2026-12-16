import {
  ApiError,
  BUS_POINTS_MAX,
  BusStopStatus,
  BusTrackingErrorCode,
  BusTripDirection,
  BusTripStatus,
  type BusLocationPoint,
  type BusPositionDto,
  type BusTripDto,
  type BusTripOverviewDto,
  type BusTripStopDto,
  type BusTripStopsDto,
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
    busName: "7",
    busLabel: "Bus 7",
    busLabelAr: "حافلة 7",
    plateNumber: "ABC 1234",
    ridersCount: 14,
    ridersWithHomeCount: 11,
    activeTrip: phoneTrip ? clone(phoneTrip) : null,
    sendIntervalSeconds: 15,
  };
}

// ─── Trip stops (bus phone) ──────────────────────────────────────────────────

const RIDERS: Omit<BusTripStopDto, "order" | "status" | "atUtc">[] = [
  { studentId: 101, name: "Omar Hassan", nameAr: "عمر حسن محمود", gradeName: "Year 4", gradeNameAr: "السنة الرابعة", className: "A", classNameAr: "أ", classLabel: "Year 4 · A", classLabelAr: "السنة الرابعة · أ", plannedOrder: 1, addressNote: "Building 12, 3rd floor", homeLatitude: 30.0626, homeLongitude: 31.2497, guardianPhone: "01012345678" },
  { studentId: 204, name: "Mariam Adel", nameAr: "مريم عادل إبراهيم", gradeName: "Year 2", gradeNameAr: "السنة الثانية", className: "B", classNameAr: "ب", classLabel: "Year 2 · B", classLabelAr: "السنة الثانية · ب", plannedOrder: 2, addressNote: "Next to the pharmacy", homeLatitude: 30.0588, homeLongitude: 31.2455, guardianPhone: "01098765432", supportNote: "Sits next to the supervisor and worries if the bus is late." },
  { studentId: 311, name: "Ziad Samir", nameAr: "زياد سمير فؤاد", gradeName: "Year 6", gradeNameAr: "السنة السادسة", className: "A", classNameAr: "أ", classLabel: "Year 6 · A", classLabelAr: "السنة السادسة · أ", plannedOrder: 3, addressNote: null, homeLatitude: 30.0541, homeLongitude: 31.2421, guardianPhone: null },
  { studentId: 412, name: "Hana Khaled", nameAr: "هنا خالد مصطفى", gradeName: "KG 2", gradeNameAr: "روضة ثانية", className: "B", classNameAr: "ب", classLabel: "KG 2 · B", classLabelAr: "روضة ثانية · ب", plannedOrder: 4, addressNote: "Gate 3, villa 8", homeLatitude: 30.0497, homeLongitude: 31.2389, guardianPhone: "01155544433" },
  { studentId: 518, name: "Youssef Nabil", nameAr: "يوسف نبيل عادل", gradeName: "Year 1", gradeNameAr: "السنة الأولى", className: "A", classNameAr: "أ", classLabel: "Year 1 · A", classLabelAr: "السنة الأولى · أ", plannedOrder: 5, addressNote: null, homeLatitude: null, homeLongitude: null, guardianPhone: "01277788899" },
  { studentId: 620, name: "Laila Tarek", nameAr: "ليلى طارق حسين", gradeName: "Year 3", gradeNameAr: "السنة الثالثة", className: "B", classNameAr: "ب", classLabel: "Year 3 · B", classLabelAr: "السنة الثالثة · ب", plannedOrder: null, addressNote: "Blue door, ground floor", homeLatitude: 30.0452, homeLongitude: 31.2350, guardianPhone: null },
];

let tripStops: BusTripStopDto[] = [];

function snapshotStops() {
  tripStops = [...RIDERS]
    .sort((a, b) => (a.plannedOrder ?? 999) - (b.plannedOrder ?? 999) || a.name.localeCompare(b.name))
    .map((r, i) => ({ ...r, order: i + 1, status: BusStopStatus.Waiting, atUtc: null }));
}

function stopsDto(tripId: number): BusTripStopsDto {
  if (!phoneTrip || phoneTrip.tripId !== tripId) {
    fail(409, BusTrackingErrorCode.TripNotActive, "This trip has ended.");
  }
  return clone({ tripId, direction: phoneTrip!.direction, stops: tripStops });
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

/** Omar's stop on the simulated trip: stops ahead count down, then dropped off. */
function mockParentStop() {
  const t = ((Date.now() - tripStartedAt) % LAP_MS) / LAP_MS;
  if (t > 0.96) {
    return { status: BusStopStatus.Done, atUtc: new Date().toISOString(), stopsBefore: 0 };
  }
  return { status: BusStopStatus.Waiting, atUtc: null, stopsBefore: Math.max(0, 3 - Math.floor(t * 4)) };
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
          busName: "7",
          busLabel: "Bus 7",
          busLabelAr: "حافلة 7",
          plateNumber: "ABC 1234",
          homeLatitude: HOME.latitude,
          homeLongitude: HOME.longitude,
          trip,
          distanceMeters: null,
          etaMinutes: null,
          nearAlertSent: false,
          stop: mockParentStop(),
        },
      },
      {
        studentId: 102,
        name: "Laila Hassan",
        className: "Grade 1 - B",
        bus: {
          studentId: 102,
          busId: 9,
          busName: "Zamalek",
          busLabel: "Bus Zamalek",
          busLabelAr: "حافلة الزمالك",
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
    if (!phoneTrip) snapshotStops();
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

  stops: (tripId: number) => delay(stopsDto(tripId), 300),

  markStop(tripId: number, studentId: number, status: BusStopStatus): Promise<BusTripStopsDto> {
    stopsDto(tripId);
    const stop = tripStops.find((x) => x.studentId === studentId);
    if (!stop) fail(404, BusTrackingErrorCode.StopNotFound, "This student isn't on the trip.");
    stop!.status = status;
    stop!.atUtc = status === BusStopStatus.Waiting ? null : new Date().toISOString();
    return delay(stopsDto(tripId), 250);
  },

  reorderStops(tripId: number, studentIds: number[]): Promise<BusTripStopsDto> {
    stopsDto(tripId);
    const same =
      studentIds.length === tripStops.length &&
      new Set(studentIds).size === studentIds.length &&
      studentIds.every((id) => tripStops.some((x) => x.studentId === id));
    if (!same) fail(400, BusTrackingErrorCode.InvalidOrder, "The order must list every student once.");
    tripStops = studentIds.map((id, i) => ({ ...tripStops.find((x) => x.studentId === id)!, order: i + 1 }));
    return delay(stopsDto(tripId), 250);
  },
};
