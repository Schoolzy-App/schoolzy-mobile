import { Marker, type CameraRef, type InitialViewState, type LngLatBounds } from "@maplibre/maplibre-react-native";
import { useQueryClient } from "@tanstack/react-query";
import { BusIcon, CornersOutIcon, HouseLineIcon, MapPinIcon } from "phosphor-react-native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { FeatureOffState } from "@/components/FeatureOffState";
import { B, ago, busLabel, formatClock, writingDirection } from "@/components/busTracking/strings";
import { InfoHint, InfoNote } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import { HomeMap, HomePinMarker, toLngLat, type LatLng } from "@/components/homeLocation/HomeLocationParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { queryKeys, useNow, useParentBusTracking } from "@/hooks";
import { useHomeLocationEnabled } from "@/hooks/useHomeLocationFeature";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { RootStackScreenProps } from "@/navigation/types";
import { connectBusLive, type LiveState } from "@/services/busTracking/live";
import {
  BusStopStatus,
  BusTripDirection,
  BusTripStatus,
  type BusPositionDto,
  type ParentBusStudentDto,
  type ParentBusTrackingDto,
} from "@/types/api";

type Props = RootStackScreenProps<"BusTracking">;

/** Average bus speed used for the ETA, as on the server. */
const ETA_SPEED_KMH = 25;

/** Straight-line metres between two points. */
function haversine(a: LatLng, b: LatLng): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

type BusView = {
  status: "noBus" | "notOnTrip" | "live" | "noSignal";
  position: BusPositionDto | null;
  home: LatLng | null;
  distance: number | null;
  eta: number | null;
  near: boolean;
};

/** One child's bus, merging the GET with the newest live position. */
function busView(
  student: ParentBusStudentDto,
  data: ParentBusTrackingDto,
  livePositions: Record<number, BusPositionDto>,
  now: number,
): BusView {
  const bus = student.bus;
  const home =
    bus.homeLatitude != null && bus.homeLongitude != null
      ? { latitude: bus.homeLatitude, longitude: bus.homeLongitude }
      : null;
  if (bus.busId == null) {
    return { status: "noBus", position: null, home, distance: null, eta: null, near: false };
  }
  const trip = bus.trip?.status === BusTripStatus.Active ? bus.trip : null;
  if (!trip) {
    return { status: "notOnTrip", position: null, home, distance: null, eta: null, near: false };
  }

  const pushed = livePositions[bus.busId];
  const candidates = [trip.position, pushed?.tripId === trip.tripId ? pushed : null].filter(
    (p): p is BusPositionDto => !!p,
  );
  const position = candidates.sort((a, b) => Date.parse(b.atUtc) - Date.parse(a.atUtc))[0] ?? null;
  const live = position
    ? now - Date.parse(position.atUtc) <= data.liveWindowMinutes * 60_000
    : trip.isLive;

  const distance = position && home ? haversine(position, home) : bus.distanceMeters;
  const eta =
    position && home && distance != null
      ? Math.max(1, Math.ceil(distance / ((ETA_SPEED_KMH * 1000) / 60)))
      : bus.etaMinutes;

  return {
    status: live ? "live" : "noSignal",
    position,
    home,
    distance,
    eta: live ? eta : null,
    near: live && distance != null && distance <= data.nearRadiusMeters,
  };
}

/**
 * Parents: where each child's bus is now, live over SignalR (polling the GET
 * while the hub is down), with the home pin, distance and a rough ETA.
 */
export default function BusTrackingScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [liveState, setLiveState] = useState<LiveState>("connecting");
  const { data, isLoading, error, refetch } = useParentBusTracking({ live: liveState === "live" });
  useRefetchOnRefocus(refetch);
  const now = useNow(5000);
  const [livePositions, setLivePositions] = useState<Record<number, BusPositionDto>>({});
  const [selectedId, setSelectedId] = useState<number | null>(route.params?.studentId ?? null);

  const hubPath = data?.hubPath;
  useEffect(() => {
    if (!hubPath) return;
    return connectBusLive(hubPath, {
      onPosition: (p) =>
        setLivePositions((prev) => {
          const old = prev[p.busId];
          if (old && Date.parse(old.atUtc) >= Date.parse(p.atUtc)) return prev;
          return { ...prev, [p.busId]: p };
        }),
      onTripChanged: () =>
        void queryClient.invalidateQueries({ queryKey: queryKeys.busTracking.parent() }),
      onStopChanged: () =>
        void queryClient.invalidateQueries({ queryKey: queryKeys.busTracking.parent() }),
      onState: setLiveState,
    });
  }, [hubPath, queryClient]);

  const students = useMemo(() => data?.students ?? [], [data]);
  const student =
    students.find((s) => s.studentId === selectedId) ??
    students.find((s) => s.bus.busId != null) ??
    students[0];
  const view = student && data ? busView(student, data, livePositions, now) : null;
  const homeLocationEnabled = useHomeLocationEnabled();

  // The hub refused with FeatureDisabled: the switches are being re-read (the
  // FeatureGate around this screen takes over); never retry in the meantime.
  if (liveState === "off") {
    return (
      <ScreenTemplate variant="form" title={B.title} headerStyle={styles.header}>
        <FeatureOffState onClose={() => navigation.goBack()} />
      </ScreenTemplate>
    );
  }

  return (
    <ScreenTemplate variant="form" title={B.title} headerStyle={styles.header}>
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {error && data ? <InfoHint text={B.refreshError} /> : null}
          {data && students.length === 0 ? (
            <Text style={Type.body} color={Palette.text.secondary}>
              {B.empty}
            </Text>
          ) : null}

          {students.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {students.map((s) => {
                const active = s.studentId === student?.studentId;
                return (
                  <Pressable
                    key={s.studentId}
                    onPress={() => setSelectedId(s.studentId)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.chip,
                      active ? { backgroundColor: colors.primary } : styles.chipIdle,
                    ]}
                  >
                    <Text style={Type.statusChipText} color={active ? Palette.text.onBrand : Palette.text.secondary}>
                      {s.name.split(" ")[0]}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {student && view ? (
            <StudentBus
              key={student.studentId}
              student={student}
              view={view}
              liveState={liveState}
              now={now}
              color={colors.primary}
              onSetHome={homeLocationEnabled ? () => navigation.navigate("HomeLocation") : undefined}
            />
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function StudentBus({
  student,
  view,
  liveState,
  now,
  color,
  onSetHome,
}: {
  student: ParentBusStudentDto;
  view: BusView;
  liveState: LiveState;
  now: number;
  color: string;
  /** Absent when Home location is off (build or school switch). */
  onSetHome?: () => void;
}) {
  const bus = student.bus;

  if (view.status === "noBus") {
    return (
      <View style={[styles.card, styles.emptyCard]}>
        <View style={[styles.emptyIcon, { backgroundColor: `${color}14` }]}>
          <BusIcon size={30} color={color} />
        </View>
        <Text style={[Type.cardTitle, styles.centerText]}>{B.noBus}</Text>
        <Text style={[Type.body, styles.centerText, { writingDirection }]} color={Palette.text.secondary}>
          {B.noBusBody}
        </Text>
      </View>
    );
  }

  /** Picked up, dropped off or absent: nothing left to wait for at home. */
  const stopFinished =
    bus.stop != null && bus.stop.status !== BusStopStatus.Waiting;

  const chip =
    view.status === "live"
      ? { label: B.live, fg: Palette.status.success.fg, bg: Palette.status.success.tint, dot: Palette.status.success.solid }
      : view.status === "noSignal"
        ? { label: B.noSignal, fg: Palette.status.warning.fg, bg: Palette.status.warning.tint, dot: Palette.status.warning.fg }
        : { label: B.notOnTrip, fg: Palette.status.neutral.fg, bg: Palette.status.neutral.tint, dot: Palette.status.neutral.fg };

  return (
    <>
      {view.position || view.home ? (
        <BusMap position={view.position} home={view.home} live={view.status === "live"} color={color} />
      ) : null}

      <View style={styles.card}>
        <View style={styles.rowCenter}>
          <View style={[styles.busIcon, { backgroundColor: `${color}14` }]}>
            <BusIcon size={24} weight="fill" color={color} />
          </View>
          <View style={styles.flex}>
            <Text style={[Type.cardTitle, { writingDirection }]} numberOfLines={1}>
              {busLabel(bus)}
            </Text>
            {bus.plateNumber ? (
              <Text style={Type.meta} color={Palette.text.secondary}>
                {B.plate}: {bus.plateNumber}
              </Text>
            ) : null}
          </View>
          <View style={[styles.statusChip, { backgroundColor: chip.bg }]}>
            <View style={[styles.dot, { backgroundColor: chip.dot }]} />
            <Text style={Type.statusChipText} color={chip.fg}>
              {chip.label}
            </Text>
          </View>
        </View>

        {view.status === "notOnTrip" ? (
          <Text style={[Type.body, { writingDirection }]} color={Palette.text.secondary}>
            {B.notOnTripBody}
          </Text>
        ) : (
          <>
            {bus.trip ? (
              <Text style={Type.meta} color={Palette.text.secondary}>
                {bus.trip.direction === BusTripDirection.Morning ? B.morning : B.afternoon}
              </Text>
            ) : null}
            <StopLine bus={bus} />
            {/* Once the child is picked up, dropped off or absent, the bus's
                distance to home no longer concerns this parent. */}
            {view.near && !stopFinished ? (
              <View style={[styles.nearBanner, { backgroundColor: Palette.status.success.tint }]}>
                <MapPinIcon size={18} weight="fill" color={Palette.status.success.fg} />
                <Text style={Type.cardHeading} color={Palette.status.success.fg}>
                  {B.near}
                </Text>
              </View>
            ) : null}
            {view.home && !stopFinished ? (
              <View style={styles.stats}>
                <Stat label={B.distance} value={view.distance != null ? B.meters(view.distance) : "—"} />
                <Stat label={B.eta} value={view.eta != null ? B.minutes(view.eta) : "—"} />
              </View>
            ) : null}
            {view.position ? (
              <Text style={Type.caption} color={Palette.text.tertiary}>
                {B.updated}: {ago(Date.parse(view.position.atUtc), now)}
              </Text>
            ) : null}
          </>
        )}
      </View>

      {liveState === "down" && view.status !== "notOnTrip" ? <InfoHint text={B.reconnecting} /> : null}

      {!view.home ? (
        <View style={styles.card}>
          <InfoNote text={B.noHome} />
          {onSetHome ? (
            <FormButton label={B.setHome} Icon={HouseLineIcon} color={color} height={44} onPress={onSetHome} />
          ) : null}
        </View>
      ) : null}
    </>
  );
}

/** "Picked up at 7:12" / "Dropped off at 15:40" / "3 stops before yours". */
function StopLine({ bus }: { bus: ParentBusStudentDto["bus"] }) {
  const stop = bus.stop;
  if (!stop || !bus.trip) return null;
  const morning = bus.trip.direction === BusTripDirection.Morning;
  const text =
    stop.status === BusStopStatus.Done
      ? morning
        ? B.pickedUpAt(formatClock(stop.atUtc))
        : B.droppedOffAt(formatClock(stop.atUtc))
      : stop.status === BusStopStatus.Absent
        ? B.markedAbsent
        : stop.stopsBefore > 0
          ? B.stopsBefore(stop.stopsBefore)
          : B.yourStopNext;
  const tone =
    stop.status === BusStopStatus.Done
      ? Palette.status.success
      : stop.status === BusStopStatus.Absent
        ? Palette.status.danger
        : Palette.status.neutral;
  return (
    <View style={[styles.stopLine, { backgroundColor: tone.tint }]}>
      <Text style={[Type.cardHeading, { writingDirection }]} color={tone.fg}>
        {text}
      </Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[Type.caption, { writingDirection }]} color={Palette.text.tertiary}>
        {label}
      </Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const FIT_PADDING = { top: 70, right: 60, bottom: 50, left: 60 };

function boundsOf(points: LatLng[]): LngLatBounds {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}

/** The bus and the home on the free OSM map; the bus marker moves live. */
function BusMap({
  position,
  home,
  live,
  color,
}: {
  position: BusPositionDto | null;
  home: LatLng | null;
  live: boolean;
  color: string;
}) {
  const cameraRef = useRef<CameraRef>(null);
  const points = [position, home].filter((p): p is LatLng => !!p);

  // Framed once when the child is shown; the "fit" button reframes.
  const [initialViewState] = useState<InitialViewState>(() =>
    points.length > 1
      ? { bounds: boundsOf(points), padding: FIT_PADDING }
      : { center: toLngLat(points[0]), zoom: 15 },
  );

  const fit = useCallback(() => {
    const pts = [position, home].filter((p): p is LatLng => !!p);
    if (pts.length > 1) cameraRef.current?.fitBounds(boundsOf(pts), { padding: FIT_PADDING, duration: 600 });
    else if (pts[0]) cameraRef.current?.easeTo({ center: toLngLat(pts[0]), zoom: 15, duration: 600 });
  }, [position, home]);

  return (
    <View style={styles.mapCard}>
      <HomeMap style={styles.map} initialViewState={initialViewState} cameraRef={cameraRef}>
        {home ? <HomePinMarker point={home} color={color} /> : null}
        {position ? (
          <Marker id="bus" lngLat={toLngLat(position)} anchor="center">
            <View
              style={[styles.busMarker, { backgroundColor: live ? color : Palette.status.neutral.fg }]}
              pointerEvents="none"
            >
              <BusIcon size={20} weight="fill" color={Palette.text.onBrand} />
            </View>
          </Marker>
        ) : null}
      </HomeMap>
      {points.length > 0 ? (
        <Pressable
          onPress={fit}
          accessibilityRole="button"
          accessibilityLabel={B.recenter}
          hitSlop={8}
          style={({ pressed }) => [styles.fitButton, pressed && styles.pressed]}
        >
          <CornersOutIcon size={20} weight="bold" color={Palette.text.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centerText: { textAlign: "center" },
  pressed: { opacity: 0.8 },
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  body: {
    width: "100%",
    padding: Spacing.form.bodyPadding,
    gap: Spacing.form.bodyGap.detail,
  },
  chips: {
    gap: 8,
  },
  chip: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  chipIdle: {
    backgroundColor: Palette.surface.card,
  },
  mapCard: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    overflow: "hidden",
  },
  map: {
    height: 320,
  },
  fitButton: {
    position: "absolute",
    top: 10,
    end: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.surface.card,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  busMarker: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 3,
    borderColor: Palette.text.onBrand,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  busIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: Radius.statusChip,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stopLine: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  nearBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  stats: {
    flexDirection: "row",
    gap: 12,
  },
  stat: {
    flex: 1,
    backgroundColor: Palette.surface.skeleton,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 26,
    color: Palette.text.primary,
  },
});
