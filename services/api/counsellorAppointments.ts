import type {
  BookCounsellorAppointmentInput,
  CounsellorAppointmentDto,
  CounsellorBookedAppointmentDto,
  CounsellorBookedIdDto,
  CounsellorDto,
  CounsellorSlotsDto,
} from "@/types/api";

import { request } from "./client";
import { ROUTES } from "./config";

/**
 * Counsellor appointments for one child —
 * `/api/mobile/students/{studentId}/counsellor-appointments`.
 *
 * `studentId` is the Student id (`DashboardChild.studentId`), not the
 * student-season id the other student endpoints take.
 */
export const counsellorAppointmentsApi = {
  /** GET "" — this parent's requests for the child, newest first. */
  list(studentId: number): Promise<CounsellorAppointmentDto[]> {
    return request<CounsellorAppointmentDto[]>({
      method: "GET",
      url: ROUTES.counsellorAppointments.list(studentId),
    });
  },

  /** GET counsellors — counsellors who publish bookable hours. */
  counsellors(studentId: number): Promise<CounsellorDto[]> {
    return request<CounsellorDto[]>({
      method: "GET",
      url: ROUTES.counsellorAppointments.counsellors(studentId),
    });
  },

  /** GET counsellors/{counsellorId}/slots — free times for the next 28 days. */
  slots(studentId: number, counsellorId: number): Promise<CounsellorSlotsDto> {
    return request<CounsellorSlotsDto>({
      method: "GET",
      url: ROUTES.counsellorAppointments.slots(studentId, counsellorId),
    });
  },

  /** POST "" — confirmed straight away; 400 `WellbeingSlotTaken` if just taken. */
  book(
    studentId: number,
    input: BookCounsellorAppointmentInput,
  ): Promise<CounsellorBookedIdDto> {
    return request<CounsellorBookedIdDto>({
      method: "POST",
      url: ROUTES.counsellorAppointments.list(studentId),
      data: input,
    });
  },

  /** GET {id} */
  detail(studentId: number, id: number): Promise<CounsellorBookedAppointmentDto> {
    return request<CounsellorBookedAppointmentDto>({
      method: "GET",
      url: ROUTES.counsellorAppointments.detail(studentId, id),
    });
  },

  /** POST {id}/cancel → `true`. */
  cancel(studentId: number, id: number): Promise<boolean> {
    return request<boolean>({
      method: "POST",
      url: ROUTES.counsellorAppointments.cancel(studentId, id),
    });
  },
};
