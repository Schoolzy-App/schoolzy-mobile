import { useQuery } from "@tanstack/react-query";

import { shadowApi } from "@/services/api/shadow";
import type { ParentShadowPageDto } from "@/types/api";

import { queryKeys } from "./queryKeys";

/**
 * GET …/shadow for one child and month (`null` = the newest month). Pass
 * `enabled: false` while the module is off, so a switched-off school never
 * gets the request (it would answer 403 FeatureDisabled).
 */
export function useShadow(
  studentSeasonId: number | undefined,
  month: string | null = null,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery<ParentShadowPageDto, Error>({
    queryKey: queryKeys.shadow.month(studentSeasonId ?? 0, month),
    queryFn: () => shadowApi.get(studentSeasonId as number, month),
    enabled: enabled && typeof studentSeasonId === "number" && studentSeasonId > 0,
  });
}
