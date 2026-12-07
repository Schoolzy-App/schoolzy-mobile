import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { FeatureFlags } from "@/constants/featureFlags";
import { counsellorAppointmentsApi } from "@/services/api";
import type {
  BookCounsellorAppointmentInput,
  CounsellorAppointmentDto,
  CounsellorBookedAppointmentDto,
  CounsellorBookedIdDto,
  CounsellorDto,
  CounsellorSlotsDto,
} from "@/types/api";

import { queryKeys } from "./queryKeys";
import { ensureFeatures, getKnownFeatures, useServerFeature } from "./useFeatures";

// ─── Switch ──────────────────────────────────────────────────────────────────

/**
 * Counsellor appointments are on in this build and the school has its
 * `wellbeing` switch on. False while the switches aren't known yet, so the
 * entry points never flash in.
 */
export function useCounsellorAppointmentsEnabled(): boolean {
  const serverOn = useServerFeature("wellbeing");
  return FeatureFlags.counsellorAppointments && serverOn;
}

/**
 * Non-hook twin of `useCounsellorAppointmentsEnabled` (notification taps). A
 * cold-start tap can arrive before the switches are read, so they're fetched
 * then; unknown counts as off.
 */
export async function isCounsellorAppointmentsEnabled(): Promise<boolean> {
  if (!FeatureFlags.counsellorAppointments) return false;
  const features = getKnownFeatures() ?? (await ensureFeatures());
  return features?.wellbeing === true;
}

// ─── Queries ─────────────────────────────────────────────────────────────────

const validId = (id?: number): id is number => typeof id === "number" && id > 0;

/** GET "" — this parent's requests for the child. `studentId` is the Student id. */
export function useCounsellorAppointments(studentId?: number) {
  return useQuery<CounsellorAppointmentDto[], Error>({
    queryKey: queryKeys.counsellorAppointments.list(studentId ?? 0),
    queryFn: () => counsellorAppointmentsApi.list(studentId as number),
    enabled: validId(studentId),
  });
}

/** GET counsellors */
export function useCounsellors(studentId?: number) {
  return useQuery<CounsellorDto[], Error>({
    queryKey: queryKeys.counsellorAppointments.counsellors(studentId ?? 0),
    queryFn: () => counsellorAppointmentsApi.counsellors(studentId as number),
    enabled: validId(studentId),
  });
}

/** GET counsellors/{counsellorId}/slots — always fresh: slots go quickly. */
export function useCounsellorSlots(studentId?: number, counsellorId?: number) {
  return useQuery<CounsellorSlotsDto, Error>({
    queryKey: queryKeys.counsellorAppointments.slots(studentId ?? 0, counsellorId ?? 0),
    queryFn: () =>
      counsellorAppointmentsApi.slots(studentId as number, counsellorId as number),
    enabled: validId(studentId) && validId(counsellorId),
    staleTime: 0,
  });
}

/** GET {id} */
export function useCounsellorAppointment(studentId: number, id: number) {
  return useQuery<CounsellorBookedAppointmentDto, Error>({
    queryKey: queryKeys.counsellorAppointments.detail(studentId, id),
    queryFn: () => counsellorAppointmentsApi.detail(studentId, id),
    enabled: validId(studentId) && validId(id),
  });
}

// ─── Mutations ───────────────────────────────────────────────────────────────

/**
 * Every counsellor query: a booking or a cancel changes the list, the
 * detail and the free slots. Also run after a failed write, since "slot
 * taken" means the slots on screen are stale.
 */
function useInvalidateCounsellorAppointments() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.counsellorAppointments.all });
}

export interface BookCounsellorAppointmentVariables extends BookCounsellorAppointmentInput {
  studentId: number;
}

/** POST "". Errors keep the server's text in `error.message`. */
export function useBookCounsellorAppointment() {
  const invalidate = useInvalidateCounsellorAppointments();
  return useMutation<CounsellorBookedIdDto, Error, BookCounsellorAppointmentVariables>({
    mutationFn: ({ studentId, ...input }) =>
      counsellorAppointmentsApi.book(studentId, input),
    onSettled: () => invalidate(),
  });
}

/** POST {id}/cancel */
export function useCancelCounsellorAppointment() {
  const invalidate = useInvalidateCounsellorAppointments();
  return useMutation<boolean, Error, { studentId: number; id: number }>({
    mutationFn: ({ studentId, id }) => counsellorAppointmentsApi.cancel(studentId, id),
    onSettled: () => invalidate(),
  });
}
