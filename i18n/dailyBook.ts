import { DailyMealAmount, DailyMood, DailyToileting } from "@/types/api";
import { appLanguage, type AppLanguage } from "@/utils/language";

/**
 * Daily book (People of Determination) copy, English and Arabic. The wording
 * matches the parent's web page (Parent → Daily book), so a parent who uses
 * both reads the same words. The language follows `appLanguage()`.
 */
const en = {
  module: "Daily book",
  title: "Daily book",
  subtitle: "What the school writes about your child's day. You can reply.",
  emptyTitle: "No notes yet",
  emptyBody: "When the school writes about your child's day, it shows up here.",
  offNote: "The school has stopped the daily book for this child. Earlier notes are kept.",
  noNotesMonth: "No notes this month.",
  refreshFailed: "Couldn't refresh. Showing what was last loaded.",
  newer: "Newer",
  older: "Older",
  unread: "New",
  replyCount: (n: number) => (n === 1 ? "1 reply" : `${n} replies`),
  unreadCount: (n: number) => (n === 1 ? "1 new note" : `${n} new notes`),
  // ── Note ──────────────────────────────────────────────────────────────
  mood: "Mood today",
  day: "How the day went",
  breakfast: "Breakfast",
  lunch: "Lunch",
  toilet: "Toilet",
  practice: "Practise at home",
  sentBy: (teacher: string, when: string) => (teacher ? `${teacher} — ${when}` : when),
  yes: "Yes",
  no: "No",
  replies: "Replies",
  noReplies: "No replies yet. Write one below if you'd like to answer the school.",
  you: "You",
  school: "School",
  newReply: "New reply",
  replyPlaceholder: "Write a reply…",
  send: "Send reply",
  sendFailed: "Couldn't send your reply. Please try again.",
};

export type DailyBookStrings = typeof en;

const ar: DailyBookStrings = {
  module: "الكراسة اليومية",
  title: "الكراسة اليومية",
  subtitle: "ما تكتبه المدرسة عن يوم طفلك، ويمكنك الرد عليه.",
  emptyTitle: "لا توجد كراسات بعد",
  emptyBody: "لما المدرسة تكتب عن يوم طفلك، هتظهر هنا.",
  offNote: "المدرسة أوقفت الكراسة اليومية لهذا الطفل. الكراسات السابقة محفوظة.",
  noNotesMonth: "لا توجد كراسات في هذا الشهر.",
  refreshFailed: "تعذّر التحديث. يظهر آخر ما تم تحميله.",
  newer: "الأحدث",
  older: "الأقدم",
  unread: "جديد",
  replyCount: (n: number) => (n === 1 ? "رد واحد" : `${n} رد`),
  unreadCount: (n: number) => (n === 1 ? "كراسة جديدة" : `${n} كراسات جديدة`),
  mood: "المزاج اليوم",
  day: "كيف كان اليوم",
  breakfast: "الفطار",
  lunch: "الغداء",
  toilet: "الحمّام",
  practice: "التمرين في البيت",
  sentBy: (teacher: string, when: string) => (teacher ? `${teacher} — ${when}` : when),
  yes: "نعم",
  no: "لا",
  replies: "الردود",
  noReplies: "لا توجد ردود بعد. اكتب ردًا بالأسفل لو حابب ترد على المدرسة.",
  you: "أنت",
  school: "المدرسة",
  newReply: "رد جديد",
  replyPlaceholder: "اكتب ردًا…",
  send: "إرسال الرد",
  sendFailed: "تعذّر إرسال الرد. حاول مرة أخرى.",
};

const TABLE: Record<AppLanguage, DailyBookStrings> = { en, ar };

export function dailyBookStrings(language: AppLanguage = appLanguage()): DailyBookStrings {
  return TABLE[language];
}

type Labels = Record<number, { en: string; ar: string }>;

const MOOD: Labels = {
  [DailyMood.Great]: { en: "Great", ar: "ممتاز" },
  [DailyMood.Good]: { en: "Good", ar: "جيد" },
  [DailyMood.Okay]: { en: "Okay", ar: "عادي" },
  [DailyMood.Hard]: { en: "Hard", ar: "صعب" },
  [DailyMood.Upset]: { en: "Upset", ar: "منزعج" },
};

/** The same faces the teacher picks from on the web. */
const MOOD_FACE: Record<number, string> = {
  [DailyMood.Great]: "😄",
  [DailyMood.Good]: "🙂",
  [DailyMood.Okay]: "😐",
  [DailyMood.Hard]: "😟",
  [DailyMood.Upset]: "😢",
};

const MEAL: Labels = {
  [DailyMealAmount.All]: { en: "All", ar: "كله" },
  [DailyMealAmount.Some]: { en: "Most", ar: "معظمه" },
  [DailyMealAmount.Little]: { en: "A little", ar: "قليل" },
  [DailyMealAmount.None]: { en: "None", ar: "لم يأكل" },
};

const TOILET: Labels = {
  [DailyToileting.Independent]: { en: "On their own", ar: "بمفرده" },
  [DailyToileting.WithHelp]: { en: "With help", ar: "بمساعدة" },
  [DailyToileting.Accident]: { en: "Accident", ar: "حدث موقف" },
};

function label(table: Labels, value: number | null | undefined): string {
  const row = value != null ? table[value] : undefined;
  return row ? row[appLanguage()] : "";
}

export const moodLabel = (mood?: number | null) => label(MOOD, mood);
export const moodFace = (mood?: number | null) => (mood != null ? MOOD_FACE[mood] ?? "" : "");
export const mealLabel = (amount?: number | null) => label(MEAL, amount);
export const toiletLabel = (value?: number | null) => label(TOILET, value);

const locale = () => (appLanguage() === "ar" ? "ar-EG" : "en-GB");

/** A school day sent without a zone ("2026-12-14T00:00:00") is a calendar date. */
function calendarDate(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** "Monday 14 December" / "الاثنين ١٤ ديسمبر". */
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

/** "14 Dec, 12:50" in the phone's time zone, from a UTC timestamp. */
export function formatSentAt(valueUtc?: string | null): string {
  if (!valueUtc) return "";
  const hasZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(valueUtc);
  const d = new Date(hasZone ? valueUtc : `${valueUtc}Z`);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleString(locale(), {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return d.toString();
  }
}
