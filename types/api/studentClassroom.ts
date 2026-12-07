/**
 * The student's classroom (read-only) — `/api/mobile/student/*`.
 * Built in Schoolzy-LMS `StudentClassroomController` (branch
 * `feature/student-classroom`), on the web portal's StudentClassroomService.
 *
 * Homework and exam dates are school-local, sent without a time zone
 * ("2026-11-30T23:59:00"): show them as they come.
 */

export type ClassworkKind = "homework" | "exam" | "material";

/** `none` is a material: nothing to hand in. */
export type ClassworkStatus = "none" | "assigned" | "missing" | "turnedIn" | "graded";

export type TodoBucket = "noDueDate" | "thisWeek" | "nextWeek" | "later" | "past";

export interface ClassworkItemDto {
  kind: ClassworkKind;
  id: number;
  title: string;
  subjectId: number;
  startDate: string | null;
  endDate: string | null;
  postedAt: string;
  /** Maximum score; null when the teacher set none. */
  points: number | null;
  status: ClassworkStatus;
  /** The student's score once graded. */
  score: number | null;
  submissionId: number | null;
  attachmentsCount: number;
  /** An exam the teacher closed. */
  isClosed: boolean;
}

export interface SubjectCardDto {
  subjectId: number;
  name: string;
  /** "#RRGGBB" */
  colorHex: string;
  /** e.g. "math", "science"; matches the web's subject icons. */
  iconKey: string;
  teacherName: string | null;
  teacherInitials: string | null;
  /** At most 2 open items: missing first, then nearest due date. */
  dueSoon: ClassworkItemDto[];
  doneCount: number;
  totalCount: number;
}

/** GET /api/mobile/student/home */
export interface StudentHomeDto {
  studentName: string;
  className: string | null;
  yearName: string | null;
  isActiveYear: boolean;
  dueThisWeek: number;
  missing: number;
  /** 0 outside the active year. */
  periodsToday: number;
  subjects: SubjectCardDto[];
}

/** GET /api/mobile/student/subjects/{subjectId} (404 outside the student's class grade) */
export interface SubjectPageDto {
  subject: SubjectCardDto;
  /** Newest first. */
  items: ClassworkItemDto[];
  /** At most 3 open items with a due date, nearest first. */
  upcoming: ClassworkItemDto[];
  averagePercent: number | null;
}

export interface PersonDto {
  name: string;
  initials: string;
}

/** GET /api/mobile/student/subjects/{subjectId}/people */
export interface SubjectPeopleDto {
  teachers: PersonDto[];
  students: PersonDto[];
}

export interface TodoRowDto {
  bucket: TodoBucket;
  item: ClassworkItemDto;
  subjectName: string;
  colorHex: string;
}

/** GET /api/mobile/student/todo?subjectId= — homework and exams only. */
export interface StudentTodoDto {
  assigned: TodoRowDto[];
  missing: TodoRowDto[];
  /** Turned in or graded. */
  done: TodoRowDto[];
}

export interface SubjectGradesDto {
  subjectId: number;
  name: string;
  colorHex: string;
  items: ClassworkItemDto[];
  averagePercent: number | null;
}

/** GET /api/mobile/student/grades */
export interface StudentGradesDto {
  subjects: SubjectGradesDto[];
}
