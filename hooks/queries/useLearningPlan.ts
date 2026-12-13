import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { learningPlanApi } from "@/services/api/learningPlan";
import type { LearningPlanDecisionInput, LearningPlanDto } from "@/types/api";

import { queryKeys } from "./queryKeys";

/**
 * GET …/learning-plan for one child. `data` is null when the school hasn't
 * sent a plan. Pass `enabled: false` while the module is off, so a switched-off
 * school never gets the request (it would answer 403 FeatureDisabled).
 */
export function useLearningPlan(
  studentSeasonId: number | undefined,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery<LearningPlanDto | null, Error>({
    queryKey: queryKeys.learningPlan.detail(studentSeasonId ?? 0),
    queryFn: () => learningPlanApi.get(studentSeasonId as number),
    enabled: enabled && typeof studentSeasonId === "number" && studentSeasonId > 0,
  });
}

/**
 * POST …/decision. On success, and on a 409 (the plan changed), the plan is
 * reloaded so the screen shows what the school now has.
 */
export function useLearningPlanDecision(studentSeasonId: number) {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.learningPlan.detail(studentSeasonId) });

  return useMutation<void, Error, { iepId: number; input: LearningPlanDecisionInput }>({
    mutationFn: ({ iepId, input }) => learningPlanApi.decide(studentSeasonId, iepId, input),
    onSettled: () => refresh(),
  });
}
