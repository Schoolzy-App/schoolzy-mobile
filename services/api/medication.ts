import type { StudentMedicationDto } from "@/types/api";
import { acceptLanguageHeader } from "@/utils/language";

import { request } from "./client";
import { ROUTES } from "./config";

/** Medication given at school — the child's school medications and the last 30 days of doses. */
export const medicationApi = {
  /** GET …/students/{id}/medication */
  get(studentSeasonId: number): Promise<StudentMedicationDto> {
    return request<StudentMedicationDto>({
      method: "GET",
      url: ROUTES.medication.get(studentSeasonId),
      headers: acceptLanguageHeader(),
    });
  },
};
