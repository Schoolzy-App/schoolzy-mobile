/**
 * Self-tests (practice tests from the school's public question bank) —
 * Schoolzy-LMS PR 276, doc "Self-tests (phase 4)". Only the student sees them.
 * Timer values are UTC ("…Z").
 */

import type { QuestionDto, ReviewQuestionDto } from "../questions";
import type { Paged } from "./studentHomework";

export type SelfTestDifficulty = "easy" | "medium" | "hard";

export interface SelfTestSubjectProgressDto {
  subjectId: number;
  name: string;
  attempts: number;
  averageScore: number | null;
  bestScore: number | null;
  lastScore: number | null;
  lastDate: string | null;
}

export interface SelfTestHistoryItemDto {
  id: number;
  subjectId: number;
  subjectName: string;
  /** null / "" = any */
  difficulty: SelfTestDifficulty | "" | null;
  durationMinutes: number | null;
  questionsCount: number;
  scorableCount: number;
  correctCount: number;
  scorePercent: number | null;
  startedAt: string;
  submittedAt: string | null;
  isSubmitted: boolean;
}

export interface SelfTestProgressDto {
  completedTests: number;
  questionsAnswered: number;
  averageScore: number | null;
  bestScore: number | null;
  subjects: SelfTestSubjectProgressDto[];
  recent: SelfTestHistoryItemDto[];
}

/** GET self-tests?pageNumber=&pageSize= */
export interface SelfTestIndexDto {
  progress: SelfTestProgressDto;
  history: Paged<SelfTestHistoryItemDto>;
}

/** GET self-tests/setup */
export interface SelfTestSetupDto {
  hasClass: boolean;
  className: string | null;
  yearName: string | null;
  subjects: { id: number; name: string; availableQuestions: number }[];
  minQuestions: number;
  maxQuestions: number;
  maxDurationMinutes: number;
}

/** POST self-tests — the timer starts now. */
export interface CreateSelfTestDto {
  subjectId: number;
  /** "" or "any" = any */
  difficulty: SelfTestDifficulty | "any";
  questionCount: number;
  /** null / 0 = untimed, max 180 */
  durationMinutes: number | null;
}

/** GET self-tests/{id} */
export interface SelfTestTakeDto {
  id: number;
  subjectName: string;
  difficulty: SelfTestDifficulty | "" | null;
  durationMinutes: number | null;
  startedAt: string;
  endsAt: string | null;
  serverNow: string;
  graceSeconds: number;
  /** True also when the time ran out while the app was away: open the result. */
  isSubmitted: boolean;
  questions: QuestionDto[];
}

/** GET self-tests/{id}/result — always with the answer key. */
export interface SelfTestResultDto {
  id: number;
  subjectName: string;
  difficulty: SelfTestDifficulty | "" | null;
  durationMinutes: number | null;
  startedAt: string;
  submittedAt: string | null;
  questionsCount: number;
  scorableCount: number;
  correctCount: number;
  /** Auto-scored questions only. */
  scorePercent: number | null;
  questions: ReviewQuestionDto[];
}
