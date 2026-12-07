import { CalendarCheckIcon, ClockIcon, MapPinIcon, StudentIcon } from "phosphor-react-native";
import React, { useCallback, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import {
  MetaItem,
  confirm,
  counsellorErrorMessage,
  counsellorStyles,
  isSlotTakenError,
} from "@/components/counsellor/CounsellorParts";
import FilterChips from "@/components/FilterChips";
import { Field, InfoHint, InfoNote, RadioCard, TextField } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Spacing, Type } from "@/constants/tokens";
import {
  useBookCounsellorAppointment,
  useCounsellorSlots,
  useCounsellors,
  useParentDashboard,
} from "@/hooks";
import type { RootStackScreenProps } from "@/navigation/types";
import { counsellorDayLabel } from "@/services/mappers";
import type { CounsellorDto } from "@/types/api";

type Props = RootStackScreenProps<"CounsellorBook">;

const REASON_MAX_LENGTH = 500;

const counsellorDescription = (c: CounsellorDto) =>
  [`${c.slotMinutes} min`, c.location].filter(Boolean).join(" · ");

/**
 * Book a counsellor appointment for one child: counsellor → day → time →
 * optional reason → confirm. The booking is confirmed straight away.
 */
export default function CounsellorBookScreen({ navigation, route }: Props) {
  const { studentId } = route.params;

  const { data: dashboard } = useParentDashboard();
  const childName = dashboard?.children.find((c) => c.studentId === studentId)?.name;

  const counsellors = useCounsellors(studentId);
  const list = useMemo(() => counsellors.data ?? [], [counsellors.data]);

  const [pickedCounsellor, setPickedCounsellor] = useState<number | undefined>();
  // One counsellor: nothing to choose.
  const counsellorId = pickedCounsellor ?? (list.length === 1 ? list[0].id : undefined);
  const counsellor = list.find((c) => c.id === counsellorId);

  const slots = useCounsellorSlots(studentId, counsellorId);
  const days = useMemo(() => slots.data?.days ?? [], [slots.data?.days]);

  const [pickedDay, setPickedDay] = useState<string | undefined>();
  const [pickedTime, setPickedTime] = useState<string | undefined>();
  // A refetch can drop the picked day or time (just taken): fall back.
  const day = days.find((d) => d.date === pickedDay) ?? days[0];
  const time = day && pickedTime && day.times.includes(pickedTime) ? pickedTime : undefined;

  const [reason, setReason] = useState("");

  const book = useBookCounsellorAppointment();

  const chooseCounsellor = useCallback((id: number) => {
    setPickedCounsellor(id);
    setPickedDay(undefined);
    setPickedTime(undefined);
  }, []);

  const chooseDay = useCallback((date: string) => {
    setPickedDay(date);
    setPickedTime(undefined);
  }, []);

  const submit = useCallback(() => {
    if (!counsellor || !day || !time || book.isPending) return;
    const trimmed = reason.trim();
    confirm({
      title: "Book this time?",
      message: [
        `${counsellor.name}`,
        `${counsellorDayLabel(day.date)} · ${time} (${counsellor.slotMinutes} min)`,
        childName ? `For ${childName}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      confirmText: "Book",
      onConfirm: () =>
        book.mutate(
          {
            studentId,
            counsellorId: counsellor.id,
            start: `${day.date}T${time}`,
            reason: trimmed || null,
          },
          {
            onSuccess: ({ id }) =>
              navigation.replace("CounsellorAppointmentDetail", {
                studentId,
                appointmentId: id,
              }),
            onError: (err) => {
              if (isSlotTakenError(err)) {
                // The mutation invalidates every counsellor query when it
                // settles, so the free times are already being refreshed.
                setPickedTime(undefined);
                Alert.alert(
                  "That time was just taken",
                  "Someone else booked it a moment ago. The free times have been refreshed, so please pick another.",
                );
                return;
              }
              Alert.alert(
                "Couldn't book",
                counsellorErrorMessage(err, "Could not book this time. Please try again."),
              );
            },
          },
        ),
    });
  }, [book, childName, counsellor, day, navigation, reason, studentId, time]);

  return (
    <ScreenTemplate
      variant="form"
      title="Book an appointment"
      headerStyle={styles.header}
      bottomContent={
        <FormButton
          label={book.isPending ? "Booking…" : "Confirm booking"}
          Icon={CalendarCheckIcon}
          loading={book.isPending}
          disabled={!time}
          onPress={submit}
        />
      }
    >
      <View style={styles.body}>
        {childName ? (
          <View style={[counsellorStyles.card, styles.summary]}>
            <MetaItem Icon={StudentIcon} text={childName} />
          </View>
        ) : null}

        <QueryState
          isLoading={counsellors.isLoading}
          error={counsellors.data ? null : counsellors.error}
          onRetry={counsellors.refetch}
        >
          {list.length === 0 ? (
            <View style={[counsellorStyles.card, styles.empty]}>
              <Text style={Type.cardHeading}>No counsellors to book</Text>
              <Text style={styles.centerText} color={Palette.text.secondary}>
                The school hasn&apos;t published any counsellor hours yet. Please check
                again later.
              </Text>
            </View>
          ) : (
            <>
              <Field label="Counsellor">
                <View style={styles.options}>
                  {list.map((c) => (
                    <RadioCard
                      key={c.id}
                      title={c.name}
                      description={counsellorDescription(c)}
                      selected={c.id === counsellorId}
                      onPress={() => chooseCounsellor(c.id)}
                    />
                  ))}
                </View>
              </Field>

              {counsellorId ? (
                <QueryState
                  isLoading={slots.isLoading}
                  error={slots.data ? null : slots.error}
                  onRetry={slots.refetch}
                >
                  {slots.error && slots.data ? (
                    <InfoHint text="Couldn't refresh. Showing the last loaded times." />
                  ) : null}
                  {days.length === 0 ? (
                    <InfoNote
                      text={`${counsellor?.name ?? "This counsellor"} has no free times in the next four weeks.`}
                    />
                  ) : (
                    <>
                      <Field label="Day">
                        <FilterChips
                          options={days.map((d) => ({
                            value: d.date,
                            label: counsellorDayLabel(d.date),
                          }))}
                          value={day?.date ?? ""}
                          onChange={chooseDay}
                          size="sm"
                          accent={Palette.action.primary}
                        />
                      </Field>

                      <Field label="Time">
                        <View style={styles.times}>
                          {(day?.times ?? []).map((t) => (
                            <TimeChip
                              key={t}
                              time={t}
                              selected={t === time}
                              disabled={book.isPending}
                              onPress={() => setPickedTime(t)}
                            />
                          ))}
                        </View>
                      </Field>

                      {counsellor?.location ? (
                        <MetaItem Icon={MapPinIcon} text={counsellor.location} />
                      ) : null}
                      {time && counsellor && day ? (
                        <MetaItem
                          Icon={ClockIcon}
                          text={`${counsellorDayLabel(day.date)} · ${time} · ${counsellor.slotMinutes} min`}
                        />
                      ) : null}
                    </>
                  )}
                </QueryState>
              ) : null}

              <Field label="Reason" hint={`Optional · ${reason.length}/${REASON_MAX_LENGTH}`}>
                <TextField
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Anything the counsellor should know beforehand"
                  maxLength={REASON_MAX_LENGTH}
                  multilineArea
                />
              </Field>
            </>
          )}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function TimeChip({
  time,
  selected,
  disabled,
  onPress,
}: {
  time: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={time}
      style={({ pressed }) => [
        styles.time,
        selected ? styles.timeSelected : styles.timeFree,
        pressed && !selected && styles.timePressed,
      ]}
    >
      <Text
        style={Type.chipSmall}
        color={selected ? Palette.text.onBrand : Palette.action.primary}
      >
        {time}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  body: {
    width: "100%",
    paddingTop: Spacing.form.bodyPadding,
    paddingHorizontal: Spacing.form.bodyPadding,
    paddingBottom: 32,
    gap: Spacing.form.bodyGap.form,
  },
  summary: {
    gap: 6,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 6,
  },
  centerText: {
    ...Type.meta,
    textAlign: "center",
  },
  options: {
    gap: 10,
  },
  times: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  time: {
    minWidth: 76,
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.iconTile,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  timeFree: {
    borderColor: Palette.action.primary,
    backgroundColor: Palette.surface.card,
  },
  timeSelected: {
    borderColor: Palette.action.primary,
    backgroundColor: Palette.action.primary,
  },
  timePressed: {
    backgroundColor: Palette.action.tint8,
  },
});
