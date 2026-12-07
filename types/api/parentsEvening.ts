/**
 * Parents' Evening booking — `/api/v1/parent/parents-evenings`.
 *
 * Contract: docs/mobile-api/parents-evening.md in the web repo. camelCase,
 * enums as numbers, `bookingState` as a string. Every time is school-local:
 * dates come without a zone ("2026-12-10T00:00:00") and times as "HH:mm".
 */

/** Evening `mode`. */
export const EveningMode = {
  InPerson: 0,
  Online: 1,
  /** The parent chooses per booking. */
  Both: 2,
} as const;

/** Booking `mode` — sent on POST only when the evening is `Both`. */
export const BookingMode = {
  InPerson: 0,
  Online: 1,
} as const;
export type BookingModeValue = (typeof BookingMode)[keyof typeof BookingMode];

/** Booking `status`. */
export const BookingStatus = {
  Booked: 0,
  CancelledByParent: 1,
  CancelledBySchool: 2,
  Attended: 3,
  Absent: 4,
} as const;

export type BookingState = "NotOpen" | "Open" | "Closed";

/** Why a slot can't be picked; null when it is free. */
export type SlotUnavailableReason = "Taken" | "Blocked" | "SiblingClash";

/** `errors[0]` codes. `message` carries the readable text. */
export const ParentsEveningErrorCode = {
  NotFound: "PE_ErrNotFound",
  NoAccess: "PE_ErrNoAccess",
  BookingClosed: "PE_ErrBookingClosed",
  Cancelled: "PE_ErrCancelled",
  StudentNotInEvening: "PE_ErrStudentNotInEvening",
  TeacherNotForStudent: "PE_ErrTeacherNotForStudent",
  SlotBlocked: "PE_ErrSlotBlocked",
  SlotTaken: "PE_ErrSlotTaken",
  AlreadyBooked: "PE_ErrAlreadyBooked",
  SiblingClash: "PE_ErrSiblingClash",
  ChangeOtherTeacher: "PE_ErrChangeOtherTeacher",
  NotBooked: "PE_ErrNotBooked",
} as const;

/** `children` of GET /. */
export interface ParentsEveningChildDto {
  /** Student id (not the student-season id). */
  studentId: number;
  name: string;
  className: string;
  teacherCount: number;
  bookedCount: number;
}

/** Item of GET / — upcoming first, then the last 60 days. */
export interface ParentsEveningDto {
  id: number;
  title: string;
  description: string | null;
  /** School-local midnight, no zone. */
  eventDate: string;
  /** "HH:mm" */
  startTime: string;
  endTime: string;
  /** `EveningMode` */
  mode: number;
  location: string | null;
  bookingOpensAt: string;
  bookingClosesAt: string;
  bookingState: BookingState;
  children: ParentsEveningChildDto[];
}

/** GET /my-bookings item; also `myBooking` and the POST / PUT response. */
export interface ParentsEveningBookingDto {
  bookingId: number;
  eveningId: number;
  eveningTitle: string;
  eventDate: string;
  /** "HH:mm" */
  start: string;
  end: string;
  eveningTeacherId: number;
  teacherName: string;
  subjects: string;
  studentId: number;
  studentName: string;
  /** `BookingMode` */
  mode: number;
  /** `BookingStatus` */
  status: number;
  room: string | null;
  location: string | null;
  /** Online bookings only. */
  onlineLink: string | null;
  /** Only when the teacher made it visible. */
  teacherNote: string | null;
  /** Booking open and the meeting still Booked. */
  canChange: boolean;
}

export interface ParentsEveningSlotDto {
  slotId: number;
  start: string;
  end: string;
  available: boolean;
  unavailable: SlotUnavailableReason | null;
}

export interface ParentsEveningTeacherDto {
  eveningTeacherId: number;
  name: string;
  subjects: string;
  room: string | null;
  /**
   * The child's live booking with this teacher. Carries no slot id: its slot
   * is the one with the same start/end (shown as "Taken").
   */
  myBooking: ParentsEveningBookingDto | null;
  slots: ParentsEveningSlotDto[];
}

/** GET /{eveningId}/students/{studentId}/teachers */
export interface ParentsEveningChildTeachersDto {
  eveningId: number;
  title: string;
  eventDate: string;
  mode: number;
  bookingState: BookingState;
  canBook: boolean;
  studentId: number;
  studentName: string;
  className: string;
  teachers: ParentsEveningTeacherDto[];
}

/** POST /bookings */
export interface BookParentsEveningInput {
  slotId: number;
  studentId: number;
  /** Used only when the evening mode is `Both`. */
  mode: BookingModeValue;
}

/** PUT /bookings/{bookingId} — another time of the same teacher. */
export interface ChangeParentsEveningInput {
  bookingId: number;
  slotId: number;
}
