import {
  CalendarBlankIcon,
  ChalkboardTeacherIcon,
  ClockIcon,
  DoorIcon,
  MapPinIcon,
  NoteIcon,
  StudentIcon,
  UsersIcon,
  VideoCameraIcon,
  type Icon,
} from "phosphor-react-native";
import React from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";

import FormButton from "@/components/FormButton";
import { Text } from "@/components/ui";
import { Palette, Radius, Size, Type } from "@/constants/tokens";
import {
  bookingModeLabel,
  bookingStatusLabel,
  bookingStatusTone,
  eveningDateLabel,
  type PeTone,
} from "@/services/mappers";
import {
  ApiError,
  BookingMode,
  BookingStatus,
  ParentsEveningErrorCode,
  type ParentsEveningBookingDto,
} from "@/types/api";

/** Status chip colours, same shape as the Gate / Complaints chips. */
const TONE: Record<PeTone, { fg: string; tint: string }> = {
  success: Palette.status.success,
  warning: Palette.status.warning,
  neutral: Palette.status.neutral,
  danger: Palette.status.danger,
  info: Palette.status.info,
};

export function PeChip({ label, tone }: { label: string; tone: PeTone }) {
  const colors = TONE[tone];
  return (
    <View style={[styles.chip, { backgroundColor: colors.tint }]}>
      <View style={[styles.dot, { backgroundColor: colors.fg }]} />
      <Text style={Type.statusChipText} color={colors.fg} numberOfLines={1}>
        {label}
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
export function peErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.isNetworkError) return "No connection. Check your network and try again.";
    return error.message || fallback;
  }
  return fallback;
}

/** Errors that mean the times on screen are out of date. */
const STALE_CODES: string[] = [
  ParentsEveningErrorCode.SlotTaken,
  ParentsEveningErrorCode.SlotBlocked,
  ParentsEveningErrorCode.SiblingClash,
  ParentsEveningErrorCode.AlreadyBooked,
  ParentsEveningErrorCode.NotBooked,
  ParentsEveningErrorCode.BookingClosed,
  ParentsEveningErrorCode.Cancelled,
];

export function isStaleError(error: unknown): boolean {
  return error instanceof ApiError && error.errors.some((code) => STALE_CODES.includes(code));
}

/** Opens the meeting link, with a message when the phone can't. */
export async function openMeetingLink(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Couldn't open the link", url);
  }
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

/**
 * One booking (My bookings). Join opens the online link of a live online
 * meeting; Cancel appears while the booking can still change.
 */
export function BookingCard({
  booking,
  onCancel,
  cancelling,
}: {
  booking: ParentsEveningBookingDto;
  onCancel?: (booking: ParentsEveningBookingDto) => void;
  cancelling?: boolean;
}) {
  const live = booking.status === BookingStatus.Booked;
  const online = booking.mode === BookingMode.Online;

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={[Type.cardTitle, styles.flex]} numberOfLines={1}>
          {booking.teacherName}
        </Text>
        <PeChip
          label={bookingStatusLabel(booking.status)}
          tone={bookingStatusTone(booking.status)}
        />
      </View>
      {booking.subjects ? (
        <Text style={Type.meta} color={Palette.text.secondary} numberOfLines={2}>
          {booking.subjects}
        </Text>
      ) : null}

      <View style={styles.meta}>
        <MetaItem Icon={StudentIcon} text={booking.studentName} />
        <MetaItem Icon={CalendarBlankIcon} text={eveningDateLabel(booking.eventDate)} />
        <MetaItem Icon={ClockIcon} text={`${booking.start} – ${booking.end}`} />
        <MetaItem
          Icon={online ? VideoCameraIcon : UsersIcon}
          text={bookingModeLabel(booking.mode)}
        />
        {booking.room && !online ? <MetaItem Icon={DoorIcon} text={booking.room} /> : null}
        {booking.location && !online ? (
          <MetaItem Icon={MapPinIcon} text={booking.location} />
        ) : null}
      </View>
      <View style={styles.metaItem}>
        <ChalkboardTeacherIcon size={15} color={Palette.text.tertiary} />
        <Text style={Type.caption} color={Palette.text.tertiary} numberOfLines={1}>
          {booking.eveningTitle}
        </Text>
      </View>

      {booking.teacherNote ? (
        <View style={styles.note}>
          <NoteIcon size={16} color={Palette.text.secondary} />
          <View style={styles.flex}>
            <Text style={Type.fieldLabel}>Teacher&apos;s note</Text>
            <Text style={styles.noteText}>{booking.teacherNote}</Text>
          </View>
        </View>
      ) : null}

      {live && (booking.onlineLink || (booking.canChange && onCancel)) ? (
        <View style={styles.actions}>
          {booking.onlineLink ? (
            <View style={styles.flex}>
              <FormButton
                label="Join"
                Icon={VideoCameraIcon}
                height={Size.outlineButton}
                onPress={() => void openMeetingLink(booking.onlineLink as string)}
              />
            </View>
          ) : null}
          {booking.canChange && onCancel ? (
            <View style={styles.flex}>
              <FormButton
                label={cancelling ? "Cancelling…" : "Cancel"}
                variant="outline"
                color={Palette.status.danger.solid}
                height={Size.outlineButton}
                loading={cancelling}
                onPress={() => onCancel(booking)}
              />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export const peStyles = StyleSheet.create({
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
  meta: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 4,
    columnGap: 14,
  },
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  card: peStyles.card,
  meta: peStyles.meta,
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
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
  note: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: Palette.form.notesBox,
    borderRadius: Radius.iconTile,
    padding: 10,
  },
  noteText: {
    ...Type.meta,
    color: Palette.text.body,
    marginTop: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 2,
  },
});
