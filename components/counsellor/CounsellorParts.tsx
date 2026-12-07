import type { Icon } from "phosphor-react-native";
import React from "react";
import { Alert, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette, Radius, Size, Type } from "@/constants/tokens";
import {
  counsellorStatusLabel,
  counsellorStatusTone,
  type CounsellorTone,
} from "@/services/mappers";
import { ApiError, CounsellorErrorCode } from "@/types/api";

/** Status chip colours, same shape as the Gate / Complaints chips. */
const TONE: Record<CounsellorTone, { fg: string; tint: string }> = {
  success: Palette.status.success,
  warning: Palette.status.warning,
  neutral: Palette.status.neutral,
  danger: Palette.status.danger,
  info: Palette.status.info,
};

/** The appointment's status as a pill. */
export function CounsellorStatusPill({ status }: { status: number }) {
  const colors = TONE[counsellorStatusTone(status)];
  return (
    <View style={[styles.chip, { backgroundColor: colors.tint }]}>
      <View style={[styles.dot, { backgroundColor: colors.fg }]} />
      <Text style={Type.statusChipText} color={colors.fg} numberOfLines={1}>
        {counsellorStatusLabel(status)}
      </Text>
    </View>
  );
}

/** An icon + text line under a card title. */
export function MetaItem({ Icon, text }: { Icon: Icon; text: string }) {
  return (
    <View style={styles.metaItem}>
      <Icon size={15} color={Palette.text.secondary} />
      <Text style={Type.meta} color={Palette.text.secondary} numberOfLines={2}>
        {text}
      </Text>
    </View>
  );
}

/** The server's readable text, or a fallback for network / unknown errors. */
export function counsellorErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.isNetworkError) return "No connection. Check your network and try again.";
    return error.message || fallback;
  }
  return fallback;
}

/** Someone else took the time between loading the slots and booking. */
export function isSlotTakenError(error: unknown): boolean {
  return (
    error instanceof ApiError && error.errors.includes(CounsellorErrorCode.SlotTaken)
  );
}

/** Two-button confirm; `onConfirm` runs only on the destructive/primary choice. */
export function confirm({
  title,
  message,
  confirmText,
  cancelText = "Not now",
  destructive,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmText: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  Alert.alert(
    title,
    message,
    [
      { text: cancelText, style: "cancel" },
      { text: confirmText, style: destructive ? "destructive" : "default", onPress: onConfirm },
    ],
    { cancelable: true },
  );
}

export const counsellorStyles = StyleSheet.create({
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 9,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4,
    columnGap: 14,
  },
});

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    height: Size.statusChip,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: Radius.statusChip,
    maxWidth: 190,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
  },
});
