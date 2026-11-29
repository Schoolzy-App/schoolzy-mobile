/**
 * Exams and self-tests — Schoolzy-LMS PR 276,
 * doc `docs/mobile-api/student-homework-exams-selftests.md`.
 *
 * startDate / endDate are school-local with no zone; startedAt, endsAt,
 * serverNow and submittedAt are UTC ("…Z").
 */

import type { QuestionDto, ReviewQuestionDto } from "../questions";
import type { TeacherAttachmentDto } from "./studentHomework";

export type ExamState =
  | "notOpenYet"
  | "open"
  | "inProgress"
  | "timeUp"
  | "submitted"
  | "graded"
  | "closed"
  | "ended";

export interface ExamListItemDto {
  id: number;
  title: string;
  subjectId: number;
  subjectName: string;
  startDate: string | null;
  endDate: string | null;
  durationMinutes: number | null;
  totalMarks: number | null;
  questionsCount: number;
  state: ExamState;
  submissionId: number | null;
  score: number | null;
}

/** GET exams/{id}: the header only (no questions, no attachments). */
export interface ExamDetailDto {
  id: number;
  title: string;
  instructions: string | null;
  subjectId: number;
  subjectName: string;
  startDate: string | null;
  endDate: string | null;
  durationMinutes: number | null;
  totalMarks: number | null;
  questionCount: number;
  state: ExamState;
  submissionId: number | null;
  startedAt: string | null;
  endsAt: string | null;
  serverNow: string;
  graceSeconds: number;
}

/** POST exams/{id}/start — starts or resumes (same times, same order). */
export interface ExamSessionDto {
  examId: number;
  submissionId: number;
  startedAt: string;
  /** Null when untimed. */
  endsAt: string | null;
  serverNow: string;
  graceSeconds: number;
  attachments: TeacherAttachmentDto[];
  questions: QuestionDto[];
}

export interface ExamResultDto {
  submissionId: number;
  examId: number;
  title: string;
  subjectId: number;
  subjectName: string;
  submittedAt: string | null;
  isGraded: boolean;
  score: number | null;
  totalMarks: number | null;
  teacherFeedback: string | null;
  questions: ReviewQuestionDto[];
}
