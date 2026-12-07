import {
  ApiError,
  HomeLocationErrorCode,
  HomeLocationRequestStatus,
  HomeLocationSource,
  type HomeLocationChangeInput,
  type HomeLocationOverviewDto,
  type SetHomeLocationInput,
} from "@/types/api";

/**
 * In-memory stand-in for `/api/mobile/home-location`, for building the screen
 * before the backend (Schoolzy-LMS `feature/student-home-location`) is
 * deployed. Switch on with `EXPO_PUBLIC_HOME_LOCATION_MOCK=1`; never in a
 * release. It follows the server's rules closely enough to exercise every
 * state: first pin, change request, cancel, and the main error codes.
 */

const now = () => new Date().toISOString();

const state: HomeLocationOverviewDto = {
  // Cairo, with a loose box around Greater Cairo.
  map: {
    centerLatitude: 30.0444,
    centerLongitude: 31.2357,
    defaultZoom: 11,
    bounds: {
      minLatitude: 29.7,
      minLongitude: 30.8,
      maxLatitude: 30.4,
      maxLongitude: 31.8,
    },
  },
  students: [
    {
      studentId: 101,
      name: "Omar Hassan",
      className: "Grade 4 - A",
      location: null,
      latestRequest: null,
      canSetDirectly: true,
      canRequestChange: false,
    },
    {
      studentId: 102,
      name: "Laila Hassan",
      className: "Grade 1 - B",
      location: null,
      latestRequest: null,
      canSetDirectly: true,
      canRequestChange: false,
    },
    {
      studentId: 103,
      name: "Youssef Hassan",
      className: "KG 2",
      location: {
        latitude: 30.0626,
        longitude: 31.2497,
        addressNote: "Building 12, 3rd floor",
        source: HomeLocationSource.School,
        setAtUtc: "2026-09-01T08:00:00Z",
      },
      latestRequest: {
        id: 9001,
        latitude: 30.07,
        longitude: 31.3,
        addressNote: null,
        reason: "We moved",
        status: HomeLocationRequestStatus.Rejected,
        requestedAtUtc: "2026-10-01T08:00:00Z",
        decidedAtUtc: "2026-10-02T08:00:00Z",
        rejectReason: "Please send the exact building entrance.",
        canCancel: false,
      },
      canSetDirectly: false,
      canRequestChange: true,
    },
  ],
};

let nextRequestId = 9100;

const delay = <T,>(value: T) =>
  new Promise<T>((resolve) => setTimeout(() => resolve(value), 450));

const snapshot = () =>
  delay(JSON.parse(JSON.stringify(state)) as HomeLocationOverviewDto);

const fail = (status: number, code: string, message: string): never => {
  throw new ApiError(message, status, [code]);
};

function validatePoint(latitude: number, longitude: number) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    fail(400, HomeLocationErrorCode.InvalidPoint, "The location is not valid.");
  }
  const b = state.map.bounds;
  if (
    b &&
    (latitude < b.minLatitude ||
      latitude > b.maxLatitude ||
      longitude < b.minLongitude ||
      longitude > b.maxLongitude)
  ) {
    fail(
      400,
      HomeLocationErrorCode.OutsideArea,
      "The location is outside the school's service area.",
    );
  }
}

function pick(studentIds: number[]) {
  if (!studentIds.length) {
    fail(400, HomeLocationErrorCode.NoStudents, "Choose at least one child.");
  }
  return studentIds.map((id) => {
    const student = state.students.find((s) => s.studentId === id);
    if (!student) throw new ApiError("Forbidden", 403, []);
    return student;
  });
}

export const homeLocationMock = {
  overview: snapshot,

  set(input: SetHomeLocationInput) {
    validatePoint(input.latitude, input.longitude);
    const students = pick(input.studentIds);
    if (students.some((s) => s.location)) {
      fail(
        409,
        HomeLocationErrorCode.AlreadySet,
        "A home location is already set. Ask the school to change it.",
      );
    }
    for (const s of students) {
      s.location = {
        latitude: input.latitude,
        longitude: input.longitude,
        addressNote: input.addressNote ?? null,
        source: HomeLocationSource.Parent,
        setAtUtc: now(),
      };
      s.canSetDirectly = false;
      s.canRequestChange = true;
    }
    return snapshot();
  },

  requestChange(input: HomeLocationChangeInput) {
    validatePoint(input.latitude, input.longitude);
    const students = pick(input.studentIds);
    if (students.some((s) => !s.location)) {
      fail(
        409,
        HomeLocationErrorCode.NotSetYet,
        "No home location is set yet. Set it first.",
      );
    }
    for (const s of students) {
      if (
        s.location &&
        Math.abs(s.location.latitude - input.latitude) < 1e-5 &&
        Math.abs(s.location.longitude - input.longitude) < 1e-5
      ) {
        fail(
          400,
          HomeLocationErrorCode.SamePlace,
          "The new location is the same as the current one.",
        );
      }
    }
    for (const s of students) {
      s.latestRequest = {
        id: nextRequestId++,
        latitude: input.latitude,
        longitude: input.longitude,
        addressNote: input.addressNote ?? null,
        reason: input.reason ?? null,
        status: HomeLocationRequestStatus.Pending,
        requestedAtUtc: now(),
        decidedAtUtc: null,
        rejectReason: null,
        canCancel: true,
      };
      s.canRequestChange = false;
    }
    return snapshot();
  },

  cancel(id: number) {
    const student = state.students.find((s) => s.latestRequest?.id === id);
    if (!student?.latestRequest) {
      fail(404, HomeLocationErrorCode.RequestNotFound, "Request not found.");
    }
    const request = student!.latestRequest!;
    if (request.status !== HomeLocationRequestStatus.Pending) {
      fail(
        409,
        HomeLocationErrorCode.RequestNotPending,
        "This request has already been decided.",
      );
    }
    request.status = HomeLocationRequestStatus.CancelledByParent;
    request.decidedAtUtc = now();
    request.canCancel = false;
    student!.canRequestChange = true;
    return snapshot();
  },
};
