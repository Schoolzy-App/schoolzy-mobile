import type {
  StudentDashboardDto,
  StudentGradesDto,
  StudentHomeDto,
  StudentMeDto,
  StudentTodoDto,
  ClassMeetingDetailDto,
  ClassMeetingListItemDto,
  MaterialDetailDto,
  MaterialListItemDto,
  StudentAttendancePageDto,
  StudentCalendarDto,
  StudentSelfBehaviourDto,
  HomeworkDetailDto,
  ExamDetailDto,
  CreateSelfTestDto,
  SelfTestIndexDto,
  SelfTestResultDto,
  SelfTestSetupDto,
  SelfTestTakeDto,
  ExamListItemDto,
  ExamResultDto,
  ExamSessionDto,
  HomeworkGradeDto,
  HomeworkListItemDto,
  Paged,
  SubmitResultDto,
  StudentAttendanceQuery,
  StudentWeekTimetableDto,
  SubjectPageDto,
  SubjectPeopleDto,
} from "@/types/api";

import type { AnswerItemPayload } from "@/types/questions";

import { request } from "./client";
import { appendFile, type UploadFile } from "./multipart";
import { ROUTES } from "./config";

/**
 * The student app's own endpoints. Student tokens only; the server resolves
 * the student and their class from the token, so no id is ever sent from here.
 */
export const studentSelfApi = {
  me(): Promise<StudentMeDto> {
    return request<StudentMeDto>({ method: "GET", url: ROUTES.student.me });
  },

  home(): Promise<StudentHomeDto> {
    return request<StudentHomeDto>({ method: "GET", url: ROUTES.student.home });
  },

  dashboard(): Promise<StudentDashboardDto> {
    return request<StudentDashboardDto>({ method: "GET", url: ROUTES.student.dashboard });
  },

  /** `date` is any day of the wanted week, "yyyy-MM-dd"; omitted = this week. */
  timetableWeek(date?: string): Promise<StudentWeekTimetableDto> {
    return request<StudentWeekTimetableDto>({
      method: "GET",
      url: ROUTES.student.timetableWeek,
      params: date ? { date } : undefined,
    });
  },

  attendance(q: StudentAttendanceQuery): Promise<StudentAttendancePageDto> {
    return request<StudentAttendancePageDto>({
      method: "GET",
      url: ROUTES.student.attendance,
      params: {
        from: q.from,
        to: q.to,
        // Comma-separated: axios would otherwise send status[]=… brackets.
        status: q.status?.length ? q.status.join(",") : undefined,
        page: q.page,
        pageSize: q.pageSize,
      },
    });
  },

  /** Both "yyyy-MM-dd", inclusive, at most 120 days apart. */
  calendar(from: string, to: string): Promise<StudentCalendarDto> {
    return request<StudentCalendarDto>({ method: "GET", url: ROUTES.student.calendar, params: { from, to } });
  },

  classMeetings(from?: string, to?: string): Promise<ClassMeetingListItemDto[]> {
    return request<ClassMeetingListItemDto[]>({
      method: "GET",
      url: ROUTES.student.classMeetings,
      params: { from, to },
    });
  },

  classMeeting(id: number): Promise<ClassMeetingDetailDto> {
    return request<ClassMeetingDetailDto>({ method: "GET", url: ROUTES.student.classMeeting(id) });
  },

  materials(subjectId?: number): Promise<MaterialListItemDto[]> {
    return request<MaterialListItemDto[]>({
      method: "GET",
      url: ROUTES.student.materials,
      params: subjectId ? { subjectId } : undefined,
    });
  },

  material(id: number): Promise<MaterialDetailDto> {
    return request<MaterialDetailDto>({ method: "GET", url: ROUTES.student.material(id) });
  },

  homeworks(pageNumber: number, pageSize = 20): Promise<Paged<HomeworkListItemDto>> {
    return request<Paged<HomeworkListItemDto>>({
      method: "GET",
      url: ROUTES.student.homeworks,
      params: { pageNumber, pageSize },
    });
  },

  homework(id: number): Promise<HomeworkDetailDto> {
    return request<HomeworkDetailDto>({ method: "GET", url: ROUTES.student.homework(id) });
  },

  /**
   * Turns the homework in, once. With files it's multipart (`answers` as JSON
   * text); without, plain JSON. A repeat returns `alreadySubmitted: true`,
   * and the same Idempotency-Key replays the first answer.
   */
  submitHomework(
    id: number,
    answers: AnswerItemPayload[],
    files: UploadFile[],
    idempotencyKey: string,
  ): Promise<SubmitResultDto> {
    if (!files.length) {
      return request<SubmitResultDto>({
        method: "POST",
        url: ROUTES.student.homeworkSubmit(id),
        data: { answers },
        headers: { "Idempotency-Key": idempotencyKey },
      });
    }
    const form = new FormData();
    form.append("answers", JSON.stringify(answers));
    files.forEach((f) => appendFile(form, "files", f));
    return request<SubmitResultDto>({
      method: "POST",
      url: ROUTES.student.homeworkSubmitWithFiles(id),
      data: form,
      headers: { "Content-Type": "multipart/form-data", "Idempotency-Key": idempotencyKey },
    });
  },

  homeworkGrade(submissionId: number): Promise<HomeworkGradeDto> {
    return request<HomeworkGradeDto>({ method: "GET", url: ROUTES.student.homeworkGrade(submissionId) });
  },

  exams(pageNumber: number, pageSize = 20): Promise<Paged<ExamListItemDto>> {
    return request<Paged<ExamListItemDto>>({
      method: "GET",
      url: ROUTES.student.exams,
      params: { pageNumber, pageSize },
    });
  },

  exam(id: number): Promise<ExamDetailDto> {
    return request<ExamDetailDto>({ method: "GET", url: ROUTES.student.exam(id) });
  },

  /** Starts the exam, or resumes it with the same deadline and order. */
  startExam(id: number): Promise<ExamSessionDto> {
    return request<ExamSessionDto>({ method: "POST", url: ROUTES.student.examStart(id) });
  },

  submitExam(id: number, answers: AnswerItemPayload[], idempotencyKey: string): Promise<SubmitResultDto> {
    return request<SubmitResultDto>({
      method: "POST",
      url: ROUTES.student.examSubmit(id),
      data: { answers },
      headers: { "Idempotency-Key": idempotencyKey },
    });
  },

  examResult(submissionId: number): Promise<ExamResultDto> {
    return request<ExamResultDto>({ method: "GET", url: ROUTES.student.examResult(submissionId) });
  },

  selfTests(pageNumber: number, pageSize = 10): Promise<SelfTestIndexDto> {
    return request<SelfTestIndexDto>({
      method: "GET",
      url: ROUTES.student.selfTests,
      params: { pageNumber, pageSize },
    });
  },

  selfTestSetup(): Promise<SelfTestSetupDto> {
    return request<SelfTestSetupDto>({ method: "GET", url: ROUTES.student.selfTestSetup });
  },

  selfTestAvailable(subjectId: number, difficulty: string): Promise<number> {
    return request<number>({
      method: "GET",
      url: ROUTES.student.selfTestAvailable,
      params: { subjectId, difficulty: difficulty === "any" ? undefined : difficulty },
    });
  },

  /** Creates the test and starts its timer. */
  createSelfTest(body: CreateSelfTestDto): Promise<{ id: number }> {
    return request<{ id: number }>({ method: "POST", url: ROUTES.student.selfTests, data: body });
  },

  selfTest(id: number): Promise<SelfTestTakeDto> {
    return request<SelfTestTakeDto>({ method: "GET", url: ROUTES.student.selfTest(id) });
  },

  submitSelfTest(id: number, answers: AnswerItemPayload[]): Promise<SubmitResultDto> {
    return request<SubmitResultDto>({ method: "POST", url: ROUTES.student.selfTestSubmit(id), data: { answers } });
  },

  selfTestResult(id: number): Promise<SelfTestResultDto> {
    return request<SelfTestResultDto>({ method: "GET", url: ROUTES.student.selfTestResult(id) });
  },

  behaviour(page: number, pageSize = 20): Promise<StudentSelfBehaviourDto> {
    return request<StudentSelfBehaviourDto>({
      method: "GET",
      url: ROUTES.student.behaviour,
      params: { page, pageSize },
    });
  },

  subject(subjectId: number): Promise<SubjectPageDto> {
    return request<SubjectPageDto>({
      method: "GET",
      url: ROUTES.student.subject(subjectId),
    });
  },

  subjectPeople(subjectId: number): Promise<SubjectPeopleDto> {
    return request<SubjectPeopleDto>({
      method: "GET",
      url: ROUTES.student.subjectPeople(subjectId),
    });
  },

  todo(subjectId?: number): Promise<StudentTodoDto> {
    return request<StudentTodoDto>({
      method: "GET",
      url: ROUTES.student.todo,
      params: subjectId ? { subjectId } : undefined,
    });
  },

  grades(): Promise<StudentGradesDto> {
    return request<StudentGradesDto>({ method: "GET", url: ROUTES.student.grades });
  },
};
