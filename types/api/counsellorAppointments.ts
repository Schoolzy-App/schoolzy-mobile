/**
 * Counsellor appointments (parent side) —
 * `/api/mobile/students/{studentId}/counsellor-appointments`.
 *
 * Server: Schoolzy-LMS `feature/wellbeing-safe-space` (PR 266),
 * `CounsellorAppointmentsController` in the mobile API. Parent / Relative
 * tokens; part of the school's `wellbeing` switch.
 *
 * `{studentId}` is the Student id (not the student-season id): the server
 * checks it with `IStudentAccessService.CanAccessStudentAsync(studentId)` and
 * stores it as `WellbeingAppointment.StudentId`.
 *
 * Every date and time is school-local and comes without a zone
 * ("2026-12-03T10:00:00"); slots are "yyyy-MM-dd" + "HH:mm".
 */

/** `preferredPeriod` of the older "preferred day" requests. */
export const CounsellorDayPeriod = {
  Any: 0,
  Morning: 1,
  Midday: 2,
  Afternoon: 3,
} as const;

/** Appointment `status`. */
export const CounsellorAppointmentStatus = {
  Requested: 1,
  Confirmed: 2,
  Declined: 3,
  Done: 4,
  Cancelled: 5,
} as const;

/** `errors[0]` codes the booking can fail with. `message` carries the text. */
export const CounsellorErrorCode = {
  /** Someone else just took the slot (or it is no longer offered). */
  SlotTaken: "WellbeingSlotTaken",
  /** The child already has a confirmed appointment at that time. */
  SlotClash: "WellbeingSlotClash",
  /** The child already has three open appointments. */
  TooMany: "WellbeingAppointmentTooMany",
  CannotCancel: "WellbeingAppointmentCannotCancel",
} as const;

/** GET "" — the requests this parent made for the child, newest first. */
export interface CounsellorAppointmentDto {
  id: number;
  studentId: number;
  studentName: string | null;
  /** School-local midnight. For a booked slot, the slot's day. */
  preferredDate: string;
  /** `CounsellorDayPeriod` */
  preferredPeriod: number;
  reason: string | null;
  /** `CounsellorAppointmentStatus` */
  status: number;
  /** The confirmed start (school-local). Set straight away for a booked slot. */
  confirmedAt: string | null;
  location: string | null;
  responseNote: string | null;
  createdAt: string;
}

/** GET counsellors */
export interface CounsellorDto {
  id: number;
  name: string;
  slotMinutes: number;
  location: string | null;
}

export interface CounsellorSlotDayDto {
  /** "yyyy-MM-dd" */
  date: string;
  /** "HH:mm", ascending. */
  times: string[];
}

/**
 * GET counsellors/{counsellorId}/slots?from= — the next 28 days, only the
 * days that still have a free time.
 */
export interface CounsellorSlotsDto {
  counsellor: CounsellorDto;
  /** "yyyy-MM-dd" */
  from: string;
  to: string;
  days: CounsellorSlotDayDto[];
}

/** POST "" */
export interface BookCounsellorAppointmentInput {
  counsellorId: number;
  /** School-local "yyyy-MM-ddTHH:mm" — a day and one of its times. */
  start: string;
  reason?: string | null;
}

/** POST "" → the new appointment's id. Confirmed straight away. */
export interface CounsellorBookedIdDto {
  id: number;
}

/** GET {id} */
export interface CounsellorBookedAppointmentDto {
  id: number;
  counsellorName: string;
  studentName: string | null;
  start: string;
  end: string;
  durationMinutes: number;
  location: string | null;
  /** `CounsellorAppointmentStatus` */
  status: number;
  canCancel: boolean;
}
