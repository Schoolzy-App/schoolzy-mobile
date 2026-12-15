import { useQuery } from "@tanstack/react-query";

import { medicationApi } from "@/services/api/medication";
import type { StudentMedicationDto } from "@/types/api";

import { queryKeys } from "./queryKeys";

/** GET …/medication for one child (Health Center, not behind the inclusion switch). */
export function useSchoolMedication(studentSeasonId: number | undefined) {
  return useQuery<StudentMedicationDto, Error>({
    queryKey: queryKeys.medication.child(studentSeasonId ?? 0),
    queryFn: () => medicationApi.get(studentSeasonId as number),
    enabled: typeof studentSeasonId === "number" && studentSeasonId > 0,
  });
}
