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
  StudentAttendanceQuery,
  StudentWeekTimetableDto,
  SubjectPageDto,
  SubjectPeopleDto,
} from "@/types/api";

import { request } from "./client";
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
