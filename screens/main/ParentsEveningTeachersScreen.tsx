import {
  CalendarBlankIcon,
  CheckCircleIcon,
  ClockIcon,
  DoorIcon,
  StudentIcon,
  UsersIcon,
  VideoCameraIcon,
} from "phosphor-react-native";
import React, { memo, useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from "react-native";

import FilterChips from "@/components/FilterChips";
import { InfoHint, InfoNote } from "@/components/form/FormParts";
import { Toast, type ToastMessage } from "@/components/form/Toast";
import FormButton from "@/components/FormButton";
import {
  MetaItem,
  PeChip,
  confirm,
  isStaleError,
  openMeetingLink,
  peErrorMessage,
  peStyles,
} from "@/components/parentsEvening/ParentsEveningParts";
import { QueryState, ScreenTemplate, SegmentedTabs, Text } from "@/components/ui";
import { Palette, Radius, Size, Spacing, Type } from "@/constants/tokens";
import {
  useBookParentsEvening,
  useCancelParentsEveningBooking,
  useChangeParentsEveningBooking,
  useParentsEveningTeachers,
  useParentsEvenings,
} from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { RootStackScreenProps } from "@/navigation/types";
import {
  bookingModeLabel,
  bookingStateInfo,
  eveningDateLabel,
  isBookedSlot,
  unavailableLabel,
} from "@/services/mappers";
import {
  BookingMode,
  BookingStatus,
  EveningMode,
  type BookingModeValue,
  type ParentsEveningBookingDto,
  type ParentsEveningChildTeachersDto,
  type ParentsEveningSlotDto,
  type ParentsEveningTeacherDto,
} from "@/types/api";

type Props = RootStackScreenProps<"ParentsEveningTeachers">;

type ModeTab = "inPerson" | "online";
const MODE_TABS: { value: ModeTab; label: string }[] = [
  { value: "inPerson", label: "In person" },
  { value: "online", label: "Online" },
];

/** The child's live booking with a teacher, if any. */
const liveBooking = (teacher: ParentsEveningTeacherDto) =>
  teacher.myBooking?.status === BookingStatus.Booked ? teacher.myBooking : null;

function hintFor(data: ParentsEveningChildTeachersDto, opensAt?: string): string {
  if (data.canBook) {
    return "Tap a free time to book. One meeting per teacher — tap another time to change it.";
  }
  if (data.bookingState === "NotOpen") {
    const when = opensAt ? bookingStateInfo("NotOpen", opensAt, opensAt).detail : "";
    return `${when ? `${when}. ` : "Booking hasn't opened yet. "}You can see the times now.`;
  }
  return "Booking is closed. Your meetings are shown under each teacher.";
}

/** A child's teachers in one evening, with bookable times. */
export default function ParentsEveningTeachersScreen({ route }: Props) {
  const { eveningId } = route.params;
  const [studentId, setStudentId] = useState(route.params.studentId);

  // The child switcher comes from the evening list (cached from the screen
  // before; fetched when opened straight from a notification).
  const { data: evenings } = useParentsEvenings();
  const evening = evenings?.find((e) => e.id === eveningId);
  const children = evening?.children ?? [];

  const { data, isLoading, error, refetch } = useParentsEveningTeachers(eveningId, studentId);
  useRefetchOnRefocus(refetch);

  const [modeTab, setModeTab] = useState<ModeTab>("inPerson");
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const [busyBooking, setBusyBooking] = useState<number | null>(null);

  const book = useBookParentsEvening();
  const change = useChangeParentsEveningBooking();
  const cancel = useCancelParentsEveningBooking();
  const busy = book.isPending || change.isPending || cancel.isPending;

  // Every write invalidates all Parents' Evening queries when it settles, so
  // a conflict (slot just taken, sibling clash, booking closed) refreshes the
  // times under the server's message.
  const fail = useCallback(
    (title: string, err: unknown, fallback: string) => {
      const message = peErrorMessage(err, fallback);
      Alert.alert(
        title,
        isStaleError(err) ? `${message}\n\nThe times have been refreshed.` : message,
      );
    },
    [],
  );

  const pickSlot = useCallback(
    (teacher: ParentsEveningTeacherDto, slot: ParentsEveningSlotDto) => {
      if (!data?.canBook || busy) return;
      const current = liveBooking(teacher);
      const childName = data.studentName;

      if (current) {
        if (!current.canChange) return;
        confirm({
          title: "Change the time?",
          message: `Move ${childName}'s meeting with ${teacher.name} from ${current.start} to ${slot.start}?`,
          confirmText: "Change time",
          onConfirm: () => {
            setBusySlot(slot.slotId);
            change.mutate(
              { bookingId: current.bookingId, slotId: slot.slotId },
              {
                onSuccess: () => setToast({ text: `Moved to ${slot.start}.` }),
                onError: (err) =>
                  fail("Couldn't change the time", err, "Could not change the time. Please try again."),
                onSettled: () => setBusySlot(null),
              },
            );
          },
        });
        return;
      }

      const both = data.mode === EveningMode.Both;
      const mode: BookingModeValue = both
        ? modeTab === "online"
          ? BookingMode.Online
          : BookingMode.InPerson
        : data.mode === EveningMode.Online
          ? BookingMode.Online
          : BookingMode.InPerson;

      confirm({
        title: "Book this time?",
        message: [
          `${teacher.name} · ${slot.start} – ${slot.end}`,
          `For ${childName}`,
          both ? bookingModeLabel(mode) : null,
        ]
          .filter(Boolean)
          .join("\n"),
        confirmText: "Book",
        onConfirm: () => {
          setBusySlot(slot.slotId);
          book.mutate(
            { slotId: slot.slotId, studentId: data.studentId, mode },
            {
              onSuccess: (booking) =>
                setToast({ text: `Booked ${booking.start} with ${booking.teacherName}.` }),
              onError: (err) => fail("Couldn't book", err, "Could not book this time. Please try again."),
              onSettled: () => setBusySlot(null),
            },
          );
        },
      });
    },
    [book, busy, change, data, fail, modeTab],
  );

  const cancelBooking = useCallback(
    (teacher: ParentsEveningTeacherDto, booking: ParentsEveningBookingDto) => {
      if (busy) return;
      confirm({
        title: "Cancel this meeting?",
        message: `${booking.studentName}'s meeting with ${teacher.name} at ${booking.start} will be cancelled.`,
        confirmText: "Cancel meeting",
        cancelText: "Keep",
        destructive: true,
        onConfirm: () => {
          setBusyBooking(booking.bookingId);
          cancel.mutate(booking.bookingId, {
            onSuccess: () => setToast({ text: "Meeting cancelled." }),
            onError: (err) =>
              fail("Couldn't cancel", err, "Could not cancel the meeting. Please try again."),
            onSettled: () => setBusyBooking(null),
          });
        },
      });
    },
    [busy, cancel, fail],
  );

  const showModePicker = !!data && data.canBook && data.mode === EveningMode.Both;
  const teachers = data?.teachers ?? [];
  const stateInfo =
    data && evening
      ? bookingStateInfo(data.bookingState, evening.bookingOpensAt, evening.bookingClosesAt)
      : null;

  return (
    <View style={styles.flex}>
      <ScreenTemplate variant="form" title="Book meetings" headerStyle={styles.header}>
        <View style={styles.body}>
          {children.length > 1 ? (
            <FilterChips
              options={children.map((c) => ({ value: String(c.studentId), label: c.name }))}
              value={String(studentId)}
              onChange={(value) => setStudentId(Number(value))}
              accent={Palette.action.primary}
            />
          ) : null}

          <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
            {data ? (
              <>
                {error ? <InfoHint text="Couldn't refresh. Showing the last loaded times." /> : null}

                <View style={[peStyles.card, styles.summary]}>
                  <View style={styles.cardTop}>
                    <Text style={[Type.cardTitle, styles.flex]} numberOfLines={2}>
                      {data.title}
                    </Text>
                    {stateInfo ? <PeChip label={stateInfo.label} tone={stateInfo.tone} /> : null}
                  </View>
                  <View style={peStyles.meta}>
                    <MetaItem
                      Icon={StudentIcon}
                      text={[data.studentName, data.className].filter(Boolean).join(" · ")}
                    />
                    <MetaItem Icon={CalendarBlankIcon} text={eveningDateLabel(data.eventDate)} />
                    {evening ? (
                      <MetaItem
                        Icon={ClockIcon}
                        text={`${evening.startTime} – ${evening.endTime}`}
                      />
                    ) : null}
                  </View>
                </View>

                <InfoNote text={hintFor(data, evening?.bookingOpensAt)} />

                {showModePicker ? (
                  <View style={styles.modeBlock}>
                    <Text style={Type.fieldLabel}>How would you like to meet?</Text>
                    <SegmentedTabs tabs={MODE_TABS} value={modeTab} onChange={setModeTab} />
                  </View>
                ) : null}

                {teachers.length === 0 ? (
                  <View style={[peStyles.card, styles.empty]}>
                    <Text style={Type.cardHeading}>No teachers to book</Text>
                    <Text style={Type.meta} color={Palette.text.secondary}>
                      None of {data.studentName}&apos;s teachers have times in this evening.
                    </Text>
                  </View>
                ) : (
                  teachers.map((teacher) => (
                    <TeacherCard
                      key={teacher.eveningTeacherId}
                      teacher={teacher}
                      canBook={data.canBook}
                      busy={busy}
                      busySlot={busySlot}
                      cancelling={busyBooking !== null && busyBooking === teacher.myBooking?.bookingId}
                      onPickSlot={pickSlot}
                      onCancel={cancelBooking}
                    />
                  ))
                )}
              </>
            ) : null}
          </QueryState>
        </View>
      </ScreenTemplate>
      <Toast message={toast} onHide={hideToast} />
    </View>
  );
}

const TeacherCard = memo(function TeacherCard({
  teacher,
  canBook,
  busy,
  busySlot,
  cancelling,
  onPickSlot,
  onCancel,
}: {
  teacher: ParentsEveningTeacherDto;
  canBook: boolean;
  busy: boolean;
  busySlot: number | null;
  cancelling: boolean;
  onPickSlot: (teacher: ParentsEveningTeacherDto, slot: ParentsEveningSlotDto) => void;
  onCancel: (teacher: ParentsEveningTeacherDto, booking: ParentsEveningBookingDto) => void;
}) {
  const booking = liveBooking(teacher);
  const online = booking?.mode === BookingMode.Online;

  return (
    <View style={[peStyles.card, styles.teacherCard]}>
      <View style={styles.cardTop}>
        <Text style={[Type.cardTitle, styles.flex]} numberOfLines={1}>
          {teacher.name}
        </Text>
        {booking ? <PeChip label="Booked" tone="success" /> : null}
      </View>
      {teacher.subjects ? (
        <Text style={Type.meta} color={Palette.text.secondary} numberOfLines={2}>
          {teacher.subjects}
        </Text>
      ) : null}
      {teacher.room ? <MetaItem Icon={DoorIcon} text={`Room ${teacher.room}`} /> : null}

      {teacher.slots.length ? (
        <View style={styles.slots}>
          {teacher.slots.map((slot) => (
            <SlotChip
              key={slot.slotId}
              slot={slot}
              booked={isBookedSlot(slot, booking)}
              tappable={canBook && slot.available && !busy && (!booking || booking.canChange)}
              loading={busySlot === slot.slotId}
              onPress={() => onPickSlot(teacher, slot)}
            />
          ))}
        </View>
      ) : (
        <Text style={Type.meta} color={Palette.text.tertiary}>
          No times for this teacher.
        </Text>
      )}

      {booking ? (
        <View style={styles.myBooking}>
          <View style={styles.myBookingRow}>
            <CheckCircleIcon weight="fill" size={20} color={Palette.status.success.solid} />
            <View style={styles.flex}>
              <Text style={Type.itemTitle}>
                Your meeting: {booking.start} – {booking.end}
              </Text>
              <View style={styles.inline}>
                {online ? (
                  <VideoCameraIcon size={14} color={Palette.text.secondary} />
                ) : (
                  <UsersIcon size={14} color={Palette.text.secondary} />
                )}
                <Text style={Type.caption} color={Palette.text.secondary}>
                  {bookingModeLabel(booking.mode)}
                </Text>
              </View>
            </View>
          </View>
          {booking.teacherNote ? (
            <Text style={Type.meta} color={Palette.text.body}>
              Teacher&apos;s note: {booking.teacherNote}
            </Text>
          ) : null}
          {booking.onlineLink || booking.canChange ? (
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
              {booking.canChange ? (
                <View style={styles.flex}>
                  <FormButton
                    label={cancelling ? "Cancelling…" : "Cancel meeting"}
                    variant="outline"
                    color={Palette.status.danger.solid}
                    height={Size.outlineButton}
                    loading={cancelling}
                    disabled={busy && !cancelling}
                    onPress={() => onCancel(teacher, booking)}
                  />
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

function SlotChip({
  slot,
  booked,
  tappable,
  loading,
  onPress,
}: {
  slot: ParentsEveningSlotDto;
  booked: boolean;
  tappable: boolean;
  loading: boolean;
  onPress: () => void;
}) {
  const unavailable = !booked && !slot.available;
  const reason = booked ? "Your time" : unavailable ? unavailableLabel(slot.unavailable) : null;
  const textColor = booked
    ? Palette.text.onBrand
    : unavailable
      ? Palette.text.tertiary
      : tappable
        ? Palette.action.primary
        : Palette.text.secondary;

  return (
    <Pressable
      onPress={onPress}
      disabled={!tappable || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !tappable, selected: booked }}
      accessibilityLabel={[`${slot.start} to ${slot.end}`, reason ?? "Free"].join(", ")}
      style={({ pressed }) => [
        styles.slot,
        booked && styles.slotBooked,
        unavailable && styles.slotUnavailable,
        !booked && !unavailable && (tappable ? styles.slotFree : styles.slotIdle),
        pressed && tappable && styles.slotPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={booked ? Palette.text.onBrand : Palette.action.primary} />
      ) : (
        <>
          <Text
            style={[Type.chipSmall, unavailable && styles.struck]}
            color={textColor}
            numberOfLines={1}
          >
            {slot.start}
          </Text>
          {reason ? (
            <Text style={styles.slotReason} color={textColor} numberOfLines={2}>
              {reason}
            </Text>
          ) : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  body: {
    width: "100%",
    paddingTop: Spacing.form.bodyPadding,
    paddingHorizontal: Spacing.form.bodyPadding,
    paddingBottom: 32,
    gap: Spacing.form.bodyGap.detail,
  },
  summary: {
    gap: 8,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  modeBlock: {
    gap: Spacing.form.fieldGap,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 6,
  },
  teacherCard: {
    gap: 10,
  },
  slots: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  slot: {
    minWidth: 76,
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.iconTile,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  slotFree: {
    borderColor: Palette.action.primary,
    backgroundColor: Palette.surface.card,
  },
  slotIdle: {
    borderColor: Palette.border.default,
    backgroundColor: Palette.surface.card,
  },
  slotBooked: {
    borderColor: Palette.action.primary,
    backgroundColor: Palette.action.primary,
  },
  slotUnavailable: {
    borderColor: Palette.surface.subtle,
    backgroundColor: Palette.surface.subtle,
  },
  slotPressed: {
    backgroundColor: Palette.action.tint8,
  },
  struck: {
    textDecorationLine: "line-through",
  },
  slotReason: {
    ...Type.tiny,
    maxWidth: 96,
    textAlign: "center",
    marginTop: 1,
  },
  myBooking: {
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.border.divider,
    paddingTop: 10,
  },
  myBookingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
});
