import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { behaviourPlanApi } from "@/services/api/behaviourPlan";
import type { ParentBehaviourPlanDto } from "@/types/api";

import { queryKeys } from "./queryKeys";

/**
 * GET …/behaviour-plan for one child. Pass `enabled: false` while the module
 * is off, so a switched-off school never gets the request (403 FeatureDisabled).
 */
export function useBehaviourPlan(
  studentSeasonId: number | undefined,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery<ParentBehaviourPlanDto, Error>({
    queryKey: queryKeys.behaviourPlan.child(studentSeasonId ?? 0),
    queryFn: () => behaviourPlanApi.get(studentSeasonId as number),
    enabled: enabled && typeof studentSeasonId === "number" && studentSeasonId > 0,
  });
}

/** "I've read it": refreshes the plan (and the tile's red dot). */
export function useBehaviourPlanRead(studentSeasonId: number) {
  const queryClient = useQueryClient();
  return useMutation<boolean, Error, void>({
    mutationFn: () => behaviourPlanApi.markRead(studentSeasonId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.behaviourPlan.child(studentSeasonId) }),
  });
}
