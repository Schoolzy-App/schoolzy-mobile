import { appLanguage, type AppLanguage } from "@/utils/language";

import type { MedicationDoseState } from "@/types/api";

/** Medication given at school copy, English and Arabic (matches the school's clinic screens). */
const en = {
  title: "Medicine at school",
  today: "Today",
  month: (given: number, days: number) => `This month: given ${given} of ${days} days`,
  noDoses: "No doses recorded yet.",
  latest: "Last days",
  by: (name: string) => `by ${name}`,
  state: {
    given: "Given",
    refused: "Refused",
    notAvailable: "Medicine not at school",
    absent: "Absent",
    givenAtHome: "Given at home",
  } as Record<MedicationDoseState, string>,
};

export type MedicationStrings = typeof en;

const ar: MedicationStrings = {
  title: "الدوا في المدرسة",
  today: "النهاردة",
  month: (given: number, days: number) => `الشهر ده: اتدّى ${given} من ${days} أيام`,
  noDoses: "لسه مفيش جرعات متسجّلة.",
  latest: "آخر الأيام",
  by: (name: string) => `— ${name}`,
  state: {
    given: "اتدّى",
    refused: "رفض ياخده",
    notAvailable: "الدوا مش موجود في المدرسة",
    absent: "غايب",
    givenAtHome: "اتدّى في البيت",
  },
};

const TABLE: Record<AppLanguage, MedicationStrings> = { en, ar };

export function medicationStrings(language: AppLanguage = appLanguage()): MedicationStrings {
  return TABLE[language];
}
