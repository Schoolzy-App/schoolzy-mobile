import {
  type AnswerDraft,
  type AnswerItemPayload,
  FALSE_OPTION_ID,
  type Question,
} from "@/types/questions";

/** Helpers shared by the homework, exam and self-test answer screens. */

/** The server cuts text at 4000 characters; the inputs stop there too. */
export const MAX_ANSWER_TEXT = 4000;

export function emptyAnswer(): AnswerDraft {
  return { selectedOptionId: null, selectedOptionIds: [], text: "", matches: {} };
}

/**
 * Whether the student has answered enough to count the question as done.
 * A "false" with correction counts once there's a correction. This only
 * drives the progress count: unanswered questions can still be submitted.
 */
export function isAnswered(q: Question, a: AnswerDraft | undefined): boolean {
  if (!a) return false;
  switch (q.kind) {
    case "mcq":
    case "trueFalse":
      return a.selectedOptionId != null;
    case "trueFalseCorrection":
      return (
        a.selectedOptionId != null &&
        (a.selectedOptionId !== FALSE_OPTION_ID || a.text.trim().length > 0)
      );
    case "multipleAnswers":
      return a.selectedOptionIds.length > 0;
    case "shortAnswer":
    case "essay":
      return a.text.trim().length > 0;
    case "matching":
      return q.matchLeft.length > 0 && q.matchLeft.every((l) => a.matches[l.pairId] != null);
  }
}

/** One answer for the submit body, or null when nothing was entered (left out). */
export function toAnswerPayload(q: Question, a: AnswerDraft | undefined): AnswerItemPayload | null {
  if (!a) return null;
  const text = a.text.trim().slice(0, MAX_ANSWER_TEXT);
  switch (q.kind) {
    case "mcq":
    case "trueFalse":
      return a.selectedOptionId != null ? { questionId: q.id, selectedOptionId: a.selectedOptionId } : null;
    case "trueFalseCorrection":
      if (a.selectedOptionId == null) return null;
      return a.selectedOptionId === FALSE_OPTION_ID && text
        ? { questionId: q.id, selectedOptionId: a.selectedOptionId, answerText: text }
        : { questionId: q.id, selectedOptionId: a.selectedOptionId };
    case "multipleAnswers":
      return a.selectedOptionIds.length ? { questionId: q.id, selectedOptionIds: [...a.selectedOptionIds] } : null;
    case "shortAnswer":
    case "essay":
      return text ? { questionId: q.id, answerText: text } : null;
    case "matching": {
      const pairs = q.matchLeft
        .filter((l) => a.matches[l.pairId] != null)
        .map((l) => ({ pairId: l.pairId, selectedPairId: a.matches[l.pairId] }));
      return pairs.length ? { questionId: q.id, matchingAnswers: pairs } : null;
    }
  }
}

/** The whole `answers` array: unanswered questions are left out, as the API allows. */
export function toAnswersBody(
  questions: Question[],
  answers: Record<number, AnswerDraft>,
): AnswerItemPayload[] {
  return questions
    .map((q) => toAnswerPayload(q, answers[q.id]))
    .filter((x): x is AnswerItemPayload => x !== null);
}

export function answeredCount(questions: Question[], answers: Record<number, AnswerDraft>): number {
  return questions.filter((q) => isAnswered(q, answers[q.id])).length;
}

export const QUESTION_KIND_LABEL: Record<Question["kind"], string> = {
  mcq: "Choose one",
  trueFalse: "True or false",
  shortAnswer: "Short answer",
  essay: "Essay",
  trueFalseCorrection: "True or false + correction",
  multipleAnswers: "Choose all that apply",
  matching: "Match the sentences",
};
