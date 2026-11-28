import {
  type AnswerDraft,
  type AnswerItemPayload,
  FALSE_OPTION_ID,
  type Question,
} from "@/types/questions";

/** Helpers shared by the homework, exam and self-test answer screens. */

export function emptyAnswer(): AnswerDraft {
  return { selectedOptionId: null, selectedOptionIds: [], text: "", matches: {} };
}

/**
 * Whether the student has answered enough to count the question as done.
 * A "false" with correction counts once there's a correction; the web
 * doesn't require it, so this only drives the progress count, not submit.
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
      return q.pairs.length > 0 && q.pairs.every((p) => a.matches[p.id] != null);
  }
}

/** The submit body item for one question, in the web DTO's shape. */
export function toAnswerPayload(q: Question, a: AnswerDraft | undefined): AnswerItemPayload {
  const d = a ?? emptyAnswer();
  const text = d.text.trim();
  const usesText =
    q.kind === "shortAnswer" ||
    q.kind === "essay" ||
    (q.kind === "trueFalseCorrection" && d.selectedOptionId === FALSE_OPTION_ID);
  const usesOption = q.kind === "mcq" || q.kind === "trueFalse" || q.kind === "trueFalseCorrection";
  return {
    questionId: q.id,
    selectedOptionId: usesOption ? d.selectedOptionId : null,
    selectedOptionIds: q.kind === "multipleAnswers" ? [...d.selectedOptionIds] : [],
    answerText: usesText && text ? text : null,
    matchingAnswers:
      q.kind === "matching"
        ? q.pairs
            .filter((p) => d.matches[p.id] != null)
            .map((p) => ({ pairId: p.id, selectedPairId: d.matches[p.id] }))
        : [],
  };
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

/** Right-hand texts in a stable shuffled order, so the answer isn't just "same row". */
export function shuffledRights(q: Question): { id: number; text: string }[] {
  const items = q.pairs.map((p) => ({ id: p.id, text: p.right }));
  // Deterministic per question: the order doesn't jump on every render.
  let seed = q.id * 9301 + 49297;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
