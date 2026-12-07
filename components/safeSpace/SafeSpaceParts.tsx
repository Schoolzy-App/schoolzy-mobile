import {
  CloudRainIcon,
  DotsThreeCircleIcon,
  HandHeartIcon,
  HouseIcon,
  ShieldCheckIcon,
  UsersThreeIcon,
  WarningIcon,
  WifiHighIcon,
  type Icon,
} from "phosphor-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette } from "@/constants/tokens";
import type { SafeSpaceCaseStatus } from "@/types/api";

/**
 * Category ids come from the server, so the icon is picked from the name.
 * An unknown category still gets a sensible icon.
 */
/** The server's category ids (docs/wellbeing-api-spec.md). */
const ICON_BY_ID: Record<number, Icon> = {
  3: UsersThreeIcon, // Bullying
  7: HandHeartIcon, // Harassment
  8: ShieldCheckIcon, // Feeling unsafe
  9: CloudRainIcon, // Stress or anxiety
  2: HouseIcon, // Family or home
  10: WifiHighIcon, // Online safety
};

/**
 * Icon for a category. The id is checked first, since the name comes back in
 * the request's language; the English name is the fallback.
 */
export function categoryIcon(name: string, id?: number): Icon {
  const byId = id !== undefined ? ICON_BY_ID[id] : undefined;
  if (byId) return byId;
  const n = name.toLowerCase();
  if (n.includes("bull")) return UsersThreeIcon;
  if (n.includes("harass") || n.includes("abuse")) return HandHeartIcon;
  if (n.includes("unsafe") || n.includes("safe")) return ShieldCheckIcon;
  if (n.includes("stress") || n.includes("anx") || n.includes("down")) {
    return CloudRainIcon;
  }
  if (n.includes("family") || n.includes("home")) return HouseIcon;
  if (n.includes("online") || n.includes("cyber")) return WifiHighIcon;
  return DotsThreeCircleIcon;
}

const STATUS: Record<SafeSpaceCaseStatus, { label: string; fg: string; bg: string }> = {
  1: { label: "Sent", fg: Palette.status.info.fg, bg: Palette.status.info.tint },
  2: { label: "Seen", fg: Palette.status.info.fg, bg: Palette.status.info.tint },
  3: {
    label: "In progress",
    fg: Palette.status.warning.fg,
    bg: Palette.status.warning.tint,
  },
  4: {
    label: "Closed",
    fg: Palette.status.success.fg,
    bg: Palette.status.success.tint,
  },
};

export function StatusPill({ status }: { status: SafeSpaceCaseStatus }) {
  const s = STATUS[status] ?? STATUS[1];
  return (
    <View style={[styles.pill, { backgroundColor: s.bg }]}>
      <Text style={styles.pillText} color={s.fg}>
        {s.label}
      </Text>
    </View>
  );
}

export function UrgentPill() {
  return (
    <View style={[styles.pill, styles.urgent]}>
      <WarningIcon size={12} weight="fill" color={Palette.status.danger.fg} />
      <Text style={styles.pillText} color={Palette.status.danger.fg}>
        Urgent
      </Text>
    </View>
  );
}

/** "12 Nov, 14:30" in the device locale. */
export function formatCaseDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  urgent: { backgroundColor: Palette.status.danger.tint },
  pillText: { fontSize: 12, fontWeight: "600" },
});
