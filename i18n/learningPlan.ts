import {
  AccommodationScope,
  GoalArea,
  GoalStatus,
  LearningPlanType,
  ProgressRating,
} from "@/types/api";
import { appLanguage, type AppLanguage } from "@/utils/language";

/**
 * Learning plan (People of Determination) copy, English and Arabic. The
 * wording matches the parent's web page (Parent → Learning plan), so a parent
 * who uses both reads the same words. The language follows `appLanguage()`.
 */
const en = {
  module: "Learning plan",
  moduleAlp: "Advanced plan",
  title: "Learning plan",
  typeIep: "Individual education plan (IEP)",
  typeAlp: "Advanced learning plan (ALP)",
  emptyTitle: "No learning plan yet",
  emptyBody: "When the school sends your child's learning plan, it shows up here.",
  refreshFailed: "Couldn't refresh. Showing the last loaded plan.",
  awaiting: (version: number) => `Awaiting your approval · version ${version}`,
  active: "Plan in place",
  underReview: "Being reviewed",
  closed: "Closed",
  changesRequested: "Changes requested",
  nextReview: "Next review",
  goals: "Goals",
  goalsCount: (n: number) => (n === 1 ? "1 goal" : `${n} goals`),
  tabPlan: "Plan",
  tabGoals: (n: number) => `Goals (${n})`,
  tabAccommodations: (n: number) => `Accommodations (${n})`,
  strengths: "Strengths",
  parentView: "Parent's view",
  studentVoice: "Student's view",
  nothingWritten: "The school hasn't added details to this part of the plan.",
  baseline: "Starting point",
  target: "Target",
  targetBy: (date: string) => `Target · ${date}`,
  lastProgress: "Latest progress",
  noProgress: "No progress recorded yet",
  noGoals: "This plan has no goals yet.",
  noAccommodations: "No accommodations in this plan.",
  accommodationsNote: (child: string) =>
    `What the school does for ${child} in class and in exams while the plan is in place.`,
  extraTime: (name: string, percent: number) => `${name} ${percent}%`,
  pdf: "PDF",
  review: "Review and approve",
  // ── Decision ──────────────────────────────────────────────────────────
  decisionTitle: "Your approval of the plan",
  decisionSummary: (child: string, version: number, goals: number, supports: number) =>
    `${child} · version ${version} · ${goals} goals · ${supports} accommodations`,
  decision: "Your decision",
  approve: "I approve",
  askChanges: "Ask for changes",
  comment: "What would you like to change?",
  commentPlaceholder: "Write the change you're asking for",
  signerName: "Your name",
  signerPlaceholder: "Full name",
  agree: (version: number) => `I have read the plan (version ${version}) and I agree to it.`,
  evidenceNote: "Your decision is saved with your name, the time and the device, and can't be edited.",
  send: "Send",
  sending: "Sending…",
  cancel: "Cancel",
  confirmTitle: "Confirm",
  confirmApprove: (child: string) => `You're approving ${child}'s learning plan.`,
  confirmChanges: (child: string) =>
    `You're asking the school to change ${child}'s plan. The school will update it and send it to you again.`,
  errDecision: "Choose approve or ask for changes.",
  errName: "Enter your name.",
  errAgree: "Tick the box to confirm you agree.",
  errComment: "Write what you'd like to change.",
  fixBelow: "Please check the highlighted fields.",
  errorTitle: "Not sent",
  errorGeneric: "Couldn't send your decision. Please try again.",
  planChanged: "The school has updated the plan. Please read the new version.",
  sent: "Your decision was sent to the school.",
  notWaiting: "This plan isn't waiting for your decision any more.",
  // ── After the decision ────────────────────────────────────────────────
  youApproved: "You approved the plan",
  youAskedChanges: "You asked for changes; the school is working on it",
  decidedLine: (name: string, when: string, version: number) =>
    `${name} · ${when} · version ${version}`,
  // ── Child page ────────────────────────────────────────────────────────
  attentionTitle: "Learning plan awaiting your approval",
  attentionSubtitle: (version: number) => `Version ${version}`,
  attentionCta: "Review",
  // ── Term progress reports ─────────────────────────────────────────────
  tabReports: (n: number) => `Reports (${n})`,
  reportTitle: "Progress report",
  newReport: "New progress report",
  readReport: "Read the report",
  noReports: "No progress reports yet. The school sends one at the end of each term.",
  newChip: "New",
  trendLine: (up: number, same: number, down: number) =>
    `${up} improved · ${same} the same · ${down} went down`,
  schoolComment: "The school's comment",
  startToEnd: "Start of the period → end",
  noUpdate: "No update this period",
  trendUp: "Improved",
  trendSame: "The same",
  trendDown: "Went down",
  sentOn: (date: string) => `Sent ${date}`,
  period: (from: string, to: string) => `${from} – ${to}`,
};

export type LearningPlanStrings = typeof en;

const ar: LearningPlanStrings = {
  module: "الخطة الفردية",
  moduleAlp: "خطة التعلم المتقدم",
  title: "الخطة الفردية",
  typeIep: "خطة فردية IEP",
  typeAlp: "خطة تعلم متقدم ALP",
  emptyTitle: "لا توجد خطة فردية بعد",
  emptyBody: "عندما ترسل المدرسة الخطة الفردية لطفلك ستظهر هنا.",
  refreshFailed: "تعذّر التحديث. نعرض آخر نسخة تم تحميلها.",
  awaiting: (version) => `بانتظار موافقتك · الإصدار ${version}`,
  active: "الخطة سارية",
  underReview: "قيد المراجعة",
  closed: "مغلقة",
  changesRequested: "مطلوب تعديل",
  nextReview: "المراجعة القادمة",
  goals: "الأهداف",
  goalsCount: (n) => (n === 1 ? "هدف واحد" : n === 2 ? "هدفان" : `${n} أهداف`),
  tabPlan: "الخطة",
  tabGoals: (n) => `الأهداف (${n})`,
  tabAccommodations: (n) => `التسهيلات (${n})`,
  strengths: "نقاط القوة",
  parentView: "رأي ولي الأمر",
  studentVoice: "رأي الطالب",
  nothingWritten: "لم تضف المدرسة تفاصيل لهذا الجزء من الخطة.",
  baseline: "البداية",
  target: "الهدف",
  targetBy: (date) => `الهدف · ${date}`,
  lastProgress: "آخر تقدم",
  noProgress: "لا يوجد تقدم مسجّل بعد",
  noGoals: "لا توجد أهداف في هذه الخطة بعد.",
  noAccommodations: "لا توجد تسهيلات في هذه الخطة.",
  accommodationsNote: (child) =>
    `هذه التسهيلات التي تقدّمها المدرسة لـ ${child} في الفصل وفي الامتحانات طوال فترة الخطة.`,
  extraTime: (name, percent) => `${name} ${percent}%`,
  pdf: "PDF",
  review: "مراجعة وموافقة",
  decisionTitle: "موافقتك على الخطة",
  decisionSummary: (child, version, goals, supports) =>
    `${child} · الإصدار ${version} · ${goals} أهداف · ${supports} تسهيلات`,
  decision: "قرارك",
  approve: "أوافق",
  askChanges: "أطلب تعديلاً",
  comment: "ما الذي تريد تغييره؟",
  commentPlaceholder: "اكتب التعديل الذي تطلبه",
  signerName: "اسمك",
  signerPlaceholder: "الاسم الكامل",
  agree: (version) => `قرأت الخطة (الإصدار ${version}) وأوافق عليها`,
  evidenceNote: "تُحفظ موافقتك باسمك ووقتها ومن أي جهاز، ولا يمكن تعديلها.",
  send: "إرسال",
  sending: "جارٍ الإرسال…",
  cancel: "إلغاء",
  confirmTitle: "تأكيد",
  confirmApprove: (child) => `ستوافق على الخطة الفردية لـ ${child}.`,
  confirmChanges: (child) =>
    `سترسل للمدرسة طلب تعديل على خطة ${child}. ستعدّل المدرسة الخطة وترسلها لك مرة أخرى.`,
  errDecision: "اختر الموافقة أو طلب التعديل.",
  errName: "اكتب اسمك.",
  errAgree: "ضع علامة لتأكيد موافقتك.",
  errComment: "اكتب ما تريد تغييره.",
  fixBelow: "من فضلك راجع الحقول المحددة.",
  errorTitle: "لم يتم الإرسال",
  errorGeneric: "تعذّر إرسال قرارك. حاول مرة أخرى.",
  planChanged: "عدّلت المدرسة الخطة. من فضلك اقرأ النسخة الجديدة.",
  sent: "تم إرسال قرارك للمدرسة.",
  notWaiting: "هذه الخطة لم تعد بانتظار قرارك.",
  youApproved: "وافقت على الخطة",
  youAskedChanges: "طلبت تعديلاً، والمدرسة تعمل عليه",
  decidedLine: (name, when, version) => `${name} · ${when} · الإصدار ${version}`,
  attentionTitle: "الخطة الفردية بانتظار موافقتك",
  attentionSubtitle: (version) => `الإصدار ${version}`,
  attentionCta: "مراجعة",
  tabReports: (n) => `التقارير (${n})`,
  reportTitle: "تقرير التقدم",
  newReport: "تقرير تقدم جديد",
  readReport: "قراءة التقرير",
  noReports: "لا توجد تقارير تقدم بعد. ترسل المدرسة تقريرًا في نهاية كل فترة.",
  newChip: "جديد",
  trendLine: (up, same, down) => `تحسّن ${up} · كما هو ${same} · تراجع ${down}`,
  schoolComment: "تعليق المدرسة",
  startToEnd: "أول الفترة ← آخرها",
  noUpdate: "لا تحديث في هذه الفترة",
  trendUp: "تحسّن",
  trendSame: "كما هو",
  trendDown: "تراجع",
  sentOn: (date) => `أُرسل في ${date}`,
  period: (from, to) => `${from} – ${to}`,
};

const TABLE: Record<AppLanguage, LearningPlanStrings> = { en, ar };

export function learningPlanStrings(language: AppLanguage = appLanguage()): LearningPlanStrings {
  return TABLE[language];
}

type Labels = Record<number, { en: string; ar: string }>;

const AREA: Labels = {
  [GoalArea.Academic]: { en: "Academic", ar: "أكاديمي" },
  [GoalArea.Communication]: { en: "Communication", ar: "التواصل" },
  [GoalArea.SocialEmotional]: { en: "Social and emotional", ar: "اجتماعي وانفعالي" },
  [GoalArea.Behaviour]: { en: "Behaviour", ar: "السلوك" },
  [GoalArea.Motor]: { en: "Motor skills", ar: "المهارات الحركية" },
  [GoalArea.LifeSkills]: { en: "Life skills", ar: "المهارات الحياتية" },
  [GoalArea.Other]: { en: "Other", ar: "أخرى" },
};

const GOAL_STATUS: Labels = {
  [GoalStatus.NotStarted]: { en: "Not started", ar: "لم يبدأ" },
  [GoalStatus.InProgress]: { en: "In progress", ar: "جارٍ" },
  [GoalStatus.Achieved]: { en: "Achieved", ar: "تحقق" },
  [GoalStatus.PartiallyAchieved]: { en: "Partly achieved", ar: "تحقق جزئياً" },
  [GoalStatus.NotAchieved]: { en: "Not achieved", ar: "لم يتحقق" },
  [GoalStatus.Discontinued]: { en: "Stopped", ar: "متوقف" },
};

const RATING: Labels = {
  [ProgressRating.NoProgress]: { en: "No progress", ar: "لا تقدم" },
  [ProgressRating.Emerging]: { en: "Emerging", ar: "في البداية" },
  [ProgressRating.Developing]: { en: "Developing", ar: "يتطوّر" },
  [ProgressRating.Secure]: { en: "Secure", ar: "ثابت" },
};

const SCOPE: Labels = {
  [AccommodationScope.Classroom]: { en: "In class", ar: "في الفصل" },
  [AccommodationScope.Exam]: { en: "In exams", ar: "في الامتحان" },
  [AccommodationScope.Both]: { en: "Class and exams", ar: "الفصل والامتحان" },
};

function label(table: Labels, value: number | null | undefined, fallback = ""): string {
  const row = value != null ? table[value] : undefined;
  return row ? row[appLanguage()] : fallback;
}

export const goalAreaLabel = (area: number) => label(AREA, area, label(AREA, GoalArea.Other));
export const goalStatusLabel = (status: number) => label(GOAL_STATUS, status);
export const ratingLabel = (rating: number | null | undefined) => label(RATING, rating);
export const scopeLabel = (scope: number) => label(SCOPE, scope);

/** "Learning plan" or, for a gifted student's plan, "Advanced plan". */
export function planModuleLabel(planType?: number | null): string {
  const s = learningPlanStrings();
  return planType === LearningPlanType.Alp ? s.moduleAlp : s.module;
}

/**
 * A server date without a zone ("2027-02-15T00:00:00") is a calendar date;
 * a `*Utc` field without one is UTC. Either way, read it as meant.
 */
function parse(value: string, utc: boolean): Date {
  const hasZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(value);
  return new Date(utc && !hasZone ? `${value}Z` : value);
}

/** "15 Feb 2027" / "١٥ فبراير ٢٠٢٧". */
export function formatPlanDate(value?: string | null): string {
  if (!value) return "";
  const d = parse(value, false);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleDateString(appLanguage() === "ar" ? "ar-EG" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d.toDateString();
  }
}

/** "13 Dec 2026, 09:42" in the phone's time zone, from a UTC timestamp. */
export function formatPlanDateTime(valueUtc?: string | null): string {
  if (!valueUtc) return "";
  const d = parse(valueUtc, true);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleString(appLanguage() === "ar" ? "ar-EG" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return d.toString();
  }
}
