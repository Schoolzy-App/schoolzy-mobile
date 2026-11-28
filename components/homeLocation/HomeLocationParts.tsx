import {
  Camera,
  Map,
  Marker,
  type CameraRef,
  type InitialViewState,
  type LngLat,
  type LngLatBounds,
  type MapProps,
} from "@maplibre/maplibre-react-native";
import { HouseLineIcon, MapPinIcon } from "phosphor-react-native";
import React from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import {
  MAP_ATTRIBUTION,
  MAP_ATTRIBUTION_URL,
  MAP_STYLE,
  MAP_TILE_MAX_ZOOM,
} from "@/constants/map";
import { Palette, Radius, Type } from "@/constants/tokens";
import {
  HomeLocationRequestStatus,
  HomeLocationSource,
  type HomeLocationBoundsDto,
  type HomeLocationStudentDto,
} from "@/types/api";

import { S, writingDirection } from "./strings";

// ─── State ───────────────────────────────────────────────────────────────────

export type HomeLocationState =
  | "notSet"
  | "setByParent"
  | "setBySchool"
  | "approved"
  | "pending"
  | "rejected";

/** One state per child, from the pin and the latest request. */
export function homeLocationState(student: HomeLocationStudentDto): HomeLocationState {
  const status = student.latestRequest?.status;
  if (status === HomeLocationRequestStatus.Pending) return "pending";
  if (!student.location) return "notSet";
  if (status === HomeLocationRequestStatus.Rejected) return "rejected";
  switch (student.location.source) {
    case HomeLocationSource.School:
      return "setBySchool";
    case HomeLocationSource.ApprovedRequest:
      return "approved";
    default:
      return "setByParent";
  }
}

const STATE_STYLE: Record<HomeLocationState, { label: string; fg: string; bg: string }> = {
  notSet: { label: S.stateNotSet, fg: Palette.status.neutral.fg, bg: Palette.status.neutral.tint },
  setByParent: { label: S.stateSetByParent, fg: Palette.status.success.fg, bg: Palette.status.success.tint },
  setBySchool: { label: S.stateSetBySchool, fg: Palette.status.success.fg, bg: Palette.status.success.tint },
  approved: { label: S.stateApproved, fg: Palette.status.success.fg, bg: Palette.status.success.tint },
  pending: { label: S.statePending, fg: Palette.feedback.waiting, bg: Palette.feedback.waitingTint },
  rejected: { label: S.stateRejected, fg: Palette.status.danger.fg, bg: Palette.status.danger.tint },
};

export function HomeLocationStateChip({ state }: { state: HomeLocationState }) {
  const s = STATE_STYLE[state];
  return (
    <View style={[styles.chip, { backgroundColor: s.bg }]}>
      <Text style={Type.statusChipText} color={s.fg} numberOfLines={1}>
        {s.label}
      </Text>
    </View>
  );
}

// ─── Geometry ────────────────────────────────────────────────────────────────

export type LatLng = { latitude: number; longitude: number };

export const toLngLat = (p: LatLng): LngLat => [p.longitude, p.latitude];

export const toMapBounds = (b: HomeLocationBoundsDto): LngLatBounds => [
  b.minLongitude,
  b.minLatitude,
  b.maxLongitude,
  b.maxLatitude,
];

export function isInsideBounds(p: LatLng, b: HomeLocationBoundsDto | null): boolean {
  if (!b) return true;
  return (
    p.latitude >= b.minLatitude &&
    p.latitude <= b.maxLatitude &&
    p.longitude >= b.minLongitude &&
    p.longitude <= b.maxLongitude
  );
}

/** ~1 m at 6 decimals — matches the server's decimal columns. */
export const roundCoord = (value: number) => Math.round(value * 1e6) / 1e6;

// ─── Map ─────────────────────────────────────────────────────────────────────

type HomeMapProps = Omit<MapProps, "mapStyle"> & {
  initialViewState: InitialViewState;
  maxBounds?: LngLatBounds;
  cameraRef?: React.Ref<CameraRef>;
  children?: React.ReactNode;
};

/**
 * The free OSM-tiled map with the attribution always visible. Everything
 * about the tiles lives in `constants/map.ts`.
 */
export function HomeMap({
  initialViewState,
  maxBounds,
  cameraRef,
  children,
  style,
  ...mapProps
}: HomeMapProps) {
  return (
    <View style={[styles.mapWrap, style]}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={MAP_STYLE}
        // Our own label below stays visible; the native "i" button would
        // duplicate it and is easy to miss.
        attribution={false}
        logo={false}
        compass={false}
        touchRotate={false}
        touchPitch={false}
        {...mapProps}
      >
        <Camera
          ref={cameraRef}
          initialViewState={initialViewState}
          maxZoom={MAP_TILE_MAX_ZOOM}
          maxBounds={maxBounds}
        />
        {children}
      </Map>
      <Pressable
        onPress={() => void Linking.openURL(MAP_ATTRIBUTION_URL)}
        style={styles.attribution}
        accessibilityRole="link"
        hitSlop={6}
      >
        <Text style={styles.attributionText} color={Palette.text.body}>
          {MAP_ATTRIBUTION}
        </Text>
      </Pressable>
    </View>
  );
}

/** A pin on the map. "current" = the saved home, "requested" = a waiting move. */
export function HomePinMarker({
  point,
  kind = "current",
  color,
}: {
  point: LatLng;
  kind?: "current" | "requested";
  color: string;
}) {
  return (
    <Marker id={kind} lngLat={toLngLat(point)} anchor="bottom">
      <PinGlyph kind={kind} color={color} />
    </Marker>
  );
}

/** The pin drawing, also used fixed at the centre of the picker. */
export function PinGlyph({
  kind = "current",
  color,
}: {
  kind?: "current" | "requested";
  color: string;
}) {
  const fill = kind === "requested" ? Palette.feedback.waiting : color;
  return (
    <View style={styles.pin} pointerEvents="none">
      <View style={[styles.pinHead, { backgroundColor: fill }]}>
        {kind === "requested" ? (
          <MapPinIcon weight="fill" size={18} color={Palette.text.onBrand} />
        ) : (
          <HouseLineIcon weight="fill" size={18} color={Palette.text.onBrand} />
        )}
      </View>
      <View style={[styles.pinTail, { borderTopColor: fill }]} />
    </View>
  );
}

/** Legend row under a map that shows both pins. */
export function PinLegend({ color }: { color: string }) {
  return (
    <View style={styles.legend}>
      <LegendItem color={color} label={S.currentPin} />
      <LegendItem color={Palette.feedback.waiting} label={S.requestedPin} />
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={[Type.caption, { writingDirection }]} color={Palette.text.secondary}>
        {label}
      </Text>
    </View>
  );
}

export const PIN_HEIGHT = 46;

const styles = StyleSheet.create({
  chip: {
    borderRadius: Radius.statusChip,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  mapWrap: {
    overflow: "hidden",
    backgroundColor: Palette.surface.skeleton,
  },
  attribution: {
    position: "absolute",
    bottom: 4,
    end: 4,
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  attributionText: {
    fontSize: 10,
    lineHeight: 13,
  },
  pin: {
    alignItems: "center",
    height: PIN_HEIGHT,
  },
  pinHead: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Palette.text.onBrand,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  pinTail: {
    marginTop: -2,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 10,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 16,
    rowGap: 4,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
