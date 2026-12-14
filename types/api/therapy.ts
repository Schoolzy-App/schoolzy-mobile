/**
 * People of Determination — therapy sessions (Schoolzy-LMS #348).
 *
 * The school plans weekly sessions (speech, occupational, …) for a child and
 * records each one. The parent sees the schedule, attendance and the summary
 * the therapist chose to send — never the internal notes. Enums go over the
 * wire as numbers.
 */

export const TherapySessionStatus = {
  Scheduled: 1,
  Attended: 2,
  StudentAbsent: 3,
  TherapistAbsent: 4,
  Cancelled: 5,
} as const;
export type TherapySessionStatus = (typeof TherapySessionStatus)[keyof typeof TherapySessionStatus];

/** One weekly plan: what, who, when. */
export interface TherapyPlanDto {
  typeName: string;
  therapistName: string;
  /** Days of the week, 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** "HH:mm" */
  startTime: string;
  durationMinutes: number;
  place?: string | null;
}

/** One session in the list (or the next one). */
export interface TherapySessionRowDto {
  id: number;
  /** A date without a time ("2026-12-13T00:00:00"). */
  date: string;
  startTime: string;
  typeName: string;
  status: TherapySessionStatus;
  /** The therapist sent a summary for it. */
  hasSummary: boolean;
  /** A summary the parent hasn't opened yet. */
  isUnread: boolean;
}

export interface TherapyDto {
  /** The child has a current plan or any sessions: the child-page tile shows. */
  enabled: boolean;
  unreadCount: number;
  next?: TherapySessionRowDto | null;
  plans: TherapyPlanDto[];
  /** "yyyy-MM", newest first: the months that have past (or recorded) sessions. */
  months: string[];
  /** The month shown. */
  month?: string | null;
  /** Past sessions of that month, newest first. */
  sessions: TherapySessionRowDto[];
}

/** One session. Opening it marks the summary read. */
export interface TherapySessionDto {
  id: number;
  date: string;
  startTime: string;
  durationMinutes: number;
  typeName: string;
  therapistName: string;
  status: TherapySessionStatus;
  /** Only when the therapist sent it to the parent. */
  summary?: string | null;
  homeActivity?: string | null;
  /** The learning-plan goals the session worked on (names only). */
  goals: string[];
}
