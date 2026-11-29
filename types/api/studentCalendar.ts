/**
 * Calendar and class meetings — Schoolzy-LMS PR 275,
 * doc `docs/mobile-api/student-portal-endpoints.md` §4–5.
 * Dates are school-local with no zone.
 */

export type CalendarEventKind = "homework" | "exam" | "meeting";

export interface CalendarEventDto {
  kind: CalendarEventKind;
  id: number;
  subjectId: number | null;
  title: string;
  start: string;
  /** Meetings only. */
  end: string | null;
  colorHex: string;
}

/** GET /api/mobile/student/calendar?from=&to= (both required, ≤ 120 days) */
export interface StudentCalendarDto {
  from: string;
  to: string;
  events: CalendarEventDto[];
}

export type MeetingType = "inPerson" | "online" | "hybrid";
export type MeetingStatus = "scheduled" | "completed" | "cancelled";

/** GET /api/mobile/student/class-meetings?from=&to= — oldest first, no cancelled ones. */
export interface ClassMeetingListItemDto {
  id: number;
  title: string;
  start: string;
  end: string | null;
  meetingType: MeetingType;
  status: MeetingStatus;
  location: string | null;
  room: string | null;
  hasOnlineLink: boolean;
  className: string | null;
  colorHex: string;
}

/** GET /api/mobile/student/class-meetings/{id} — can be cancelled when opened from a notification. */
export interface ClassMeetingDetailDto {
  id: number;
  title: string;
  start: string;
  end: string | null;
  meetingType: MeetingType;
  status: MeetingStatus;
  location: string | null;
  room: string | null;
  /** Absolute http(s) only; anything else is null. */
  onlineLink: string | null;
  description: string | null;
  agenda: string | null;
  notes: string | null;
  organizedBy: string | null;
  className: string | null;
  colorHex: string;
}
