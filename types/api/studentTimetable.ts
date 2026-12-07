/**
 * GET /api/mobile/student/timetable/week?date= — the student's week.
 * Schoolzy-LMS PR 275, doc `docs/mobile-api/student-portal-endpoints.md` §1.
 * Dates are school-local with no zone; times are "HH:mm".
 */

export type WeekDayName =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";

export interface WeekLessonDto {
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectId: number;
  subjectName: string;
  /** The substitute when `isSubstitution`; null while one is pending. */
  teacherName: string | null;
  isSubstitution: boolean;
  /** A substitute hasn't been chosen yet. */
  substitutePending: boolean;
  colorKey: string;
}

export interface WeekDayDto {
  date: string;
  dayOfWeek: WeekDayName;
  isWeekend: boolean;
  /** A holiday for the student's grade or the whole school: show it instead of the lessons. */
  holidayName: string | null;
  lessons: WeekLessonDto[];
}

export interface StudentWeekTimetableDto {
  weekStart: string;
  weekEnd: string;
  today: string;
  /** False outside the active year: every day is empty. */
  isActiveYear: boolean;
  /** Always 7 days, from the first school day after the weekend. */
  days: WeekDayDto[];
}
