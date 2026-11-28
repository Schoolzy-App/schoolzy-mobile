import type { Question } from "@/types/questions";

/**
 * One question of each of the 7 types, for the demo-only Questions preview
 * (`QuestionsPreviewScreen`). Made up; no endpoint behind it yet.
 */
export const DEMO_QUESTIONS: Question[] = [
  {
    id: 1,
    kind: "mcq",
    text: "What is 3/4 + 1/8?",
    points: 2,
    options: [
      { id: 11, text: "4/12" },
      { id: 12, text: "7/8" },
      { id: 13, text: "1" },
      { id: 14, text: "5/8" },
    ],
    pairs: [],
  },
  {
    id: 2,
    kind: "trueFalse",
    text: "Plant cells have a cell wall; animal cells don't.",
    points: 1,
    options: [],
    pairs: [],
  },
  {
    id: 3,
    kind: "trueFalseCorrection",
    text: "Water boils at 50 °C at sea level.",
    points: 2,
    options: [],
    pairs: [],
  },
  {
    id: 4,
    kind: "multipleAnswers",
    text: "Which of these are prime numbers?",
    points: 3,
    options: [
      { id: 41, text: "2" },
      { id: 42, text: "9" },
      { id: 43, text: "11" },
      { id: 44, text: "15" },
      { id: 45, text: "17" },
    ],
    pairs: [],
  },
  {
    id: 5,
    kind: "shortAnswer",
    text: "Write the past tense of \"go\".",
    points: 1,
    options: [],
    pairs: [],
  },
  {
    id: 6,
    kind: "matching",
    text: "Match each word to its meaning.",
    points: 3,
    options: [],
    pairs: [
      { id: 61, left: "Photosynthesis", right: "How plants make food from light" },
      { id: 62, left: "Evaporation", right: "Liquid turning into gas" },
      { id: 63, left: "Gravity", right: "The force that pulls things down" },
    ],
  },
  {
    id: 7,
    kind: "essay",
    text: "Describe your favourite place in your town and why you like it. (80–120 words)",
    points: 5,
    options: [],
    pairs: [],
  },
];
