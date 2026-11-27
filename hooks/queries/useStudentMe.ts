import { useQuery } from "@tanstack/react-query";

import { studentSelfApi } from "@/services/api";
import type { StudentMeDto } from "@/types/api";

import { queryKeys } from "./queryKeys";

/** The signed-in student, shown in the app's English: falls back to Arabic. */
export interface StudentMe {
  name: string;
  code: string | null;
  className: string | null;
  academicYear: string | null;
}

export function selectStudentMe(dto: StudentMeDto): StudentMe {
  const pick = (en?: string | null, ar?: string | null) =>
    en?.trim() || ar?.trim() || null;
  return {
    name: pick(dto.nameEn, dto.nameAr) ?? "Student",
    code: dto.code?.trim() || null,
    className: pick(dto.classNameEn, dto.classNameAr),
    academicYear: pick(dto.academicYearEn, dto.academicYearAr),
  };
}

/** GET /api/mobile/student/me — rarely changes, cached 10 minutes. */
export function useStudentMe() {
  return useQuery<StudentMeDto, Error, StudentMe>({
    queryKey: queryKeys.student.me(),
    queryFn: () => studentSelfApi.me(),
    select: selectStudentMe,
    staleTime: 10 * 60_000,
  });
}
