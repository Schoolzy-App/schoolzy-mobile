import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { parentsEveningApi } from "@/services/api";
import { selectGroupedBookings, type GroupedBookings } from "@/services/mappers";
import type {
  BookParentsEveningInput,
  ChangeParentsEveningInput,
  ParentsEveningBookingDto,
  ParentsEveningChildTeachersDto,
  ParentsEveningDto,
} from "@/types/api";

import { queryKeys } from "./queryKeys";

/** GET /api/v1/parent/parents-evenings */
export function useParentsEvenings() {
  return useQuery<ParentsEveningDto[], Error>({
    queryKey: queryKeys.parentsEvening.list(),
    queryFn: () => parentsEveningApi.list(),
  });
}

/** GET /{eveningId}/students/{studentId}/teachers */
export function useParentsEveningTeachers(eveningId: number, studentId?: number) {
  return useQuery<ParentsEveningChildTeachersDto, Error>({
    queryKey: queryKeys.parentsEvening.teachers(eveningId, studentId ?? 0),
    queryFn: () => parentsEveningApi.teachers(eveningId, studentId as number),
    enabled: typeof studentId === "number" && studentId > 0,
  });
}

/** GET /my-bookings, split into upcoming and past. */
export function useParentsEveningBookings() {
  return useQuery<ParentsEveningBookingDto[], Error, GroupedBookings>({
    queryKey: queryKeys.parentsEvening.myBookings(),
    queryFn: () => parentsEveningApi.myBookings(),
    select: (list) => selectGroupedBookings(list),
  });
}

/**
 * Every Parents' Evening query: a booking changes the evening's
 * "booked x / y", every child's times (siblings can't overlap) and My bookings.
 * Also run after a failed write, since a conflict means the cache is stale.
 */
function useInvalidateParentsEvening() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.parentsEvening.all });
}

/** POST /bookings. Errors keep the server's text in `error.message`. */
export function useBookParentsEvening() {
  const invalidate = useInvalidateParentsEvening();
  return useMutation<ParentsEveningBookingDto, Error, BookParentsEveningInput>({
    mutationFn: (input) => parentsEveningApi.book(input),
    onSettled: () => invalidate(),
  });
}

/** PUT /bookings/{bookingId} — another time of the same teacher. */
export function useChangeParentsEveningBooking() {
  const invalidate = useInvalidateParentsEvening();
  return useMutation<ParentsEveningBookingDto, Error, ChangeParentsEveningInput>({
    mutationFn: ({ bookingId, slotId }) =>
      parentsEveningApi.change(bookingId, slotId),
    onSettled: () => invalidate(),
  });
}

/** DELETE /bookings/{bookingId}. Variables: the booking id. */
export function useCancelParentsEveningBooking() {
  const invalidate = useInvalidateParentsEvening();
  return useMutation<boolean, Error, number>({
    mutationFn: (bookingId) => parentsEveningApi.cancel(bookingId),
    onSettled: () => invalidate(),
  });
}
