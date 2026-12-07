import { useQuery, useQueryClient } from "@tanstack/react-query";

import { homeLocationApi } from "@/services/api";
import type { ApiError } from "@/types/api";
import type {
  HomeLocationChangeInput,
  HomeLocationOverviewDto,
  SetHomeLocationInput,
} from "@/types/api";

import { useIdempotentMutation } from "../useIdempotentMutation";
import { queryKeys } from "./queryKeys";

/**
 * Business 409s (AlreadySet, NotSetYet, RequestNotPending) carry a code in
 * `errors` and are final. Only the idempotency coordinator's code-less
 * "already processing" means the same attempt is still running.
 */
function isInFlightConflict(error: ApiError): boolean {
  return error.errors.length === 0 && /already processing/i.test(error.message ?? "");
}

/** GET /api/mobile/home-location — map defaults and every child's state. */
export function useHomeLocation({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<HomeLocationOverviewDto, Error>({
    queryKey: queryKeys.homeLocation.overview(),
    queryFn: () => homeLocationApi.overview(),
    enabled,
  });
}

/** Every write answers with the fresh overview: seed the cache with it. */
function useSeedOverview() {
  const queryClient = useQueryClient();
  return (overview: HomeLocationOverviewDto) =>
    queryClient.setQueryData(queryKeys.homeLocation.overview(), overview);
}

/** POST /api/mobile/home-location — first pin, one child or siblings. */
export function useSetHomeLocation(
  onSuccess?: (overview: HomeLocationOverviewDto) => void,
) {
  const seed = useSeedOverview();
  return useIdempotentMutation<SetHomeLocationInput, HomeLocationOverviewDto>({
    operation: "HomeLocation.Set",
    isInFlightConflict,
    mutationFn: (input, key) => homeLocationApi.set(input, key),
    onSuccess: (overview) => {
      seed(overview);
      onSuccess?.(overview);
    },
  });
}

/** POST /api/mobile/home-location/change-requests */
export function useRequestHomeLocationChange(
  onSuccess?: (overview: HomeLocationOverviewDto) => void,
) {
  const seed = useSeedOverview();
  return useIdempotentMutation<HomeLocationChangeInput, HomeLocationOverviewDto>({
    operation: "HomeLocation.RequestChange",
    isInFlightConflict,
    mutationFn: (input, key) => homeLocationApi.requestChange(input, key),
    onSuccess: (overview) => {
      seed(overview);
      onSuccess?.(overview);
    },
  });
}

/** POST /api/mobile/home-location/change-requests/{id}/cancel */
export function useCancelHomeLocationRequest(
  onSuccess?: (overview: HomeLocationOverviewDto) => void,
) {
  const seed = useSeedOverview();
  return useIdempotentMutation<number, HomeLocationOverviewDto>({
    operation: "HomeLocation.CancelRequest",
    isInFlightConflict,
    mutationFn: (id, key) => homeLocationApi.cancelRequest(id, key),
    onSuccess: (overview) => {
      seed(overview);
      onSuccess?.(overview);
    },
  });
}
