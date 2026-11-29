import type {
  HomeworkDetailDto,
  HomeworkGradeDto,
  HomeworkListItemDto,
  Paged,
  SubmitResultDto,
} from "@/types/api";
import type { AnswerItemPayload } from "@/types/questions";

import { demoClassworkItems } from "./demoClassroom";
import { demoQuestionSet, demoReview } from "./demoQuestions";

/**
 * Homework for demo mode (Schoolzy-LMS PR 276 shapes), on the classroom
 * demo's homework items so To-do, Home and the subject pages agree. Turning
 * one in is kept in memory until the page reloads.
 */

/** Which bank questions each homework has; [] = files only. */
const QUESTIONS: Record<string, number[]> = {
  "Fractions worksheet": [1, 8, 9, 10, 4],
  "Long division practice": [10, 8],
  "Times tables": [9, 1],
  "Plant cell diagram": [],
  "Lab report: density": [2, 3, 7],
  "Book review: Wonder": [7, 5],
  "Past tense exercises": [5, 3, 6],
  "Reading comprehension": [6, 2],
};

const INSTRUCTIONS: Record<string, string> = {
  "Fractions worksheet": "Answer every question. Show your working on paper and attach a photo of it.",
  "Plant cell diagram": "Draw a plant cell and label the nucleus, cell wall, membrane, vacuole and chloroplasts. Attach a photo or a PDF.",
  "Lab report: density": "Write up the density experiment from Tuesday.",
};

interface Submission {
  submissionId: number;
  homeworkId: number;
  answers: AnswerItemPayload[];
  files: { id: number; fileName: string; contentType: string; sizeBytes: number | null; url: string }[];
  graded: boolean;
  score: number | null;
  feedback: string | null;
  submittedAt: string;
}

const daysAgoUtc = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

const submissions = new Map<number, Submission>();
let nextSubmission = 7000;

function homeworkItems() {
  return demoClassworkItems().filter(({ item }) => item.kind === "homework");
}

/** Past submissions for the homework the classroom demo shows as done. */
function seed() {
  if (submissions.size) return;
  for (const { item } of homeworkItems()) {
    if (item.status !== "turnedIn" && item.status !== "graded") continue;
    const ids = QUESTIONS[item.title] ?? [];
    const answers: AnswerItemPayload[] = demoQuestionSet(ids).map((q) =>
      q.type === "mcq"
        ? { questionId: q.id, selectedOptionId: q.options?.[1]?.id }
        : q.type === "trueFalse"
          ? { questionId: q.id, selectedOptionId: -1 }
          : q.type === "trueFalseWithCorrection"
            ? { questionId: q.id, selectedOptionId: -2, answerText: "Water boils at 100 °C." }
            : q.type === "sentenceMatching"
              ? { questionId: q.id, matchingAnswers: (q.matchLeft ?? []).map((l, i) => ({ pairId: l.pairId, selectedPairId: q.matchRight?.[(i + 2) % 3]?.id ?? 0 })) }
              : { questionId: q.id, answerText: q.type === "essay" ? "We measured the mass and volume of three blocks and divided mass by volume." : "went" },
    );
    const id = item.submissionId ?? nextSubmission++;
    submissions.set(item.id, {
      submissionId: id,
      homeworkId: item.id,
      answers,
      files:
        item.title === "Lab report: density"
          ? [{ id: 1, fileName: "density-table.jpg", contentType: "image/jpeg", sizeBytes: 812_000, url: `/api/mobile/student/homeworks/answer-files/1` }]
          : [],
      graded: item.status === "graded",
      score: item.score,
      feedback: item.status === "graded" ? "Good work. Check question 2 again: look at the denominators." : null,
      submittedAt: daysAgoUtc(item.title === "Times tables" ? 9 : 4),
    });
  }
}

function listItem(entry: ReturnType<typeof homeworkItems>[number]): HomeworkListItemDto {
  seed();
  const { item, subjectName } = entry;
  const sub = submissions.get(item.id);
  return {
    id: item.id,
    title: item.title,
    subjectId: item.subjectId,
    subjectName,
    startDate: item.startDate,
    endDate: item.endDate,
    totalPoints: item.points,
    questionsCount: (QUESTIONS[item.title] ?? []).length,
    attachmentsCount: item.attachmentsCount,
    status: item.status as HomeworkListItemDto["status"],
    submissionId: sub?.submissionId ?? null,
    score: sub?.graded ? sub.score : null,
  };
}

export function demoHomeworks(params: Record<string, unknown> | undefined): Paged<HomeworkListItemDto> {
  const pageNumber = Number(params?.pageNumber ?? 1) || 1;
  const pageSize = Math.min(Number(params?.pageSize ?? 20) || 20, 50);
  const all = homeworkItems()
    .sort((a, b) => b.item.postedAt.localeCompare(a.item.postedAt))
    .map(listItem);
  const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
  return {
    items: all.slice((pageNumber - 1) * pageSize, pageNumber * pageSize),
    pageNumber,
    pageSize,
    totalCount: all.length,
    totalPages,
    hasNextPage: pageNumber < totalPages,
  };
}

export function demoHomework(id: number): HomeworkDetailDto | null {
  const entry = homeworkItems().find(({ item }) => item.id === id);
  if (!entry) return null;
  const base = listItem(entry);
  return {
    ...base,
    instructions: INSTRUCTIONS[entry.item.title] ?? null,
    canSubmit: base.status === "assigned" || base.status === "missing",
    attachments: entry.item.attachmentsCount
      ? [{ id: 1, fileName: "worksheet.pdf", contentType: "application/pdf", url: `api/mobile/student/homeworks/${id}/attachments/1` }]
      : [],
    questions: demoQuestionSet(QUESTIONS[entry.item.title] ?? []),
    upload: { maxFiles: 5, maxFileBytes: 10 * 1024 * 1024, extensions: [".jpg", ".jpeg", ".png", ".webp", ".pdf"] },
  };
}

/** JSON body `{ answers }`, or FormData with `answers` (JSON text) and `files`. */
export function demoSubmitHomework(id: number, data: unknown): SubmitResultDto | null {
  seed();
  const entry = homeworkItems().find(({ item }) => item.id === id);
  if (!entry) return null;
  const existing = submissions.get(id);
  if (existing) return { submissionId: existing.submissionId, alreadySubmitted: true };

  let answers: AnswerItemPayload[] = [];
  let fileCount = 0;
  if (data && typeof (data as FormData).get === "function") {
    const form = data as FormData;
    const raw = form.get("answers");
    const parsed = typeof raw === "string" ? JSON.parse(raw) : [];
    answers = Array.isArray(parsed) ? parsed : (parsed.answers ?? []);
    fileCount = form.getAll("files").length;
  } else {
    const body = typeof data === "string" ? JSON.parse(data) : data;
    answers = (body as { answers?: AnswerItemPayload[] })?.answers ?? [];
  }

  const submissionId = nextSubmission++;
  submissions.set(id, {
    submissionId,
    homeworkId: id,
    answers,
    files: Array.from({ length: fileCount }, (_, i) => ({
      id: 100 + i,
      fileName: `answer-${i + 1}.jpg`,
      contentType: "image/jpeg",
      sizeBytes: 1_200_000,
      url: `/api/mobile/student/homeworks/answer-files/${100 + i}`,
    })),
    graded: false,
    score: null,
    feedback: null,
    submittedAt: new Date().toISOString(),
  });
  // To-do, Home and the subject page see it as turned in too.
  entry.item.status = "turnedIn";
  entry.item.submissionId = submissionId;
  return { submissionId, alreadySubmitted: false };
}

export function demoHomeworkGrade(submissionId: number): HomeworkGradeDto | null {
  seed();
  const sub = [...submissions.values()].find((s) => s.submissionId === submissionId);
  if (!sub) return null;
  const entry = homeworkItems().find(({ item }) => item.id === sub.homeworkId);
  if (!entry) return null;
  return {
    submissionId,
    homeworkId: sub.homeworkId,
    title: entry.item.title,
    subjectId: entry.item.subjectId,
    subjectName: entry.subjectName,
    submittedAt: sub.submittedAt,
    isGraded: sub.graded,
    score: sub.graded ? sub.score : null,
    totalPoints: entry.item.points,
    teacherFeedback: sub.graded ? sub.feedback : null,
    questions: demoReview(QUESTIONS[entry.item.title] ?? [], sub.answers, sub.graded),
    files: sub.files,
  };
}
