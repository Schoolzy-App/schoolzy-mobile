/**
 * Mobile Home Location API — `/api/mobile/home-location`.
 *
 * Shapes follow `HomeLocationDtos.cs` (Schoolzy-LMS, branch
 * feature/student-home-location): camelCase, enums as numbers, timestamps as
 * ISO UTC strings. Every endpoint returns the full overview in `data`.
 */

/** Who placed the current pin. */
export const HomeLocationSource = {
  Parent: 1,
  School: 2,
  ApprovedRequest: 3,
} as const;

/** Change request status. */
export const HomeLocationRequestStatus = {
  Pending: 1,
  Approved: 2,
  Rejected: 3,
  CancelledByParent: 4,
  /** The school set the pin itself while the request was waiting. */
  Superseded: 5,
} as const;

/** `errors[0]` machine codes. */
export const HomeLocationErrorCode = {
  InvalidPoint: "HomeLocationInvalidPoint",
  OutsideArea: "HomeLocationOutsideArea",
  NoteTooLong: "HomeLocationNoteTooLong",
  ReasonTooLong: "HomeLocationReasonTooLong",
  AlreadySet: "HomeLocationAlreadySet",
  NotSetYet: "HomeLocationNotSetYet",
  SamePlace: "HomeLocationSamePlace",
  RequestNotFound: "HomeLocationRequestNotFound",
  RequestNotPending: "HomeLocationRequestNotPending",
  NoStudents: "HomeLocationNoStudents",
} as const;

/** Server-side length limits. */
export const HOME_LOCATION_NOTE_MAX = 300;
export const HOME_LOCATION_REASON_MAX = 500;

export interface HomeLocationBoundsDto {
  minLatitude: number;
  minLongitude: number;
  maxLatitude: number;
  maxLongitude: number;
}

/** Where the map opens and the allowed area (null = anywhere). Per edition. */
export interface HomeLocationMapDto {
  centerLatitude: number;
  centerLongitude: number;
  defaultZoom: number;
  bounds: HomeLocationBoundsDto | null;
}

export interface HomeLocationPinDto {
  latitude: number;
  longitude: number;
  addressNote: string | null;
  /** `HomeLocationSource` */
  source: number;
  setAtUtc: string;
}

export interface HomeLocationRequestDto {
  id: number;
  latitude: number;
  longitude: number;
  addressNote: string | null;
  reason: string | null;
  /** `HomeLocationRequestStatus` */
  status: number;
  requestedAtUtc: string;
  decidedAtUtc: string | null;
  rejectReason: string | null;
  canCancel: boolean;
}

export interface HomeLocationStudentDto {
  studentId: number;
  name: string;
  className: string | null;
  location: HomeLocationPinDto | null;
  /** The waiting request if any, else the last decided one. */
  latestRequest: HomeLocationRequestDto | null;
  /** No pin yet: the parent may place it directly, once. */
  canSetDirectly: boolean;
  /** Pin set and no request waiting. */
  canRequestChange: boolean;
}

/** `data` of every home-location endpoint. */
export interface HomeLocationOverviewDto {
  map: HomeLocationMapDto;
  students: HomeLocationStudentDto[];
}

/** POST / — first pin for one child or several siblings. */
export interface SetHomeLocationInput {
  studentIds: number[];
  latitude: number;
  longitude: number;
  addressNote?: string | null;
}

/** POST /change-requests */
export interface HomeLocationChangeInput extends SetHomeLocationInput {
  reason?: string | null;
}
