/**
 * People of Determination — the daily communication book (Schoolzy-LMS #347).
 *
 * The school writes a short note about the child's day; the parent reads it
 * and replies. Enums go over the wire as numbers.
 */

/** The teacher's note of the child's mood (one face). */
export const DailyMood = {
  Great: 1,
  Good: 2,
  Okay: 3,
  Hard: 4,
  Upset: 5,
} as const;
export type DailyMood = (typeof DailyMood)[keyof typeof DailyMood];

/** How much of a meal the child ate. */
export const DailyMealAmount = {
  All: 1,
  Some: 2,
  Little: 3,
  None: 4,
} as const;
export type DailyMealAmount = (typeof DailyMealAmount)[keyof typeof DailyMealAmount];

export const DailyToileting = {
  Independent: 1,
  WithHelp: 2,
  Accident: 3,
} as const;
export type DailyToileting = (typeof DailyToileting)[keyof typeof DailyToileting];

/** One day in the list. */
export interface DailyNoteRowDto {
  id: number;
  /** The school day, a date without a time ("2026-12-14T00:00:00"). */
  date: string;
  mood?: DailyMood | null;
  /** The first words of "how the day went". */
  preview: string;
  replies: number;
  /** Not opened yet, or the school replied since. */
  isUnread: boolean;
}

/** GET …/daily-book — one child's book for one month. */
export interface DailyBookDto {
  /** The school keeps a book for this child. Old notes stay readable when off. */
  enabled: boolean;
  unreadCount: number;
  /** Months that have notes, newest first, "yyyy-MM". */
  months: string[];
  /** The month shown, "yyyy-MM"; null when there are no notes. */
  month?: string | null;
  notes: DailyNoteRowDto[];
}

export interface DailyNoteAnswerDto {
  question: string;
  answer?: boolean | null;
}

export interface DailyNoteReplyDto {
  id: number;
  fromParent: boolean;
  userName?: string | null;
  text: string;
  createdAtUtc: string;
  /** A school reply the parent hasn't seen before this load. */
  isNew: boolean;
}

/**
 * GET …/daily-book/{noteId} — only the parts the teacher filled in. Opening it
 * tells the school the parent read it (the teacher can no longer edit it).
 */
export interface DailyNoteDto {
  id: number;
  date: string;
  mood?: DailyMood | null;
  dayText: string;
  breakfast?: DailyMealAmount | null;
  lunch?: DailyMealAmount | null;
  toileting?: DailyToileting | null;
  toiletingNote?: string | null;
  homePractice?: string | null;
  answers: DailyNoteAnswerDto[];
  teacherName?: string | null;
  sentAtUtc?: string | null;
  replies: DailyNoteReplyDto[];
}

/** POST …/daily-book/{noteId}/replies. Up to 1000 characters. */
export interface DailyBookReplyInput {
  text: string;
}
