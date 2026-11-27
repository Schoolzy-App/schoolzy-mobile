import type {
  HomeLocationChangeInput,
  HomeLocationOverviewDto,
  SetHomeLocationInput,
} from "@/types/api";

import { request } from "./client";
import { ROUTES } from "./config";
import { homeLocationMock } from "./homeLocationMock";

/**
 * Local switch to run the Home location screens against an in-memory mock
 * (`EXPO_PUBLIC_HOME_LOCATION_MOCK=1`) until the backend is deployed. Off by
 * default, so builds always talk to the real API.
 */
const USE_MOCK = /^(1|true|yes|on)$/i.test(
  process.env.EXPO_PUBLIC_HOME_LOCATION_MOCK ?? "",
);

/** Every endpoint returns the full overview in `data`. */
export const homeLocationApi = {
  /** GET /api/mobile/home-location */
  overview(): Promise<HomeLocationOverviewDto> {
    if (USE_MOCK) return homeLocationMock.overview();
    return request<HomeLocationOverviewDto>({
      method: "GET",
      url: ROUTES.homeLocation.overview,
    });
  },

  /** POST /api/mobile/home-location — first pin; 409 when any child has one. */
  set(
    input: SetHomeLocationInput,
    idempotencyKey: string,
  ): Promise<HomeLocationOverviewDto> {
    if (USE_MOCK) return homeLocationMock.set(input);
    return request<HomeLocationOverviewDto>({
      method: "POST",
      url: ROUTES.homeLocation.set,
      data: input,
      headers: { "Idempotency-Key": idempotencyKey },
    });
  },

  /** POST /api/mobile/home-location/change-requests — pin stays until approved. */
  requestChange(
    input: HomeLocationChangeInput,
    idempotencyKey: string,
  ): Promise<HomeLocationOverviewDto> {
    if (USE_MOCK) return homeLocationMock.requestChange(input);
    return request<HomeLocationOverviewDto>({
      method: "POST",
      url: ROUTES.homeLocation.changeRequests,
      data: input,
      headers: { "Idempotency-Key": idempotencyKey },
    });
  },

  /** POST /api/mobile/home-location/change-requests/{id}/cancel */
  cancelRequest(
    id: number,
    idempotencyKey: string,
  ): Promise<HomeLocationOverviewDto> {
    if (USE_MOCK) return homeLocationMock.cancel(id);
    return request<HomeLocationOverviewDto>({
      method: "POST",
      url: ROUTES.homeLocation.cancelRequest(id),
      headers: { "Idempotency-Key": idempotencyKey },
    });
  },
};
