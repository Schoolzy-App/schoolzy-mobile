import type {
  BusLocationPoint,
  BusStopStatus,
  BusTripStopsDto,
  BusPositionDto,
  BusTripDirection,
  BusTripDto,
  BusTripOverviewDto,
  ParentBusTrackingDto,
} from "@/types/api";

import { request } from "./client";
import { ROUTES } from "./config";
import { busTrackingMock } from "./busTrackingMock";

/**
 * Local switch to run bus tracking (both the bus phone and the parent screen)
 * against an in-memory mock (`EXPO_PUBLIC_BUS_TRACKING_MOCK=1`) until the
 * backend is deployed. Off by default, so builds always talk to the real API.
 */
export const BUS_TRACKING_MOCK = /^(1|true|yes|on)$/i.test(
  process.env.EXPO_PUBLIC_BUS_TRACKING_MOCK ?? "",
);

/** The bus phone: a login of type "Bus". */
export const busTripApi = {
  /** GET /api/mobile/bus-trip/current */
  current(): Promise<BusTripOverviewDto> {
    if (BUS_TRACKING_MOCK) return busTrackingMock.current();
    return request<BusTripOverviewDto>({ method: "GET", url: ROUTES.busTrip.current });
  },

  /** POST /api/mobile/bus-trip/start — repeating the same direction returns the running trip. */
  start(direction: BusTripDirection): Promise<BusTripDto> {
    if (BUS_TRACKING_MOCK) return busTrackingMock.start(direction);
    return request<BusTripDto>({
      method: "POST",
      url: ROUTES.busTrip.start,
      data: { direction },
    });
  },

  /** POST /api/mobile/bus-trip/{tripId}/locations — max 100 points, none older than 1 h. */
  locations(tripId: number, points: BusLocationPoint[]): Promise<BusPositionDto> {
    if (BUS_TRACKING_MOCK) return busTrackingMock.locations(tripId, points);
    return request<BusPositionDto>({
      method: "POST",
      url: ROUTES.busTrip.locations(tripId),
      data: { points },
    });
  },

  /** GET /api/mobile/bus-trip/{tripId}/stops — today's riders in order. */
  stops(tripId: number): Promise<BusTripStopsDto> {
    if (BUS_TRACKING_MOCK) return busTrackingMock.stops(tripId);
    return request<BusTripStopsDto>({ method: "GET", url: ROUTES.busTrip.stops(tripId) });
  },

  /** POST …/stops/{studentId} — Done (picked up / dropped off), Absent, or 0 to undo. */
  markStop(tripId: number, studentId: number, status: BusStopStatus): Promise<BusTripStopsDto> {
    if (BUS_TRACKING_MOCK) return busTrackingMock.markStop(tripId, studentId, status);
    return request<BusTripStopsDto>({
      method: "POST",
      url: ROUTES.busTrip.stop(tripId, studentId),
      data: { status },
    });
  },

  /** PUT …/stops/order — today's order only; the school's order stays. */
  reorderStops(tripId: number, studentIds: number[]): Promise<BusTripStopsDto> {
    if (BUS_TRACKING_MOCK) return busTrackingMock.reorderStops(tripId, studentIds);
    return request<BusTripStopsDto>({
      method: "PUT",
      url: ROUTES.busTrip.stopsOrder(tripId),
      data: { studentIds },
    });
  },

  /** POST /api/mobile/bus-trip/{tripId}/end — repeating it is harmless. */
  end(tripId: number): Promise<BusTripDto> {
    if (BUS_TRACKING_MOCK) return busTrackingMock.end(tripId);
    return request<BusTripDto>({ method: "POST", url: ROUTES.busTrip.end(tripId) });
  },
};

/** Parents. */
export const busTrackingApi = {
  /** GET /api/mobile/bus-tracking */
  overview(): Promise<ParentBusTrackingDto> {
    if (BUS_TRACKING_MOCK) return busTrackingMock.parent();
    return request<ParentBusTrackingDto>({ method: "GET", url: ROUTES.busTracking.parent });
  },
};
