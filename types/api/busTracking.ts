/**
 * Bus tracking — `/api/mobile/bus-trip` (the bus phone) and
 * `/api/mobile/bus-tracking` (parents) plus the SignalR hub.
 *
 * Shapes follow `BusTrackingDtos.cs` / `BusTrackingMobileDtos.cs`
 * (Schoolzy-LMS, branch feature/bus-trip-tracking): camelCase, enums as
 * numbers, timestamps as ISO UTC strings.
 */

/** Trip direction. Morning = pickup on the way to school, Afternoon = drop-off. */
export const BusTripDirection = {
  Morning: 1,
  Afternoon: 2,
} as const;
export type BusTripDirection = (typeof BusTripDirection)[keyof typeof BusTripDirection];

export const BusTripStatus = {
  Active: 1,
  Ended: 2,
} as const;
export type BusTripStatus = (typeof BusTripStatus)[keyof typeof BusTripStatus];

/** `errors[0]` machine codes. */
export const BusTrackingErrorCode = {
  NotABusAccount: "BusTrackingNotABusAccount",
  TripNotFound: "BusTrackingTripNotFound",
  TripNotActive: "BusTrackingTripNotActive",
  OtherTripActive: "BusTrackingOtherTripActive",
  InvalidDirection: "BusTrackingInvalidDirection",
  NoPoints: "BusTrackingNoPoints",
  InvalidPoint: "BusTrackingInvalidPoint",
  StopNotFound: "BusTrackingStopNotFound",
  InvalidOrder: "BusTrackingInvalidOrder",
  InvalidStopStatus: "BusTrackingInvalidStopStatus",
  /** Any non-bus endpoint called with a bus login (and vice versa). */
  AccountTypeNotAllowed: "AccountTypeNotAllowed",
} as const;

/** Server limits on one locations upload. */
export const BUS_POINTS_MAX = 100;
export const BUS_POINT_MAX_AGE_MS = 60 * 60 * 1000;

/** One GPS fix sent by the bus phone. */
export interface BusLocationPoint {
  latitude: number;
  longitude: number;
  speedKmh?: number | null;
  /** Degrees from north. */
  heading?: number | null;
  /** When the phone took the fix. Missing = now. */
  recordedAtUtc?: string | null;
}

/** The latest position of a bus on a trip (also the hub `BusPosition` event). */
export interface BusPositionDto {
  busId: number;
  tripId: number;
  direction: BusTripDirection;
  latitude: number;
  longitude: number;
  speedKmh: number | null;
  heading: number | null;
  atUtc: string;
}

/** A trip (also the hub `BusTripChanged` event). */
export interface BusTripDto {
  tripId: number;
  busId: number;
  direction: BusTripDirection;
  status: BusTripStatus;
  startedAtUtc: string;
  endedAtUtc: string | null;
  position: BusPositionDto | null;
  /** Active and a position arrived within the live window. */
  isLive: boolean;
}

/** GET /api/mobile/bus-trip/current */
export interface BusTripOverviewDto {
  busId: number;
  /** Raw name from the bus record ("1", "Al Shorouk"); show busLabel instead. */
  busName: string;
  /** Ready label "Bus 1" / "حافلة 1". */
  busLabel?: string | null;
  busLabelAr?: string | null;
  plateNumber: string | null;
  ridersCount: number;
  ridersWithHomeCount: number;
  activeTrip: BusTripDto | null;
  sendIntervalSeconds: number;
}

/** Parent view of one child's bus. */
export interface StudentBusStatusDto {
  studentId: number;
  /** Null = the child is not on a bus. */
  busId: number | null;
  /** Raw name; show busLabel / busLabelAr instead. */
  busName: string | null;
  /** Ready label "Bus 1" / "حافلة 1"; null when the child has no bus. */
  busLabel?: string | null;
  busLabelAr?: string | null;
  plateNumber: string | null;
  homeLatitude: number | null;
  homeLongitude: number | null;
  trip: BusTripDto | null;
  distanceMeters: number | null;
  etaMinutes: number | null;
  nearAlertSent: boolean;
  /** This child's stop on the running trip; null when there is none. */
  stop?: StudentBusStopDto | null;
}

export interface ParentBusStudentDto {
  studentId: number;
  name: string;
  className: string | null;
  bus: StudentBusStatusDto;
}

/** GET /api/mobile/bus-tracking */
export interface ParentBusTrackingDto {
  /** SignalR hub path, relative to the API base URL. */
  hubPath: string;
  nearRadiusMeters: number;
  liveWindowMinutes: number;
  students: ParentBusStudentDto[];
}

// ─── Trip stops (riders list the bus user ticks off) ─────────────────────────

/** Done = picked up on a Morning trip, dropped off on an Afternoon trip. */
export const BusStopStatus = {
  Waiting: 0,
  Done: 1,
  Absent: 2,
} as const;
export type BusStopStatus = (typeof BusStopStatus)[keyof typeof BusStopStatus];

export interface BusTripStopDto {
  studentId: number;
  /** Full English name, never shortened. */
  name: string;
  /** Full Arabic name. */
  nameAr?: string | null;
  /** Year of the active-year class, e.g. "Year 1" / "السنة الأولى". */
  gradeName?: string | null;
  gradeNameAr?: string | null;
  /** Class, e.g. "B" / "ب". */
  className: string | null;
  classNameAr?: string | null;
  /** Ready label "Year 1 · B" / "السنة الأولى · ب"; null without a class this year. */
  classLabel?: string | null;
  classLabelAr?: string | null;
  /** Today's order on this trip (the bus user may change it). */
  order: number;
  /** The school's order (Bus Time screen), for "changed today" hints. */
  plannedOrder: number | null;
  status: BusStopStatus;
  atUtc: string | null;
  addressNote: string | null;
  homeLatitude: number | null;
  homeLongitude: number | null;
  guardianPhone: string | null;
  /**
   * One line for the bus supervisor from the student's inclusion file
   * (e.g. "Sits next to the supervisor"); null when there is none. Never a
   * diagnosis. Older servers leave it out.
   */
  supportNote?: string | null;
}

/** GET/POST/PUT /api/mobile/bus-trip/{tripId}/stops… */
export interface BusTripStopsDto {
  tripId: number;
  direction: BusTripDirection;
  stops: BusTripStopDto[];
}

/** Parent view of the child's stop on the running trip. */
export interface StudentBusStopDto {
  status: BusStopStatus;
  atUtc: string | null;
  /** Waiting stops ordered before this child. */
  stopsBefore: number;
}

/** Hub event `BusStopChanged`. */
export interface BusStopChangedDto {
  tripId: number;
  busId: number;
  studentId: number;
  status: BusStopStatus;
  atUtc: string | null;
}
