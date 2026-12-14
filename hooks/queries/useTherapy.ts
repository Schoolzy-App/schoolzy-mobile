import { useQuery, useQueryClient } from "@tanstack/react-query";

import { therapyApi } from "@/services/api/therapy";
import type { TherapyDto, TherapySessionDto } from "@/types/api";

import { queryKeys } from "./queryKeys";

/**
 * GET …/therapy for one child and month (`null` = the newest month). Pass
 * `enabled: false` while the module is off, so a switched-off school never
 * gets the request (it would answer 403 FeatureDisabled).
 */
export function useTherapy(
  studentSeasonId: number | undefined,
  month: string | null = null,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery<TherapyDto, Error>({
    queryKey: queryKeys.therapy.month(studentSeasonId ?? 0, month),
    queryFn: () => therapyApi.get(studentSeasonId as number, month),
    enabled: enabled && typeof studentSeasonId === "number" && studentSeasonId > 0,
  });
}

/**
 * One session. Loading it marks its summary read on the server, so the
 * child's list (and the tile's dot) is refreshed after the first load.
 */
export function useTherapySession(studentSeasonId: number, sessionId: number) {
  const queryClient = useQueryClient();
  return useQuery<TherapySessionDto, Error>({
    queryKey: queryKeys.therapy.session(studentSeasonId, sessionId),
    queryFn: async () => {
      const session = await therapyApi.session(studentSeasonId, sessionId);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.therapy.child(studentSeasonId),
        predicate: (query) => query.queryKey[2] === "month",
      });
      return session;
    },
    enabled: studentSeasonId > 0 && sessionId > 0,
  });
}
