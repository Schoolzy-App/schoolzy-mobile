import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
  type IRetryPolicy,
} from "@microsoft/signalr";

import { refreshFeatures } from "@/hooks/queries/useFeatures";
import { API_BASE_URL } from "@/services/api/config";
import { BUS_TRACKING_MOCK } from "@/services/api/busTracking";
import { mockBusPosition } from "@/services/api/busTrackingMock";
import { tokenStorage } from "@/services/api/tokenStorage";
import type { BusPositionDto, BusStopChangedDto, BusTripDto } from "@/types/api";
import { createLogger } from "@/utils/logger";

const log = createLogger("bus:live");

/**
 * off: the school switched bus tracking off (the hub said FeatureDisabled or
 * negotiate answered 403). Nothing is retried; the switches are re-read.
 */
export type LiveState = "connecting" | "live" | "down" | "off";

export interface LiveHandlers {
  onPosition: (position: BusPositionDto) => void;
  onTripChanged: (trip: BusTripDto) => void;
  /** A child on the bus was picked up, dropped off or marked absent. */
  onStopChanged: (stop: BusStopChangedDto) => void;
  onState: (state: LiveState) => void;
}

/** Retry the whole connection this long after the automatic reconnects give up. */
const RESTART_MS = 30_000;

/** Automatic reconnect delays; the last one is followed by a full restart. */
const RECONNECT_DELAYS = [0, 2000, 5000, 10_000, 20_000];

/**
 * True when the hub refused because the school has bus tracking off:
 *
 * - The server lets the connection start, then throws
 *   `HubException("FeatureDisabled: …")` from OnConnectedAsync and
 *   `WatchMyBuses`. The client wraps that text ("Server returned an error on
 *   close: … HubException: FeatureDisabled: …"), so it is searched for.
 * - A plain 403 while negotiating means the same (a gateway or an older
 *   server refusing before the hub runs). The client reports it as
 *   "Failed to complete negotiation with the server: Error: Forbidden:
 *   Status code '403'", or as an HttpError with statusCode 403.
 */
export function isHubFeatureOff(error: unknown): boolean {
  if (!error) return false;
  const e = error as { message?: unknown; statusCode?: unknown; innerErrors?: unknown };
  if (e.statusCode === 403) return true;
  const message = typeof e.message === "string" ? e.message : String(error);
  if (message.includes("FeatureDisabled")) return true;
  if (/status code '403'/i.test(message)) return true;
  return Array.isArray(e.innerErrors) && e.innerErrors.some(isHubFeatureOff);
}

/**
 * Live bus positions for parents over SignalR.
 *
 * After every (re)connect the app calls `WatchMyBuses`: group membership is
 * per connection, so a reconnect has to join again. When the hub can't be
 * reached the state goes "down" and the screen polls the GET instead; the
 * connection keeps retrying in the background. Returns a disposer.
 */
export function connectBusLive(hubPath: string, handlers: LiveHandlers): () => void {
  if (BUS_TRACKING_MOCK) return connectMock(handlers);

  let disposed = false;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;
  /** Set when an automatic reconnect attempt was refused as switched off. */
  let refusedDuringReconnect: unknown = null;

  // A refused reconnect attempt never reaches onclose with its error, so the
  // retry policy is where it is seen: stop reconnecting and remember why.
  const retryPolicy: IRetryPolicy = {
    nextRetryDelayInMilliseconds: ({ previousRetryCount, retryReason }) => {
      if (isHubFeatureOff(retryReason)) {
        refusedDuringReconnect = retryReason;
        return null;
      }
      return RECONNECT_DELAYS[previousRetryCount] ?? null;
    },
  };

  const connection: HubConnection = new HubConnectionBuilder()
    .withUrl(`${API_BASE_URL}${hubPath}`, {
      // Sent as the access_token query value on the WebSocket upgrade.
      accessTokenFactory: async () => {
        if (!tokenStorage.getCached()) await tokenStorage.load();
        return tokenStorage.getCached()?.accessToken ?? "";
      },
    })
    .withAutomaticReconnect(retryPolicy)
    .configureLogging(LogLevel.Warning)
    .build();

  connection.on("BusPosition", (p: BusPositionDto) => handlers.onPosition(p));
  connection.on("BusTripChanged", (t: BusTripDto) => handlers.onTripChanged(t));
  connection.on("BusStopChanged", (x: BusStopChangedDto) => handlers.onStopChanged(x));

  const watch = async () => {
    const busIds = await connection.invoke<number[]>("WatchMyBuses");
    log.info("watching buses", { busIds });
    handlers.onState("live");
  };

  /** Bus tracking is off: stop for good, re-read the switches, show "off". */
  let off = false;
  const turnOff = (error: unknown) => {
    if (off) return;
    off = true;
    log.warn("hub refused: bus tracking is turned off by the school", {
      message: (error as Error)?.message,
    });
    if (restartTimer) clearTimeout(restartTimer);
    restartTimer = null;
    void connection.stop().catch(() => undefined);
    refreshFeatures();
    handlers.onState("off");
  };

  connection.onreconnecting(() => handlers.onState("connecting"));
  connection.onreconnected(() => {
    watch().catch((e) => {
      if (isHubFeatureOff(e)) return turnOff(e);
      log.warn("WatchMyBuses failed after reconnect", { message: (e as Error)?.message });
      handlers.onState("down");
    });
  });
  connection.onclose((error) => {
    if (disposed || off) return;
    const refusal = isHubFeatureOff(error) ? error : refusedDuringReconnect;
    refusedDuringReconnect = null;
    if (refusal) return turnOff(refusal);
    handlers.onState("down");
    scheduleRestart();
  });

  const start = async () => {
    if (disposed || off) return;
    handlers.onState("connecting");
    try {
      await connection.start();
      await watch();
    } catch (e) {
      if (isHubFeatureOff(e)) return turnOff(e);
      log.warn("hub connection failed — polling instead", { message: (e as Error)?.message });
      handlers.onState("down");
      if (connection.state !== HubConnectionState.Disconnected) {
        await connection.stop().catch(() => undefined);
      }
      scheduleRestart();
    }
  };

  const scheduleRestart = () => {
    if (disposed || off || restartTimer) return;
    restartTimer = setTimeout(() => {
      restartTimer = null;
      void start();
    }, RESTART_MS);
  };

  void start();

  return () => {
    disposed = true;
    if (restartTimer) clearTimeout(restartTimer);
    void connection.stop().catch(() => undefined);
  };
}

/** Mock mode: the simulated bus reports every 3 s. */
function connectMock(handlers: LiveHandlers): () => void {
  handlers.onState("connecting");
  const ready = setTimeout(() => handlers.onState("live"), 600);
  const id = setInterval(() => handlers.onPosition(mockBusPosition()), 3000);
  return () => {
    clearTimeout(ready);
    clearInterval(id);
  };
}
