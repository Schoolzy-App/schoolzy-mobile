/**
 * Homework and exams — Schoolzy-LMS PR 276,
 * doc `docs/mobile-api/student-homework-exams-selftests.md`.
 *
 * startDate / endDate are school-local with no zone. Timer values
 * (startedAt, endsAt, serverNow, submittedAt) are UTC and end in "Z".
 */

import type { QuestionDto, ReviewQuestionDto } from "../questions";

export interface Paged<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
}

/** `{ submissionId, alreadySubmitted }` — a second submit is a 200, not an error. */
export interface SubmitResultDto {
  submissionId: number;
  alreadySubmitted: boolean;
}

/**
 * A teacher's file. `url` is an API path (e.g.
 * `api/mobile/student/homeworks/{id}/attachments/{attachmentId}`): resolve
 * it against the API host and send the bearer token.
 */
export interface TeacherAttachmentDto {
  id: number;
  fileName: string;
  contentType: string;
  url: string;
}

// ─── Homework ────────────────────────────────────────────────────────────────

export type HomeworkStatus = "assigned" | "missing" | "turnedIn" | "graded";

export interface HomeworkListItemDto {
  id: number;
  title: string;
  subjectId: number;
  subjectName: string;
  startDate: string | null;
  endDate: string | null;
  totalPoints: number | null;
  questionsCount: number;
  attachmentsCount: number;
  status: HomeworkStatus;
  submissionId: number | null;
  /** Only when graded. */
  score: number | null;
}

export interface HomeworkUploadRulesDto {
  maxFiles: number;
  maxFileBytes: number;
  /** e.g. [".jpg", ".jpeg", ".png", ".webp", ".pdf"] */
  extensions: string[];
}

export interface HomeworkDetailDto extends HomeworkListItemDto {
  instructions: string | null;
  /** False once turned in. */
  canSubmit: boolean;
  attachments: TeacherAttachmentDto[];
  /** Can be empty: then the answer is just files. */
  questions: QuestionDto[];
  upload: HomeworkUploadRulesDto;
}

/** The student's own uploaded file; `url` is an API path (bearer token). */
export interface HomeworkAnswerFileDto {
  id: number;
  fileName: string;
  contentType: string;
  sizeBytes: number | null;
  url: string;
}

export interface HomeworkGradeDto {
  submissionId: number;
  homeworkId: number;
  title: string;
  subjectId: number;
  subjectName: string;
  /** UTC */
  submittedAt: string | null;
  isGraded: boolean;
  score: number | null;
  totalPoints: number | null;
  teacherFeedback: string | null;
  questions: ReviewQuestionDto[];
  files: HomeworkAnswerFileDto[];
}
