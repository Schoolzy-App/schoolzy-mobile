/**
 * The student app's own DTOs — `/api/mobile/student/*` (`Student` policy).
 * Built in Schoolzy-LMS (`StudentMeController`, branch
 * `feature/wellbeing-safe-space`).
 */

/** GET /api/mobile/student/me — who the signed-in student is. */
export interface StudentMeDto {
  studentId: number;
  /** Null when the student has no season with a class yet. */
  studentSeasonId: number | null;
  code: string | null;
  nameEn: string;
  nameAr: string;
  classNameEn: string | null;
  classNameAr: string | null;
  academicYearEn: string | null;
  academicYearAr: string | null;
}
