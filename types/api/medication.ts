/**
 * Medication given at school (Schoolzy-LMS #351), parent app "Wellness" screen.
 *
 * The child's medications taken at school (from the health profile) and what
 * the nurse recorded in the last 30 days. Read only. Dates are "yyyy-MM-dd",
 * times "HH:mm". Empty lists when the child takes nothing at school.
 */
export type MedicationDoseState = "given" | "refused" | "notAvailable" | "absent" | "givenAtHome";

export interface MedicationDoseDto {
  id: number;
  regularMedicationId: number;
  date: string;
  time?: string | null;
  state: MedicationDoseState;
  medicationName: string;
  dose?: string | null;
  /** The nurse's name. */
  givenBy?: string | null;
  note?: string | null;
}

export interface MedicationStripDayDto {
  date: string;
  state: MedicationDoseState;
}

export interface StudentMedicationItemDto {
  regularMedicationId: number;
  name: string;
  dose?: string | null;
  time?: string | null;
  /** Days given this month / days recorded this month (absent and at-home days left out). */
  monthGiven: number;
  monthDays: number;
  strip: MedicationStripDayDto[];
  last?: MedicationDoseDto | null;
}

export interface StudentMedicationDto {
  studentSeasonId: number;
  /** "yyyy-MM". */
  month: string;
  /** The school's today ("yyyy-MM-dd") and time ("HH:mm"). */
  today: string;
  now: string;
  medications: StudentMedicationItemDto[];
  /** Newest first. */
  doses: MedicationDoseDto[];
}
