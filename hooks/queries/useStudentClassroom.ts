import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { studentSelfApi } from "@/services/api";
import type {
  StudentDashboardDto,
  StudentGradesDto,
  StudentHomeDto,
  StudentTodoDto,
  AttendanceStatus,
  ClassMeetingDetailDto,
  HomeworkDetailDto,
  ExamDetailDto,
  SelfTestResultDto,
  SelfTestSetupDto,
  SelfTestTakeDto,
  ExamResultDto,
  ExamSessionDto,
  HomeworkGradeDto,
  ClassMeetingListItemDto,
  MaterialDetailDto,
  MaterialListItemDto,
  StudentCalendarDto,
  StudentWeekTimetableDto,
  SubjectPageDto,
  SubjectPeopleDto,
} from "@/types/api";

import { queryKeys } from "./queryKeys";

/** GET /api/mobile/student/home — subject cards and counters. */
export function useStudentHome() {
  return useQuery<StudentHomeDto, Error>({
    queryKey: queryKeys.student.home(),
    queryFn: () => studentSelfApi.home(),
  });
}

/**
 * GET /api/mobile/student/dashboard — the whole Home page. Always re-checked
 * on focus: attendance, the next lesson and the bell badge change during the day.
 */
export function useStudentDashboard() {
  return useQuery<StudentDashboardDto, Error>({
    queryKey: queryKeys.student.dashboard(),
    queryFn: () => studentSelfApi.dashboard(),
    staleTime: 30_000,
  });
}

/**
 * GET /api/mobile/student/timetable/week — `date` is any day of the week
 * ("yyyy-MM-dd"), undefined for this week. The previous week stays on screen
 * while the next one loads.
 */
export function useStudentTimetableWeek(date?: string) {
  return useQuery<StudentWeekTimetableDto, Error>({
    queryKey: queryKeys.student.timetableWeek(date),
    queryFn: () => studentSelfApi.timetableWeek(date),
    placeholderData: keepPreviousData,
    staleTime: 10 * 60_000,
  });
}

/**
 * GET /api/mobile/student/attendance — newest first, 20 a page. `totals`
 * come from the first page and ignore `status`, so the summary stays put
 * while a status chip is picked.
 */
export function useStudentAttendance(from?: string, to?: string, status?: AttendanceStatus) {
  return useInfiniteQuery({
    queryKey: queryKeys.student.attendance(from, to, status),
    queryFn: ({ pageParam }) =>
      studentSelfApi.attendance({
        from,
        to,
        status: status ? [status] : undefined,
        page: pageParam,
        pageSize: 20,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

/** GET /api/mobile/student/calendar — one month at a time ("yyyy-MM-dd"). */
export function useStudentCalendar(from: string, to: string) {
  return useQuery<StudentCalendarDto, Error>({
    queryKey: queryKeys.student.calendar(from, to),
    queryFn: () => studentSelfApi.calendar(from, to),
    placeholderData: keepPreviousData,
  });
}

/** GET /api/mobile/student/class-meetings — oldest first, cancelled ones left out. */
export function useStudentClassMeetings(from?: string, to?: string) {
  return useQuery<ClassMeetingListItemDto[], Error>({
    queryKey: queryKeys.student.classMeetings(from, to),
    queryFn: () => studentSelfApi.classMeetings(from, to),
    placeholderData: keepPreviousData,
  });
}

/** GET /api/mobile/student/class-meetings/{id} */
export function useStudentClassMeeting(id: number) {
  return useQuery<ClassMeetingDetailDto, Error>({
    queryKey: queryKeys.student.classMeeting(id),
    queryFn: () => studentSelfApi.classMeeting(id),
  });
}

/** GET /api/mobile/student/self-tests — progress, plus history 10 a page. */
export function useStudentSelfTests() {
  return useInfiniteQuery({
    queryKey: queryKeys.student.selfTests(),
    queryFn: ({ pageParam }) => studentSelfApi.selfTests(pageParam, 10),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.history.hasNextPage ? last.history.pageNumber + 1 : undefined),
  });
}

/** GET /api/mobile/student/self-tests/setup */
export function useStudentSelfTestSetup() {
  return useQuery<SelfTestSetupDto, Error>({
    queryKey: queryKeys.student.selfTestSetup(),
    queryFn: () => studentSelfApi.selfTestSetup(),
  });
}

/** GET /api/mobile/student/self-tests/available-count — for the picked subject and difficulty. */
export function useStudentSelfTestAvailable(subjectId: number | null, difficulty: string) {
  return useQuery<number, Error>({
    queryKey: queryKeys.student.selfTestAvailable(subjectId ?? 0, difficulty),
    queryFn: () => studentSelfApi.selfTestAvailable(subjectId as number, difficulty),
    enabled: subjectId != null,
    placeholderData: keepPreviousData,
  });
}

/**
 * GET /api/mobile/student/self-tests/{id} — questions and the timer.
 * `receivedAt` is the phone time the answer arrived (server-clock offset).
 */
export function useStudentSelfTest(id: number) {
  return useQuery<SelfTestTakeDto & { receivedAt: number }, Error>({
    queryKey: queryKeys.student.selfTest(id),
    queryFn: async () => ({ ...(await studentSelfApi.selfTest(id)), receivedAt: Date.now() }),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}

/** GET /api/mobile/student/self-tests/{id}/result */
export function useStudentSelfTestResult(id: number) {
  return useQuery<SelfTestResultDto, Error>({
    queryKey: queryKeys.student.selfTestResult(id),
    queryFn: () => studentSelfApi.selfTestResult(id),
  });
}

/** GET /api/mobile/student/exams — 20 a page, with each exam's state. */
export function useStudentExams() {
  return useInfiniteQuery({
    queryKey: queryKeys.student.exams(),
    queryFn: ({ pageParam }) => studentSelfApi.exams(pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNextPage ? last.pageNumber + 1 : undefined),
  });
}

/** GET /api/mobile/student/exams/{id} — header and state only. Always fresh. */
export function useStudentExam(id: number) {
  return useQuery<ExamDetailDto, Error>({
    queryKey: queryKeys.student.exam(id),
    queryFn: () => studentSelfApi.exam(id),
    staleTime: 0,
  });
}

/**
 * POST /api/mobile/student/exams/{id}/start — starts or resumes. Safe to
 * repeat (the server returns the same session), so it runs as a query when
 * the exam screen opens. `receivedAt` is the phone time the answer arrived,
 * for the server-clock offset. Never retried: 409s are final.
 */
export function useStudentExamSession(id: number) {
  return useQuery<ExamSessionDto & { receivedAt: number }, Error>({
    queryKey: queryKeys.student.examSession(id),
    queryFn: async () => ({ ...(await studentSelfApi.startExam(id)), receivedAt: Date.now() }),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** GET /api/mobile/student/exams/submissions/{id}/grade */
export function useStudentExamResult(submissionId: number) {
  return useQuery<ExamResultDto, Error>({
    queryKey: queryKeys.student.examResult(submissionId),
    queryFn: () => studentSelfApi.examResult(submissionId),
  });
}

/** GET /api/mobile/student/homeworks — newest first, 20 a page. */
export function useStudentHomeworks() {
  return useInfiniteQuery({
    queryKey: queryKeys.student.homeworks(),
    queryFn: ({ pageParam }) => studentSelfApi.homeworks(pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNextPage ? last.pageNumber + 1 : undefined),
  });
}

/** GET /api/mobile/student/homeworks/{id} — instructions, files, questions, upload rules. */
export function useStudentHomework(id: number) {
  return useQuery<HomeworkDetailDto, Error>({
    queryKey: queryKeys.student.homework(id),
    queryFn: () => studentSelfApi.homework(id),
  });
}

/** GET /api/mobile/student/homeworks/submissions/{id}/grade */
export function useStudentHomeworkGrade(submissionId: number) {
  return useQuery<HomeworkGradeDto, Error>({
    queryKey: queryKeys.student.homeworkGrade(submissionId),
    queryFn: () => studentSelfApi.homeworkGrade(submissionId),
  });
}

/**
 * GET /api/mobile/student/behaviour — totals, house, certificates and the
 * history, newest first, 20 a page. Totals come from the first page.
 */
export function useStudentBehaviour(enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.student.behaviour(),
    queryFn: ({ pageParam }) => studentSelfApi.behaviour(pageParam, 20),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.page * last.pageSize < last.totalItems ? last.page + 1 : undefined,
    enabled,
  });
}

/** GET /api/mobile/student/materials — newest first, optionally one subject. */
export function useStudentMaterials(subjectId?: number) {
  return useQuery<MaterialListItemDto[], Error>({
    queryKey: queryKeys.student.materials(subjectId),
    queryFn: () => studentSelfApi.materials(subjectId),
  });
}

/** GET /api/mobile/student/materials/{id} */
export function useStudentMaterial(id: number) {
  return useQuery<MaterialDetailDto, Error>({
    queryKey: queryKeys.student.material(id),
    queryFn: () => studentSelfApi.material(id),
  });
}

/** GET /api/mobile/student/subjects/{subjectId} */
export function useStudentSubject(subjectId: number) {
  return useQuery<SubjectPageDto, Error>({
    queryKey: queryKeys.student.subject(subjectId),
    queryFn: () => studentSelfApi.subject(subjectId),
  });
}

/** GET /api/mobile/student/subjects/{subjectId}/people — fetched when the tab opens. */
export function useStudentSubjectPeople(subjectId: number, enabled = true) {
  return useQuery<SubjectPeopleDto, Error>({
    queryKey: queryKeys.student.people(subjectId),
    queryFn: () => studentSelfApi.subjectPeople(subjectId),
    staleTime: 10 * 60_000,
    enabled,
  });
}

/** GET /api/mobile/student/todo, optionally for one subject. */
export function useStudentTodo(subjectId?: number) {
  return useQuery<StudentTodoDto, Error>({
    queryKey: queryKeys.student.todo(subjectId),
    queryFn: () => studentSelfApi.todo(subjectId),
  });
}

/** GET /api/mobile/student/grades */
export function useStudentGrades() {
  return useQuery<StudentGradesDto, Error>({
    queryKey: queryKeys.student.grades(),
    queryFn: () => studentSelfApi.grades(),
  });
}
