/**
 * People of Determination — shadow teacher (Schoolzy-LMS #349).
 *
 * A shadow teacher or learning support assistant goes with a child in class.
 * The parent sees who, when, and each day's attendance from the school's
 * Reception sign-in — never the school's daily notes. Enums go over the wire
 * as numbers.
 */

export const ShadowAttendance = {
  Expected: 1,
  Present: 2,
  Late: 3,
  Absent: 4,
  /** A school staff member: present unless the school marks the day absent. */
  Staff: 5,
} as const;
export type ShadowAttendance = (typeof ShadowAttendance)[keyof typeof ShadowAttendance];

export const ShadowRole = {
  ShadowTeacher: 1,
  SupportAssistant: 2,
} as const;
export type ShadowRole = (typeof ShadowRole)[keyof typeof ShadowRole];

export interface ShadowTodayDto {
  /** Today is one of their days. */
  scheduled: boolean;
  state: ShadowAttendance;
  /** "HH:mm", school time. */
  inAt?: string | null;
  outAt?: string | null;
}

/** One current shadow teacher of the child. */
export interface ParentShadowDto {
  name: string;
  role: ShadowRole;
  /** Days of the week, 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** "HH:mm" */
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string;
  today: ShadowTodayDto;
}

/** One school day of the month. */
export interface ParentShadowDayDto {
  /** A date without a time ("2026-12-13T00:00:00"). */
  date: string;
  shadowName: string;
  state: ShadowAttendance;
  inAt?: string | null;
  outAt?: string | null;
}

export interface ParentShadowPageDto {
  /** The child has (or had this year) a shadow teacher: the child-page tile shows. */
  enabled: boolean;
  shadows: ParentShadowDto[];
  /** "yyyy-MM", newest first. */
  months: string[];
  /** The month shown. */
  month?: string | null;
  /** Days of that month up to today, newest first. */
  days: ParentShadowDayDto[];
  /** Days they came (on time or late). */
  present: number;
  /** Days that counted (not still expected). */
  scheduled: number;
}
