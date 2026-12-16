import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { learningPlanApi } from "@/services/api/learningPlan";
import type {
  LearningPlanDecisionInput,
  LearningPlanDto,
  ProgressReportDto,
  ProgressReportRowDto,
} from "@/types/api";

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

/** GET …/learning-plan/reports: the term progress reports the school sent. */
export function useProgressReports(
  studentSeasonId: number | undefined,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery<ProgressReportRowDto[], Error>({
    queryKey: queryKeys.learningPlan.reports(studentSeasonId ?? 0),
    queryFn: () => learningPlanApi.reports(studentSeasonId as number),
    enabled: enabled && typeof studentSeasonId === "number" && studentSeasonId > 0,
  });
}

/**
 * GET one report. Opening it marks it read on the server, so the list is
 * reloaded afterwards and the "new report" banner goes away.
 */
export function useProgressReport(studentSeasonId: number, reportId: number) {
  const queryClient = useQueryClient();
  return useQuery<ProgressReportDto, Error>({
    queryKey: queryKeys.learningPlan.report(studentSeasonId, reportId),
    queryFn: async () => {
      const report = await learningPlanApi.report(studentSeasonId, reportId);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.learningPlan.reports(studentSeasonId),
        exact: true,
      });
      return report;
    },
    enabled: studentSeasonId > 0 && reportId > 0,
  });
}
