import type {
  ExamDetailDto,
  ExamListItemDto,
  ExamResultDto,
  ExamSessionDto,
  ExamState,
  Paged,
  SubmitResultDto,
} from "@/types/api";
import type { AnswerItemPayload } from "@/types/questions";

import { demoClassworkItems } from "./demoClassroom";
import { demoQuestionSet, demoReview } from "./demoQuestions";

/**
 * Exams for demo mode, with the server's timer rules (PR 276): `start`
 * creates or resumes a session with a fixed `endsAt`; submit is refused
 * with 409 `timeUp` after `endsAt + 60 s`.
 *
 * Sessions are kept in localStorage, so reloading the page behaves like the
 * app being killed: opening the exam again resumes it. To try the countdown
 * quickly, in the browser console: `__schoolzyDemoExamMinutes = 1`, then
 * start the exam. `localStorage.removeItem("demo_exam_sessions")` resets.
 */

const GRACE = 60;
const STORE = "demo_exam_sessions";

interface Session {
  submissionId: number;
  startedAt: string;
  endsAt: string | null;
  submitted?: { answers: AnswerItemPayload[]; at: string };
}

interface DemoExam {
  id: number;
  title: string;
  subjectId: number;
  subjectName: string;
  startDate: string | null;
  endDate: string | null;
  durationMinutes: number | null;
  questionIds: number[];
  /** A graded past exam: its submission is seeded. */
  graded?: { score: number; feedback: string };
  closed?: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
function schoolDate(days: number, hh: number, mm: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hh)}:${pad(mm)}:00`;
}
/** A school-local "…T…" read as the phone's local time. */
const localMs = (s: string) => new Date(s).getTime();

function exams(): DemoExam[] {
  const items = demoClassworkItems().filter(({ item }) => item.kind === "exam");
  const byTitle = (t: string) => items.find(({ item }) => item.title === t);
  const list: DemoExam[] = [];
  const quiz = byTitle("Unit 3 quiz");
  if (quiz)
    list.push({
      id: quiz.item.id, title: quiz.item.title, subjectId: quiz.item.subjectId, subjectName: quiz.subjectName,
      startDate: schoolDate(-1, 8, 0), endDate: schoolDate(9, 23, 59), durationMinutes: 20, questionIds: [1, 8, 9, 4, 6],
    });
  const test = byTitle("Matter and energy test");
  if (test)
    list.push({
      id: test.item.id, title: test.item.title, subjectId: test.item.subjectId, subjectName: test.subjectName,
      startDate: schoolDate(-6, 10, 0), endDate: schoolDate(-5, 12, 0), durationMinutes: 30, questionIds: [2, 3, 6],
      graded: { score: 16, feedback: "Well done. Revise how evaporation differs from boiling." },
    });
  const grammar = byTitle("Grammar quiz");
  if (grammar)
    list.push({
      id: grammar.item.id, title: grammar.item.title, subjectId: grammar.item.subjectId, subjectName: grammar.subjectName,
      startDate: schoolDate(-4, 9, 0), endDate: schoolDate(-3, 23, 59), durationMinutes: 15, questionIds: [5, 3],
    });
  list.push({
    id: 520, title: "Forces and motion quiz", subjectId: 2, subjectName: "Science",
    startDate: schoolDate(3, 10, 0), endDate: schoolDate(3, 23, 59), durationMinutes: 25, questionIds: [2, 6],
  });
  return list;
}

function readSessions(): Record<number, Session> {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(STORE) ?? "{}");
  } catch {
    return {};
  }
}
function writeSessions(s: Record<number, Session>) {
  try {
    globalThis.localStorage?.setItem(STORE, JSON.stringify(s));
  } catch {
    // demo only
  }
}

function sessions(): Record<number, Session> {
  const s = readSessions();
  // The graded past exam's submission.
  for (const e of exams()) {
    if (e.graded && !s[e.id]) {
      const at = new Date(localMs(e.startDate as string) + 20 * 60_000).toISOString();
      s[e.id] = {
        submissionId: 8000 + e.id,
        startedAt: new Date(localMs(e.startDate as string)).toISOString(),
        endsAt: at,
        submitted: { answers: [{ questionId: 2, selectedOptionId: -1 }, { questionId: 3, selectedOptionId: -2, answerText: "Water boils at 100 °C." }], at },
      };
    }
  }
  return s;
}

function stateOf(e: DemoExam, s: Session | undefined, now = Date.now()): ExamState {
  if (s?.submitted) return e.graded ? "graded" : "submitted";
  if (e.closed) return "closed";
  if (s) {
    const end = s.endsAt ? Date.parse(s.endsAt) : null;
    return end != null && now > end + GRACE * 1000 ? "timeUp" : "inProgress";
  }
  if (e.startDate && now < localMs(e.startDate)) return "notOpenYet";
  if (e.endDate && now > localMs(e.endDate)) return "ended";
  return "open";
}

const marksOf = (e: DemoExam) => demoQuestionSet(e.questionIds).reduce((n, q) => n + (q.marks ?? 1), 0);
const totalOf = (e: DemoExam) => (e.graded ? 20 : marksOf(e));

function listItem(e: DemoExam, all: Record<number, Session>): ExamListItemDto {
  const s = all[e.id];
  const state = stateOf(e, s);
  return {
    id: e.id, title: e.title, subjectId: e.subjectId, subjectName: e.subjectName,
    startDate: e.startDate, endDate: e.endDate, durationMinutes: e.durationMinutes, totalMarks: totalOf(e),
    questionsCount: e.questionIds.length, state,
    submissionId: s?.submitted ? s.submissionId : null,
    score: state === "graded" ? (e.graded?.score ?? null) : null,
  };
}

export function demoExams(params: Record<string, unknown> | undefined): Paged<ExamListItemDto> {
  const all = sessions();
  const items = exams().map((e) => listItem(e, all));
  const pageNumber = Number(params?.pageNumber ?? 1) || 1;
  return { items, pageNumber, pageSize: 20, totalCount: items.length, totalPages: 1, hasNextPage: false };
}

export function demoExam(id: number): ExamDetailDto | null {
  const e = exams().find((x) => x.id === id);
  if (!e) return null;
  const s = sessions()[id];
  const item = listItem(e, sessions());
  return {
    id, title: e.title,
    instructions: e.durationMinutes ? "Answer every question. The exam is sent by itself when the time is up." : null,
    subjectId: e.subjectId, subjectName: e.subjectName, startDate: e.startDate, endDate: e.endDate,
    durationMinutes: e.durationMinutes, totalMarks: item.totalMarks, questionCount: e.questionIds.length,
    state: item.state, submissionId: item.submissionId,
    startedAt: s?.startedAt ?? null, endsAt: s?.endsAt ?? null, serverNow: new Date().toISOString(), graceSeconds: GRACE,
  };
}

/** `{ error }` mirrors the server's 409 codes. */
export function demoStartExam(id: number): ExamSessionDto | { error: string } | null {
  const e = exams().find((x) => x.id === id);
  if (!e) return null;
  const all = sessions();
  let s = all[id];
  const state = stateOf(e, s);
  if (state === "submitted" || state === "graded") return { error: "alreadySubmitted" };
  if (state === "timeUp") return { error: "timeUp" };
  if (state === "notOpenYet") return { error: "examNotOpenYet" };
  if (state === "ended") return { error: "examEnded" };
  if (state === "closed") return { error: "examClosed" };
  if (!s) {
    const override = (globalThis as { __schoolzyDemoExamMinutes?: number }).__schoolzyDemoExamMinutes;
    const minutes = override ?? e.durationMinutes;
    const start = Date.now();
    let end = minutes ? start + minutes * 60_000 : null;
    if (e.endDate) end = Math.min(end ?? Infinity, localMs(e.endDate));
    s = { submissionId: 9000 + id, startedAt: new Date(start).toISOString(), endsAt: end != null && Number.isFinite(end) ? new Date(end).toISOString() : null };
    all[id] = s;
    writeSessions(all);
  }
  return {
    examId: id, submissionId: s.submissionId, startedAt: s.startedAt, endsAt: s.endsAt,
    serverNow: new Date().toISOString(), graceSeconds: GRACE,
    attachments: [],
    questions: demoQuestionSet(e.questionIds).map((q) => ({ ...q, marks: undefined })),
  };
}

export function demoSubmitExam(id: number, data: unknown): SubmitResultDto | { error: string } | null {
  const e = exams().find((x) => x.id === id);
  if (!e) return null;
  const all = sessions();
  const s = all[id];
  if (!s) return { error: "examNotStarted" };
  if (s.submitted) return { submissionId: s.submissionId, alreadySubmitted: true };
  if (s.endsAt && Date.now() > Date.parse(s.endsAt) + GRACE * 1000) return { error: "timeUp" };
  const body = typeof data === "string" ? JSON.parse(data) : data;
  s.submitted = { answers: (body as { answers?: AnswerItemPayload[] })?.answers ?? [], at: new Date().toISOString() };
  writeSessions(all);
  return { submissionId: s.submissionId, alreadySubmitted: false };
}

export function demoExamResult(submissionId: number): ExamResultDto | null {
  const all = sessions();
  const entry = Object.entries(all).find(([, s]) => s.submissionId === submissionId && s.submitted);
  if (!entry) return null;
  const e = exams().find((x) => x.id === Number(entry[0]));
  if (!e) return null;
  const s = entry[1];
  const graded = !!e.graded;
  return {
    submissionId, examId: e.id, title: e.title, subjectId: e.subjectId, subjectName: e.subjectName,
    submittedAt: s.submitted?.at ?? null, isGraded: graded,
    score: graded ? (e.graded?.score ?? null) : null, totalMarks: totalOf(e),
    teacherFeedback: graded ? (e.graded?.feedback ?? null) : null,
    questions: demoReview(e.questionIds, s.submitted?.answers ?? [], graded, true),
  };
}
