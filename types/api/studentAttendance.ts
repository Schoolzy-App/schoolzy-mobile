/**
 * GET /api/mobile/student/attendance?from=&to=&status=&page=&pageSize=
 * Schoolzy-LMS PR 275, doc `docs/mobile-api/student-portal-endpoints.md` §2.
 * Current season, newest first. Dates are school-local with no zone.
 */

export type AttendanceStatus =
  | "present"
  | "absent"
  | "late"
  | "leftEarly"
  | "excused"
  | "unexcused";

export interface AttendanceRecordDto {
  id: number;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
}

/** Same from/to as the list, but ignores `status`. Counts days (latest record per day). */
export interface AttendanceTotalsDto {
  recordedDays: number;
  /** present + late + leftEarly */
  attendedDays: number;
  /** attended ÷ recorded, 1 decimal; null when nothing is recorded. */
  attendancePercent: number | null;
  present: number;
  absent: number;
  late: number;
  leftEarly: number;
  excused: number;
  unexcused: number;
}

export interface StudentAttendancePageDto {
  items: AttendanceRecordDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  totals: AttendanceTotalsDto;
}

export interface StudentAttendanceQuery {
  /** "yyyy-MM-dd", inclusive. */
  from?: string;
  to?: string;
  status?: AttendanceStatus[];
  page?: number;
  pageSize?: number;
}
