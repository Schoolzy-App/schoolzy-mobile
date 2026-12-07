import type {
  BookParentsEveningInput,
  ParentsEveningBookingDto,
  ParentsEveningChildTeachersDto,
  ParentsEveningDto,
} from "@/types/api";

import { request } from "./client";
import { ROUTES } from "./config";

/**
 * Parents' Evening booking — `/api/v1/parent/parents-evenings`.
 *
 * The server answers in Arabic when `Accept-Language` starts with "ar" and in
 * English otherwise. The app UI is English-only and sends no
 * `Accept-Language` on any call, so the server's English default applies here
 * too, which keeps titles and error messages in the UI's language.
 *
 * Writes get their `Idempotency-Key` from the client interceptor.
 */
export const parentsEveningApi = {
  /** GET / — published evenings for the parent's children. */
  list(): Promise<ParentsEveningDto[]> {
    return request<ParentsEveningDto[]>({
      method: "GET",
      url: ROUTES.parentsEvening.list,
    });
  },

  /** GET /{eveningId}/students/{studentId}/teachers */
  teachers(
    eveningId: number,
    studentId: number,
  ): Promise<ParentsEveningChildTeachersDto> {
    return request<ParentsEveningChildTeachersDto>({
      method: "GET",
      url: ROUTES.parentsEvening.teachers(eveningId, studentId),
    });
  },

  /** GET /my-bookings — upcoming and the last 60 days. */
  myBookings(): Promise<ParentsEveningBookingDto[]> {
    return request<ParentsEveningBookingDto[]>({
      method: "GET",
      url: ROUTES.parentsEvening.myBookings,
    });
  },

  /** POST /bookings */
  book(input: BookParentsEveningInput): Promise<ParentsEveningBookingDto> {
    return request<ParentsEveningBookingDto>({
      method: "POST",
      url: ROUTES.parentsEvening.book,
      data: input,
    });
  },

  /** PUT /bookings/{bookingId} — another time of the same teacher. */
  change(bookingId: number, slotId: number): Promise<ParentsEveningBookingDto> {
    return request<ParentsEveningBookingDto>({
      method: "PUT",
      url: ROUTES.parentsEvening.booking(bookingId),
      data: { slotId },
    });
  },

  /** DELETE /bookings/{bookingId} → `true`. */
  cancel(bookingId: number): Promise<boolean> {
    return request<boolean>({
      method: "DELETE",
      url: ROUTES.parentsEvening.booking(bookingId),
    });
  },
};
