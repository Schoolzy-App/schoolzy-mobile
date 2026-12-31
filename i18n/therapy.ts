import { TherapySessionStatus } from "@/types/api";
import { appLanguage, type AppLanguage } from "@/utils/language";

/**
 * Therapy sessions (People of Determination) copy, English and Arabic. The
 * wording matches the parent's web page (Parent → Therapy sessions), so a
 * parent who uses both reads the same words. The language follows
 * `appLanguage()`.
 */
const en = {
  module: "Therapy",
  title: "Therapy sessions",
  subtitle: "The schedule, attendance and the therapist's summaries.",
  emptyTitle: "No therapy sessions",
  emptyBody: "Your child has no therapy sessions.",
  refreshFailed: "Couldn't refresh. Showing what was last loaded.",
  next: "Next session",
  noNext: "No upcoming session.",
  schedule: "Weekly schedule",
  past: "Past sessions",
  noPastMonth: "No sessions this month.",
  newer: "Newer",
  older: "Older",
  unread: "New",
  unreadCount: (n: number) => (n === 1 ? "1 new summary" : `${n} new summaries`),
  minutes: (n: number) => `${n} min`,
  pdf: "Month PDF",
  // ── Session ───────────────────────────────────────────────────────────
  summary: "Therapist's summary",
  noSummary: "No summary was sent for this session.",
  home: "To do at home",
  goals: "Goals worked on",
  noReply: "To ask about a session, use the daily book or a complaint.",
};

export type TherapyStrings = typeof en;

const ar: TherapyStrings = {
  module: "جلسات العلاج",
  title: "جلسات العلاج",
  subtitle: "المواعيد والحضور وملخصات الأخصائي.",
  emptyTitle: "مفيش جلسات علاج",
  emptyBody: "ابنك/بنتك ملهمش جلسات علاج.",
  refreshFailed: "تعذّر التحديث. يظهر آخر ما تم تحميله.",
  next: "الجلسة الجاية",
  noNext: "مفيش جلسة جاية.",
  schedule: "المواعيد الأسبوعية",
  past: "الجلسات اللي فاتت",
  noPastMonth: "مفيش جلسات في الشهر ده.",
  newer: "الأحدث",
  older: "الأقدم",
  unread: "جديد",
  unreadCount: (n: number) => (n === 1 ? "ملخص جديد" : `${n} ملخصات جديدة`),
  minutes: (n: number) => `${n} دقيقة`,
  pdf: "تقرير الشهر PDF",
  summary: "ملخص الأخصائي",
  noSummary: "مفيش ملخص اتبعت للجلسة دي.",
  home: "تعملوه في البيت",
  goals: "الأهداف اللي اشتغلوا عليها",
  noReply: "لو عندك سؤال عن جلسة، استخدم الكراسة اليومية أو الشكاوى.",
};

const TABLE: Record<AppLanguage, TherapyStrings> = { en, ar };

export function therapyStrings(language: AppLanguage = appLanguage()): TherapyStrings {
  return TABLE[language];
}

const STATUS: Record<number, { en: string; ar: string }> = {
  [TherapySessionStatus.Scheduled]: { en: "Scheduled", ar: "مجدولة" },
  [TherapySessionStatus.Attended]: { en: "Attended", ar: "حضر" },
  [TherapySessionStatus.StudentAbsent]: { en: "Student absent", ar: "الطالب غايب" },
  [TherapySessionStatus.TherapistAbsent]: { en: "Therapist absent", ar: "الأخصائي غايب" },
  [TherapySessionStatus.Cancelled]: { en: "Cancelled", ar: "اتلغت" },
};

export function statusLabel(status?: number | null): string {
  const row = status != null ? STATUS[status] : undefined;
  return row ? row[appLanguage()] : "";
}

const DAY: { en: string; ar: string }[] = [
  { en: "Sun", ar: "الأحد" },
  { en: "Mon", ar: "الاثنين" },
  { en: "Tue", ar: "الثلاثاء" },
  { en: "Wed", ar: "الأربعاء" },
  { en: "Thu", ar: "الخميس" },
  { en: "Fri", ar: "الجمعة" },
  { en: "Sat", ar: "السبت" },
];

/** "Sun, Tue" / "الأحد والثلاثاء" from 0 = Sunday … 6 = Saturday. */
export function daysText(days: number[]): string {
  const lang = appLanguage();
  const names = days.filter((d) => d >= 0 && d < 7).map((d) => DAY[d][lang]);
  if (lang === "en") return names.join(", ");
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join("، ")} و${names[names.length - 1]}`;
}

const locale = () => (appLanguage() === "ar" ? "ar-EG" : "en-GB");

/** A date sent without a zone ("2026-12-13T00:00:00") is a calendar date. */
function calendarDate(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** "Sunday 13 December" / "الأحد ١٣ ديسمبر". */
export function formatDay(value?: string | null): string {
  if (!value) return "";
  const d = calendarDate(value);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
  } catch {
    return d.toDateString();
  }
}

/** "December 2026" from "2026-12". */
export function formatMonth(month?: string | null): string {
  if (!month) return "";
  const d = calendarDate(`${month}-01`);
  if (Number.isNaN(d.getTime())) return month;
  try {
    return d.toLocaleDateString(locale(), { month: "long", year: "numeric" });
  } catch {
    return month;
  }
}
