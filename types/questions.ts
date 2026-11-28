/**
 * Questions in homework, exams and self-tests, as the answer screens use them.
 *
 * The app's own model, not an API shape. The homework / exam / self-test
 * endpoints aren't documented yet, so each one gets a small mapper into this
 * model when its hand-off doc arrives. The answer side follows the web's
 * `StudentHomeworkSubmitDto` (Schoolzy-LMS WebApp), which the plan says the
 * mobile submit endpoint reuses.
 */

/** The web's `QuestionType` enum, by name. */
export type QuestionKind =
  | "mcq" // 1: one option
  | "trueFalse" // 2
  | "shortAnswer" // 3
  | "essay" // 4
  | "trueFalseCorrection" // 5: true/false, plus a correction when false
  | "multipleAnswers" // 6: several options ("MultipleChoice" on the web)
  | "matching"; // 7: sentence matching

export const QUESTION_KIND_BY_TYPE: Record<number, QuestionKind> = {
  1: "mcq",
  2: "trueFalse",
  3: "shortAnswer",
  4: "essay",
  5: "trueFalseCorrection",
  6: "multipleAnswers",
  7: "matching",
};

export interface QuestionOption {
  id: number;
  text: string;
}

/** One row of a matching question: the left text and its own right text. */
export interface MatchingPair {
  id: number;
  left: string;
  right: string;
}

export interface Question {
  id: number;
  kind: QuestionKind;
  text: string;
  /** Null when the teacher set no points. */
  points: number | null;
  /** mcq and multipleAnswers, in display order. */
  options: QuestionOption[];
  /** matching, in display order of the left side. */
  pairs: MatchingPair[];
}

/** What the student has entered for one question so far. */
export interface AnswerDraft {
  /** mcq, trueFalse, trueFalseCorrection (TRUE_OPTION_ID / FALSE_OPTION_ID). */
  selectedOptionId: number | null;
  /** multipleAnswers. */
  selectedOptionIds: number[];
  /** shortAnswer, essay, and the correction of trueFalseCorrection. */
  text: string;
  /** matching: left pair id → the pair id whose right text was picked. */
  matches: Record<number, number>;
}

/** The web's option ids for True and False. */
export const TRUE_OPTION_ID = -1;
export const FALSE_OPTION_ID = -2;

/** One answer as the web's `StudentAnswerItemDto` posts it. */
export interface AnswerItemPayload {
  questionId: number;
  selectedOptionId: number | null;
  selectedOptionIds: number[];
  answerText: string | null;
  matchingAnswers: { pairId: number; selectedPairId: number }[];
}
