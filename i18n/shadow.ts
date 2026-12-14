import { ShadowAttendance, ShadowRole } from "@/types/api";
import { appLanguage, type AppLanguage } from "@/utils/language";

/**
 * Shadow teacher (People of Determination) copy, English and Arabic. The
 * wording matches the parent's web page (Parent → Shadow teacher). Days and
 * dates reuse the therapy helpers.
 */
const en = {
  module: "Shadow teacher",
  title: "Shadow teacher",
  emptyTitle: "No shadow teacher",
  emptyBody: "Your child has no shadow teacher.",
  refreshFailed: "Couldn't refresh. Showing what was last loaded.",
  today: "Today",
  notToday: "Not one of their days.",
  arrived: (at: string) => `Arrived ${at}`,
  left: (at: string) => `left ${at}`,
  attendance: "Attendance",
  presentOf: (present: number, scheduled: number) => `Present ${present} of ${scheduled} days`,
  noDays: "No days this month.",
  newer: "Newer",
  older: "Older",
  pdf: "Month PDF",
  source: "The times come from the school's Reception sign-in.",
};

export type ShadowStrings = typeof en;

const ar: ShadowStrings = {
  module: "معلّم الظل",
  title: "معلّم الظل",
  emptyTitle: "مفيش معلّم ظل",
  emptyBody: "ابنك/بنتك مالوش معلّم ظل.",
  refreshFailed: "تعذّر التحديث. يظهر آخر ما تم تحميله.",
  today: "النهارده",
  notToday: "النهارده مش من أيامه.",
  arrived: (at: string) => `وصل ${at}`,
  left: (at: string) => `مشي ${at}`,
  attendance: "الحضور",
  presentOf: (present: number, scheduled: number) => `حضر ${present} من ${scheduled} يوم`,
  noDays: "مفيش أيام في الشهر ده.",
  newer: "الأحدث",
  older: "الأقدم",
  pdf: "تقرير الشهر PDF",
  source: "المواعيد جاية من تسجيل الدخول في استقبال المدرسة.",
};

const TABLE: Record<AppLanguage, ShadowStrings> = { en, ar };

export function shadowStrings(language: AppLanguage = appLanguage()): ShadowStrings {
  return TABLE[language];
}

const STATE: Record<number, { en: string; ar: string }> = {
  [ShadowAttendance.Expected]: { en: "Expected", ar: "منتظر" },
  [ShadowAttendance.Present]: { en: "Present", ar: "حاضر" },
  [ShadowAttendance.Late]: { en: "Late", ar: "متأخر" },
  [ShadowAttendance.Absent]: { en: "Absent", ar: "غائب" },
  [ShadowAttendance.Staff]: { en: "Present (staff)", ar: "حاضر (موظف)" },
};

export function stateLabel(state?: number | null): string {
  const row = state != null ? STATE[state] : undefined;
  return row ? row[appLanguage()] : "";
}

export function roleLabel(role?: number | null): string {
  const ar = appLanguage() === "ar";
  return role === ShadowRole.SupportAssistant ? (ar ? "مساعد دعم" : "Support assistant") : ar ? "معلّم ظل" : "Shadow teacher";
}
