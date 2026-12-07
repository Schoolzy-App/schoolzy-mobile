import { useQuery, useQueryClient } from "@tanstack/react-query";

import { safeSpaceApi } from "@/services/api";
import { ApiError } from "@/types/api";
import type {
  CreateSafeSpaceCaseInput,
  CreateSafeSpaceCaseResponseDto,
  SafeSpaceCaseDetailDto,
  SafeSpaceCaseListItemDto,
  SafeSpaceCategoryDto,
  SendSafeSpaceMessageInput,
} from "@/types/api";

import { useIdempotentMutation } from "../useIdempotentMutation";
import { queryKeys } from "./queryKeys";

/** GET /api/mobile/safe-space/categories — near-static, cached 10 minutes. */
export function useSafeSpaceCategories() {
  return useQuery<SafeSpaceCategoryDto[], Error>({
    queryKey: queryKeys.safeSpace.categories(),
    queryFn: () => safeSpaceApi.categories(),
    staleTime: 10 * 60_000,
  });
}

/** GET /api/mobile/safe-space/cases — the student's own cases. */
export function useSafeSpaceCases() {
  return useQuery<SafeSpaceCaseListItemDto[], Error>({
    queryKey: queryKeys.safeSpace.list(),
    queryFn: () => safeSpaceApi.list(),
  });
}

/** GET /api/mobile/safe-space/cases/{id} */
export function useSafeSpaceCase(id: number) {
  return useQuery<SafeSpaceCaseDetailDto, Error>({
    queryKey: queryKeys.safeSpace.detail(id),
    queryFn: () => safeSpaceApi.detail(id),
  });
}

/**
 * POST /api/mobile/safe-space/cases — idempotent: a retry after a timeout
 * reuses the key, so the same case is never filed twice.
 */
export function useCreateSafeSpaceCase(
  onSuccess?: (result: CreateSafeSpaceCaseResponseDto) => void,
) {
  const queryClient = useQueryClient();
  return useIdempotentMutation<
    CreateSafeSpaceCaseInput,
    CreateSafeSpaceCaseResponseDto
  >({
    operation: "SafeSpace.Create",
    mutationFn: (input, key) => safeSpaceApi.create(input, key),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.safeSpace.list() });
      onSuccess?.(result);
    },
  });
}

/** POST /api/mobile/safe-space/cases/{id}/messages */
export function useSendSafeSpaceMessage(onSuccess?: () => void) {
  const queryClient = useQueryClient();
  return useIdempotentMutation<SendSafeSpaceMessageInput, boolean>({
    operation: "SafeSpace.Message",
    mutationFn: ({ caseId, text }, key) =>
      safeSpaceApi.sendMessage(caseId, text, key),
    onSuccess: (_message, { caseId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.safeSpace.detail(caseId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.safeSpace.list() });
      onSuccess?.();
    },
    onError: (error, { caseId }) => {
      // Closed while the student was typing: reload so the composer goes away.
      if (error instanceof ApiError && error.errors[0] === "WellbeingCaseClosed") {
        queryClient.invalidateQueries({
          queryKey: queryKeys.safeSpace.detail(caseId),
        });
      }
    },
  });
}
