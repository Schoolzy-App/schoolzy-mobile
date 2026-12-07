import type {
  CreateSelfTestDto,
  SelfTestHistoryItemDto,
  SelfTestIndexDto,
  SelfTestResultDto,
  SelfTestSetupDto,
  SelfTestTakeDto,
  SubmitResultDto,
} from "@/types/api";
import type { AnswerItemPayload } from "@/types/questions";

import { demoQuestionSet, demoScore } from "./demoQuestions";

/**
 * Practice tests for demo mode, with the server's rules (PR 276): created
 * tests start their timer at once; past `endsAt + 60 s` a submit is 409
 * `timeUp` and the test closes empty. Kept in localStorage like exams.
 */

const GRACE = 60;
const STORE = "demo_self_tests";

const BANK: Record<number, { name: string; ids: number[] }> = {
  1: { name: "Mathematics", ids: [1, 8, 9, 10, 4] },
  2: { name: "Science", ids: [2, 3, 6] },
  3: { name: "English", ids: [5, 7] },
  4: { name: "Arabic", ids: [] },
};

interface Test {
  id: number;
  subjectId: number;
  difficulty: string;
  durationMinutes: number | null;
  startedAt: string;
  endsAt: string | null;
  questionIds: number[];
  submitted?: { answers: AnswerItemPayload[]; at: string };
}

function read(): Test[] {
  try {
    const raw = globalThis.localStorage?.getItem(STORE);
    if (raw) return JSON.parse(raw);
  } catch {
    // demo only
  }
  // Two finished tests so progress isn't empty.
  const day = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
  return [
    { id: 601, subjectId: 1, difficulty: "easy", durationMinutes: 10, startedAt: day(6), endsAt: day(6), questionIds: [1, 8, 9],
      submitted: { answers: [{ questionId: 1, selectedOptionId: 12 }, { questionId: 8, selectedOptionId: 81 }, { questionId: 9, selectedOptionId: -1 }], at: day(6) } },
    { id: 602, subjectId: 2, difficulty: "", durationMinutes: null, startedAt: day(2), endsAt: null, questionIds: [2, 3, 6],
      submitted: { answers: [{ questionId: 2, selectedOptionId: -1 }, { questionId: 3, selectedOptionId: -2, answerText: "It boils at 100 °C." }], at: day(2) } },
  ];
}
function write(t: Test[]) {
  try {
    globalThis.localStorage?.setItem(STORE, JSON.stringify(t));
  } catch {
    // demo only
  }
}

function available(subjectId: number, difficulty: string): number {
  const n = BANK[subjectId]?.ids.length ?? 0;
  return difficulty && difficulty !== "any" ? Math.max(0, Math.ceil(n * 0.6)) : n;
}

/** Time ran out while away: the server closes it with nothing answered. */
function closeExpired(tests: Test[]): Test[] {
  let changed = false;
  for (const t of tests) {
    if (!t.submitted && t.endsAt && Date.now() > Date.parse(t.endsAt) + GRACE * 1000) {
      t.submitted = { answers: [], at: new Date(Date.parse(t.endsAt)).toISOString() };
      changed = true;
    }
  }
  if (changed) write(tests);
  return tests;
}

function historyItem(t: Test): SelfTestHistoryItemDto {
  const score = t.submitted ? demoScore(t.questionIds, t.submitted.answers) : null;
  return {
    id: t.id, subjectId: t.subjectId, subjectName: BANK[t.subjectId]?.name ?? "",
    difficulty: (t.difficulty || null) as SelfTestHistoryItemDto["difficulty"], durationMinutes: t.durationMinutes,
    questionsCount: t.questionIds.length, scorableCount: score?.scorableCount ?? 0, correctCount: score?.correctCount ?? 0,
    scorePercent: score?.scorePercent ?? null, startedAt: t.startedAt, submittedAt: t.submitted?.at ?? null,
    isSubmitted: !!t.submitted,
  };
}

export function demoSelfTests(): SelfTestIndexDto {
  const tests = closeExpired(read()).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const items = tests.map(historyItem);
  const done = items.filter((i) => i.isSubmitted && i.scorePercent != null);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const subjects = [...new Set(done.map((d) => d.subjectId))].map((sid) => {
    const mine = done.filter((d) => d.subjectId === sid);
    return {
      subjectId: sid, name: BANK[sid]?.name ?? "", attempts: mine.length,
      averageScore: avg(mine.map((m) => m.scorePercent as number)),
      bestScore: Math.max(...mine.map((m) => m.scorePercent as number)),
      lastScore: mine[0].scorePercent, lastDate: mine[0].submittedAt,
    };
  });
  return {
    progress: {
      completedTests: done.length,
      questionsAnswered: done.reduce((n, d) => n + d.questionsCount, 0),
      averageScore: avg(done.map((d) => d.scorePercent as number)),
      bestScore: done.length ? Math.max(...done.map((d) => d.scorePercent as number)) : null,
      subjects,
      recent: done.slice(0, 5),
    },
    history: { items, pageNumber: 1, pageSize: 10, totalCount: items.length, totalPages: 1, hasNextPage: false },
  };
}

export function demoSelfTestSetup(): SelfTestSetupDto {
  return {
    hasClass: true, className: "8B", yearName: "2026/2027",
    subjects: Object.entries(BANK).map(([id, b]) => ({ id: Number(id), name: b.name, availableQuestions: b.ids.length })),
    minQuestions: 1, maxQuestions: 50, maxDurationMinutes: 180,
  };
}

export const demoSelfTestAvailable = (params: Record<string, unknown> | undefined) =>
  available(Number(params?.subjectId), String(params?.difficulty ?? ""));

export function demoCreateSelfTest(data: unknown): { id: number } | { error: string } {
  const body = (typeof data === "string" ? JSON.parse(data) : data) as CreateSelfTestDto;
  if (!body?.subjectId) return { error: "chooseSubject" };
  const ids = (BANK[body.subjectId]?.ids ?? []).slice(0, available(body.subjectId, body.difficulty));
  if (!ids.length) return { error: "noQuestions" };
  if (body.questionCount < 1 || body.questionCount > 50) return { error: "invalidQuestionCount" };
  const tests = read();
  const id = Math.max(600, ...tests.map((t) => t.id)) + 1;
  const now = Date.now();
  const minutes = body.durationMinutes || null;
  tests.push({
    id, subjectId: body.subjectId, difficulty: body.difficulty === "any" ? "" : body.difficulty,
    durationMinutes: minutes, startedAt: new Date(now).toISOString(),
    endsAt: minutes ? new Date(now + minutes * 60_000).toISOString() : null,
    questionIds: ids.slice(0, body.questionCount),
  });
  write(tests);
  return { id };
}

export function demoSelfTest(id: number): SelfTestTakeDto | null {
  const t = closeExpired(read()).find((x) => x.id === id);
  if (!t) return null;
  return {
    id, subjectName: BANK[t.subjectId]?.name ?? "",
    difficulty: (t.difficulty || null) as SelfTestTakeDto["difficulty"], durationMinutes: t.durationMinutes,
    startedAt: t.startedAt, endsAt: t.endsAt, serverNow: new Date().toISOString(), graceSeconds: GRACE,
    isSubmitted: !!t.submitted,
    questions: t.submitted ? [] : demoQuestionSet(t.questionIds).map((q) => ({ ...q, marks: undefined })),
  };
}

export function demoSubmitSelfTest(id: number, data: unknown): SubmitResultDto | { error: string } | null {
  const tests = read();
  const t = tests.find((x) => x.id === id);
  if (!t) return null;
  if (t.submitted) return { submissionId: id, alreadySubmitted: true };
  if (t.endsAt && Date.now() > Date.parse(t.endsAt) + GRACE * 1000) {
    t.submitted = { answers: [], at: new Date().toISOString() };
    write(tests);
    return { error: "timeUp" };
  }
  const body = typeof data === "string" ? JSON.parse(data) : data;
  t.submitted = { answers: (body as { answers?: AnswerItemPayload[] })?.answers ?? [], at: new Date().toISOString() };
  write(tests);
  return { submissionId: id, alreadySubmitted: false };
}

export function demoSelfTestResult(id: number): SelfTestResultDto | null {
  const t = closeExpired(read()).find((x) => x.id === id);
  if (!t?.submitted) return null;
  const score = demoScore(t.questionIds, t.submitted.answers);
  return {
    id, subjectName: BANK[t.subjectId]?.name ?? "",
    difficulty: (t.difficulty || null) as SelfTestResultDto["difficulty"], durationMinutes: t.durationMinutes,
    startedAt: t.startedAt, submittedAt: t.submitted.at, questionsCount: t.questionIds.length,
    scorableCount: score.scorableCount, correctCount: score.correctCount, scorePercent: score.scorePercent,
    questions: score.review,
  };
}
