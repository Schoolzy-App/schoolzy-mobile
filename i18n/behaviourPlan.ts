import { appLanguage, type AppLanguage } from "@/utils/language";

/**
 * Behaviour support plan (People of Determination) copy, English and Arabic.
 * The wording matches the parent's web page (Parent → Behaviour plan).
 */
const en = {
  module: "Behaviour plan",
  title: "Behaviour plan",
  emptyTitle: "No behaviour plan",
  emptyBody: "The school has not shared a behaviour plan for this child.",
  refreshFailed: "Couldn't refresh. Showing what was last loaded.",
  intro: "How the school supports your child's behaviour, and how you can help at home.",
  updated: (at: string) => `Updated ${at}`,
  nextReview: (at: string) => `Next review: ${at}`,
  needsRead: "Please read",
  workingOn: "We are working on",
  triggers: "What upsets them",
  helps: "What helps",
  rewards: "Likes (rewards)",
  home: "You can help at home",
  thisWeek: "This week",
  merits: "positive",
  demerits: "negative",
  read: "I've read the plan",
  reading: "Saving…",
  readDone: (at: string) => `You read this version on ${at}.`,
  readFailed: "Couldn't save. Please try again.",
  question: "Have a question? Send it in the daily book.",
  pdf: "PDF",
};

export type BehaviourPlanStrings = typeof en;

const ar: BehaviourPlanStrings = {
  module: "خطة السلوك",
  title: "خطة السلوك",
  emptyTitle: "مفيش خطة سلوك",
  emptyBody: "المدرسة مبعتتش خطة سلوك للطفل ده.",
  refreshFailed: "تعذّر التحديث. يظهر آخر ما تم تحميله.",
  intro: "المدرسة بتدعم سلوك طفلك إزاي، وإنت ممكن تساعد في البيت إزاي.",
  updated: (at: string) => `اتحدّثت ${at}`,
  nextReview: (at: string) => `المراجعة الجاية: ${at}`,
  needsRead: "محتاجة اطّلاعك",
  workingOn: "بنشتغل على",
  triggers: "إيه اللي بيضايقه",
  helps: "إيه اللي بيساعده",
  rewards: "بيحب إيه (مكافآت)",
  home: "ممكن تساعدوا في البيت",
  thisWeek: "الأسبوع ده",
  merits: "إيجابي",
  demerits: "سلبي",
  read: "اطّلعت على الخطة",
  reading: "جاري الحفظ…",
  readDone: (at: string) => `اطّلعت على النسخة دي يوم ${at}.`,
  readFailed: "تعذّر الحفظ. حاول تاني.",
  question: "عندك سؤال؟ ابعته في كراسة اليوم.",
  pdf: "PDF",
};

const TABLE: Record<AppLanguage, BehaviourPlanStrings> = { en, ar };

export function behaviourPlanStrings(language: AppLanguage = appLanguage()): BehaviourPlanStrings {
  return TABLE[language];
}
