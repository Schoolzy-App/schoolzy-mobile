/**
 * The student Home page — `GET /api/mobile/student/dashboard`, in one call.
 * Built in Schoolzy-LMS `StudentDashboardSelfController` (branch
 * `feat/student-dashboard-api`, doc `docs/mobile-api/student-home-dashboard.md`).
 *
 * Text comes in the request language (`Accept-Language`). Times are
 * school-local with no zone: show them as they come.
 */

import type { ClassworkItemDto, TodoRowDto } from "./studentClassroom";

export interface StudentHeaderDto {
  /** Student name followed by the father's name. */
  fullName: string;
  initials: string;
  code: string | null;
  /** e.g. "Year 8"; null when the student has no class. */
  yearGroup: string | null;
  /** e.g. "8B"; null when the student has no class. */
  className: string | null;
  academicYear: string | null;
  /** API path of the photo (GET with the bearer token); null when the school set none. */
  photoUrl: string | null;
}

export type TodayAttendance =
  | "present"
  | "absent"
  | "late"
  | "leftEarly"
  | "excused"
  | "notRecorded";

export interface StudentPeriodDto {
  periodNumber: number;
  /** "HH:mm", school-local. */
  startTime: string;
  endTime: string;
  subjectName: string;
  teacherName: string | null;
  /** The web timetable's colour key: blue, burgundy, green, amber, purple, grey. */
  colorKey: string;
}

export interface StudentTodayPanelDto {
  date: string;
  attendance: TodayAttendance;
  /** Empty on days off and outside the active year. */
  periods: StudentPeriodDto[];
  currentPeriodNumber: number | null;
  /** Null after school and on days off: no "Next" box then. */
  nextPeriodNumber: number | null;
}

export interface StudentAttendanceSummaryDto {
  /** Whole academic year; null when nothing is recorded yet. */
  percentage: number | null;
  presentDays: number;
  absentDays: number;
  recordedDays: number;
}

export interface StudentBehaviourPanelDto {
  /** Merit minus demerit, this academic year. */
  net: number;
  merit: number;
  demerit: number;
  /** Net points over the last 7 days. */
  lastSevenDays: number;
  houseName: string | null;
  houseColour: string | null;
  houseRank: number | null;
  houseCount: number | null;
}

export interface StudentWorkSummaryDto {
  dueThisWeek: number;
  missing: number;
}

export interface StudentResultDto {
  item: ClassworkItemDto;
  subjectName: string;
  colorHex: string;
}

export interface SubjectChipDto {
  subjectId: number;
  name: string;
  colorHex: string;
  iconKey: string;
  doneCount: number;
  totalCount: number;
}

export type DashboardSection =
  | "header"
  | "today"
  | "attendance"
  | "behaviour"
  | "notifications"
  | "classwork";

/** GET /api/mobile/student/dashboard */
export interface StudentDashboardDto {
  header: StudentHeaderDto;
  /** Null when it failed to load (see `failedSections`). */
  today: StudentTodayPanelDto | null;
  attendance: StudentAttendanceSummaryDto | null;
  /** Null when the school turned behaviour off (hide the tile), or it failed. */
  behaviour: StudentBehaviourPanelDto | null;
  unreadNotifications: number;
  work: StudentWorkSummaryDto;
  /** At most 3: missing first, then nearest due date. */
  dueSoon: TodoRowDto[];
  /** At most 3 graded items, newest first. */
  latestResults: StudentResultDto[];
  averagePercent: number | null;
  subjects: SubjectChipDto[];
  /** Parts that couldn't load; the rest of the page still shows. */
  failedSections: DashboardSection[];
}
