/**
 * Questions in homework, exams and self-tests, as the answer screens use them.
 *
 * Mirrors the question shape of Schoolzy-LMS PR 276
 * (`docs/mobile-api/student-homework-exams-selftests.md`, "The 7 question
 * types"): homework detail, exam start and self-test take all send it, and
 * never send the correct answers. `fromQuestionDto` turns the API shape into
 * this one; the answer side is the web's `StudentAnswerItemDto`.
 */

/** The app's names for the 7 types. */
export type QuestionKind =
  | "mcq" // pick one option
  | "trueFalse"
  | "shortAnswer"
  | "essay"
  | "trueFalseCorrection" // true/false, plus the corrected sentence when false
  | "multipleAnswers" // pick several options
  | "matching"; // match each left sentence to a right text

/** The API's `type` values. */
export type ApiQuestionType =
  | "mcq"
  | "trueFalse"
  | "shortAnswer"
  | "essay"
  | "trueFalseWithCorrection"
  | "multipleChoice"
  | "sentenceMatching";

export const QUESTION_KIND_BY_API: Record<ApiQuestionType, QuestionKind> = {
  mcq: "mcq",
  trueFalse: "trueFalse",
  shortAnswer: "shortAnswer",
  essay: "essay",
  trueFalseWithCorrection: "trueFalseCorrection",
  multipleChoice: "multipleAnswers",
  sentenceMatching: "matching",
};

export interface QuestionOption {
  id: number;
  text: string;
}

/** A left sentence; answered with the `id` of a right text. */
export interface MatchLeft {
  pairId: number;
  text: string;
}

/** A right text. `id` is opaque (< 2^48): send it back exactly as received. */
export interface MatchRight {
  id: number;
  text: string;
}

/** A question as the API sends it while answering. */
export interface QuestionDto {
  id: number;
  number: number;
  type: ApiQuestionType;
  text: string;
  options: QuestionOption[] | null;
  matchLeft: MatchLeft[] | null;
  /** Already shuffled by the server, same order on every call. */
  matchRight: MatchRight[] | null;
  /** Some screens send the question's marks; null when not. */
  marks?: number | null;
}

export interface Question {
  id: number;
  /** 1-based, as the teacher ordered them. */
  number: number;
  kind: QuestionKind;
  text: string;
  points: number | null;
  /** mcq and multipleAnswers. */
  options: QuestionOption[];
  /** matching */
  matchLeft: MatchLeft[];
  matchRight: MatchRight[];
}

export function fromQuestionDto(dto: QuestionDto, index = 0): Question {
  return {
    id: dto.id,
    number: dto.number || index + 1,
    kind: QUESTION_KIND_BY_API[dto.type] ?? "shortAnswer",
    text: dto.text ?? "",
    points: dto.marks ?? null,
    options: dto.options ?? [],
    matchLeft: dto.matchLeft ?? [],
    matchRight: dto.matchRight ?? [],
  };
}

/** What the student has entered for one question so far. */
export interface AnswerDraft {
  /** mcq, trueFalse, trueFalseCorrection (TRUE_OPTION_ID / FALSE_OPTION_ID). */
  selectedOptionId: number | null;
  /** multipleAnswers. */
  selectedOptionIds: number[];
  /** shortAnswer, essay, and the correction of trueFalseCorrection. */
  text: string;
  /** matching: left `pairId` → the chosen right `id`. */
  matches: Record<number, number>;
}

/** The API's option ids for True and False. */
export const TRUE_OPTION_ID = -1;
export const FALSE_OPTION_ID = -2;

/** One answer in a submit body (homework, exam, self-test). */
export interface AnswerItemPayload {
  questionId: number;
  selectedOptionId?: number;
  selectedOptionIds?: number[];
  answerText?: string;
  matchingAnswers?: { pairId: number; selectedPairId: number }[];
}

// ─── Reviewing answers (homework grade, exam result, self-test result) ──────

export interface ReviewOptionDto {
  id: number;
  text: string;
  selected: boolean;
  /** Null until graded. */
  isCorrect: boolean | null;
}

export interface ReviewMatchDto {
  leftText: string;
  chosenText: string | null;
  correctText: string | null;
  isCorrect: boolean | null;
}

/** Every "correct" field is null until the teacher grades (self-tests: always filled). */
export interface ReviewQuestionDto {
  questionId: number;
  number: number;
  type: ApiQuestionType;
  text: string;
  options: ReviewOptionDto[] | null;
  /** The student's choice. */
  trueFalseAnswer: boolean | null;
  trueFalseCorrect: boolean | null;
  /** The student's text (short answer, essay, correction). */
  answerText: string | null;
  modelAnswer: string | null;
  matches: ReviewMatchDto[] | null;
  /** Stays null for short answer / essay (marked by hand). */
  isCorrect: boolean | null;
  /** Exams only. */
  marks: number | null;
  marksAwarded: number | null;
  /** Self-tests only. */
  explanation: string | null;
}
