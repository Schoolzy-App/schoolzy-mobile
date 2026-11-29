import {
  type AnswerItemPayload,
  FALSE_OPTION_ID,
  type QuestionDto,
  type ReviewQuestionDto,
  TRUE_OPTION_ID,
} from "@/types/questions";

/**
 * Made-up questions for demo mode, in the API's shape (Schoolzy-LMS PR 276),
 * with an answer key so the demo can grade them like the server: homework
 * and exams reveal the key once "graded", self-tests straight away.
 */

interface Key {
  /** mcq / multipleChoice */
  correct?: number[];
  /** trueFalse / trueFalseWithCorrection */
  trueFalse?: boolean;
  /** shortAnswer / essay / the corrected sentence */
  model?: string;
  /** sentenceMatching: left pairId → right id */
  matches?: Record<number, number>;
  explanation?: string;
}

interface BankQuestion {
  q: Omit<QuestionDto, "number">;
  key: Key;
}

const BANK: BankQuestion[] = [
  {
    q: { id: 1, type: "mcq", text: "What is 3/4 + 1/8?", options: [{ id: 11, text: "4/12" }, { id: 12, text: "7/8" }, { id: 13, text: "1" }, { id: 14, text: "5/8" }], matchLeft: null, matchRight: null, marks: 2 },
    key: { correct: [12], explanation: "3/4 is 6/8, and 6/8 + 1/8 = 7/8." },
  },
  {
    q: { id: 2, type: "trueFalse", text: "Plant cells have a cell wall; animal cells don't.", options: null, matchLeft: null, matchRight: null, marks: 1 },
    key: { trueFalse: true, explanation: "The cell wall gives plant cells their fixed shape." },
  },
  {
    q: { id: 3, type: "trueFalseWithCorrection", text: "Water boils at 50 °C at sea level.", options: null, matchLeft: null, matchRight: null, marks: 2 },
    key: { trueFalse: false, model: "Water boils at 100 °C at sea level." },
  },
  {
    q: { id: 4, type: "multipleChoice", text: "Which of these are prime numbers?", options: [{ id: 41, text: "2" }, { id: 42, text: "9" }, { id: 43, text: "11" }, { id: 44, text: "15" }, { id: 45, text: "17" }], matchLeft: null, matchRight: null, marks: 3 },
    key: { correct: [41, 43, 45] },
  },
  {
    q: { id: 5, type: "shortAnswer", text: "Write the past tense of \"go\".", options: null, matchLeft: null, matchRight: null, marks: 1 },
    key: { model: "went" },
  },
  {
    q: {
      id: 6, type: "sentenceMatching", text: "Match each word to its meaning.", options: null, marks: 3,
      matchLeft: [{ pairId: 61, text: "Photosynthesis" }, { pairId: 62, text: "Evaporation" }, { pairId: 63, text: "Gravity" }],
      // Opaque ids, already shuffled, as the server sends them.
      matchRight: [{ id: 40211938476, text: "Liquid turning into gas" }, { id: 193847261055, text: "The force that pulls things down" }, { id: 77120398811, text: "How plants make food from light" }],
    },
    key: { matches: { 61: 77120398811, 62: 40211938476, 63: 193847261055 } },
  },
  {
    q: { id: 7, type: "essay", text: "Describe your favourite place in your town and why you like it. (80–120 words)", options: null, matchLeft: null, matchRight: null, marks: 5 },
    key: { model: "A clear description with at least two reasons, in 80–120 words." },
  },
  {
    q: { id: 8, type: "mcq", text: "Which is the largest fraction?", options: [{ id: 81, text: "1/2" }, { id: 82, text: "2/3" }, { id: 83, text: "3/5" }], matchLeft: null, matchRight: null, marks: 2 },
    key: { correct: [82], explanation: "As decimals: 0.5, 0.67 and 0.6." },
  },
  {
    q: { id: 9, type: "trueFalse", text: "0.25 is the same as 1/4.", options: null, matchLeft: null, matchRight: null, marks: 1 },
    key: { trueFalse: true },
  },
  {
    q: { id: 10, type: "shortAnswer", text: "Simplify 6/8.", options: null, matchLeft: null, matchRight: null, marks: 2 },
    key: { model: "3/4" },
  },
];

const byId = new Map(BANK.map((b) => [b.q.id, b]));

/** The questions with these ids, numbered in that order. */
export function demoQuestionSet(ids: number[]): QuestionDto[] {
  return ids
    .map((id) => byId.get(id))
    .filter((b): b is BankQuestion => !!b)
    .map((b, i) => ({ ...b.q, number: i + 1 }));
}

/** Every question, for the demo-only Question types preview. */
export const DEMO_QUESTIONS: QuestionDto[] = demoQuestionSet([1, 2, 3, 4, 5, 6, 7]);

/** How many bank questions a self-test can draw on. */
export const DEMO_BANK_SIZE = BANK.length;
export const demoBankIds = () => BANK.map((b) => b.q.id);

/**
 * The review shape for submitted answers. With `reveal` false (not graded
 * yet) every "correct" field is null, as the server sends it.
 */
export function demoReview(
  ids: number[],
  answers: AnswerItemPayload[],
  reveal: boolean,
  withMarks = false,
  /** Self-tests send an explanation; homework and exams don't. */
  withExplanation = false,
): ReviewQuestionDto[] {
  return demoQuestionSet(ids).map((q) => {
    const { key } = byId.get(q.id) as BankQuestion;
    const a = answers.find((x) => x.questionId === q.id);
    const tfChoice =
      a?.selectedOptionId === TRUE_OPTION_ID ? true : a?.selectedOptionId === FALSE_OPTION_ID ? false : null;
    let correct: boolean | null = null;
    if (reveal) {
      if (q.type === "mcq") correct = !!a?.selectedOptionId && key.correct?.includes(a.selectedOptionId) === true;
      if (q.type === "multipleChoice") {
        const s = [...(a?.selectedOptionIds ?? [])].sort().join(",");
        correct = s === [...(key.correct ?? [])].sort().join(",");
      }
      if (q.type === "trueFalse" || q.type === "trueFalseWithCorrection") correct = tfChoice === key.trueFalse;
      if (q.type === "sentenceMatching") {
        correct = (q.matchLeft ?? []).every(
          (l) => a?.matchingAnswers?.find((m) => m.pairId === l.pairId)?.selectedPairId === key.matches?.[l.pairId],
        );
      }
    }
    const marks = q.marks ?? 1;
    return {
      questionId: q.id,
      number: q.number,
      type: q.type,
      text: q.text,
      options: q.options
        ? q.options.map((o) => ({
            id: o.id,
            text: o.text,
            selected: a?.selectedOptionId === o.id || (a?.selectedOptionIds ?? []).includes(o.id),
            isCorrect: reveal ? key.correct?.includes(o.id) === true : null,
          }))
        : null,
      trueFalseAnswer: tfChoice,
      trueFalseCorrect: reveal && key.trueFalse !== undefined ? key.trueFalse : null,
      answerText: a?.answerText ?? null,
      modelAnswer: reveal ? (key.model ?? null) : null,
      matches: q.matchLeft
        ? q.matchLeft.map((l) => {
            const chosen = a?.matchingAnswers?.find((m) => m.pairId === l.pairId)?.selectedPairId;
            const right = (id?: number) => q.matchRight?.find((r) => r.id === id)?.text ?? null;
            return {
              leftText: l.text,
              chosenText: right(chosen),
              correctText: reveal ? right(key.matches?.[l.pairId]) : null,
              isCorrect: reveal ? chosen === key.matches?.[l.pairId] : null,
            };
          })
        : null,
      isCorrect: q.type === "shortAnswer" || q.type === "essay" ? null : correct,
      marks: withMarks ? marks : null,
      marksAwarded: withMarks && reveal ? (correct ? marks : correct === false ? 0 : Math.ceil(marks / 2)) : null,
      explanation: withExplanation ? (key.explanation ?? null) : null,
    };
  });
}

/** Self-test style scoring: auto-scored questions only. */
export function demoScore(ids: number[], answers: AnswerItemPayload[]) {
  const review = demoReview(ids, answers, true, false, true);
  const scorable = review.filter((r) => r.type !== "shortAnswer" && r.type !== "essay");
  const correct = scorable.filter((r) => r.isCorrect).length;
  return {
    review,
    scorableCount: scorable.length,
    correctCount: correct,
    scorePercent: scorable.length ? Math.round((correct / scorable.length) * 1000) / 10 : null,
  };
}
