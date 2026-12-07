import {
  CalendarPlusIcon,
  CaretRightIcon,
  ChatCircleTextIcon,
  HandHeartIcon,
  MapPinIcon,
  NoteIcon,
} from "phosphor-react-native";
import React, { memo, useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  CounsellorStatusPill,
  MetaItem,
  counsellorStyles,
} from "@/components/counsellor/CounsellorParts";
import FilterChips from "@/components/FilterChips";
import { InfoHint } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Size, Spacing, Type } from "@/constants/tokens";
import { useCounsellorAppointments, useParentDashboard } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { RootStackScreenProps } from "@/navigation/types";
import { counsellorAppointmentWhen } from "@/services/mappers";
import type { CounsellorAppointmentDto } from "@/types/api";

type Props = RootStackScreenProps<"CounsellorAppointments">;

/** The counsellor appointments this parent booked for one child. */
export default function CounsellorAppointmentsScreen({ navigation, route }: Props) {
  // The child switcher uses the dashboard's children: they carry the Student
  // id this endpoint takes (not the student-season id).
  const { data: dashboard, isLoading: childrenLoading } = useParentDashboard();
  const children = dashboard?.children ?? [];

  const [picked, setPicked] = useState<number | undefined>(route.params?.studentId);
  const studentId = picked ?? children[0]?.studentId;
  const child = children.find((c) => c.studentId === studentId);

  const { data, isLoading, error, refetch } = useCounsellorAppointments(studentId);
  // Back from booking or cancelling: the list must show it.
  useRefetchOnRefocus(refetch);

  const openAppointment = useCallback(
    (item: CounsellorAppointmentDto) =>
      navigation.navigate("CounsellorAppointmentDetail", {
        studentId: item.studentId || (studentId as number),
        appointmentId: item.id,
      }),
    [navigation, studentId],
  );

  const openBook = useCallback(() => {
    if (studentId) navigation.navigate("CounsellorBook", { studentId });
  }, [navigation, studentId]);

  const items = data ?? [];
  const isEmpty = !isLoading && !!data && items.length === 0;
  const noChildren = !childrenLoading && !!dashboard && children.length === 0 && !studentId;

  return (
    <ScreenTemplate
      variant="form"
      title="Counsellor"
      headerStyle={styles.header}
      bottomContent={
        studentId ? (
          <FormButton
            label="Book an appointment"
            Icon={CalendarPlusIcon}
            onPress={openBook}
          />
        ) : undefined
      }
    >
      <View style={styles.body}>
        {children.length > 1 ? (
          <FilterChips
            options={children.map((c) => ({ value: String(c.studentId), label: c.name }))}
            value={String(studentId)}
            onChange={(value) => setPicked(Number(value))}
            accent={Palette.action.primary}
          />
        ) : null}

        {noChildren ? (
          <EmptyCard
            title="No children found"
            body="Counsellor appointments are booked for one of your children."
          />
        ) : (
          <QueryState
            isLoading={isLoading || (!studentId && childrenLoading)}
            error={data ? null : error}
            onRetry={refetch}
          >
            {error && data ? (
              <InfoHint text="Couldn't refresh. Showing the last loaded appointments." />
            ) : null}
            {isEmpty ? (
              <EmptyCard
                title="No appointments yet"
                body={`Book a private time with the school counsellor${
                  child ? ` for ${child.name}` : ""
                }. Choose a counsellor, then a free day and time.`}
              />
            ) : (
              items.map((item) => (
                <AppointmentCard key={item.id} item={item} onPress={openAppointment} />
              ))
            )}
          </QueryState>
        )}
      </View>
    </ScreenTemplate>
  );
}

function EmptyCard({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <HandHeartIcon size={30} color={Palette.action.primary} />
      </View>
      <Text style={Type.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody} color={Palette.text.secondary}>
        {body}
      </Text>
    </View>
  );
}

const AppointmentCard = memo(function AppointmentCard({
  item,
  onPress,
}: {
  item: CounsellorAppointmentDto;
  onPress: (item: CounsellorAppointmentDto) => void;
}) {
  const when = counsellorAppointmentWhen(item);
  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`Counsellor appointment, ${when}`}
      style={({ pressed }) => [counsellorStyles.card, pressed && styles.pressed]}
    >
      <View style={counsellorStyles.cardTop}>
        <View style={styles.flex}>
          <Text style={Type.cardTitle} numberOfLines={1}>
            {when}
          </Text>
          {item.studentName ? (
            <Text style={Type.caption} color={Palette.text.secondary} numberOfLines={1}>
              {item.studentName}
            </Text>
          ) : null}
        </View>
        <CounsellorStatusPill status={item.status} />
        <CaretRightIcon weight="bold" size={14} color={Palette.text.chevron} style={styles.caret} />
      </View>

      {item.location || item.reason ? (
        <View style={counsellorStyles.meta}>
          {item.location ? <MetaItem Icon={MapPinIcon} text={item.location} /> : null}
          {item.reason ? <MetaItem Icon={NoteIcon} text={item.reason} /> : null}
        </View>
      ) : null}

      {item.responseNote ? (
        <View style={styles.note}>
          <ChatCircleTextIcon size={16} color={Palette.text.secondary} />
          <View style={styles.flex}>
            <Text style={Type.fieldLabel}>From the counsellor</Text>
            <Text style={styles.noteText}>{item.responseNote}</Text>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  body: {
    width: "100%",
    padding: Spacing.form.bodyPadding,
    gap: Spacing.form.bodyGap.list,
  },
  pressed: {
    opacity: 0.85,
  },
  caret: {
    marginTop: 5,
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
  emptyCard: {
    alignItems: "center",
    gap: 12,
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    paddingVertical: 40,
    paddingHorizontal: 22,
  },
  emptyIcon: {
    width: Size.emptyIconCircle,
    height: Size.emptyIconCircle,
    borderRadius: Size.emptyIconCircle / 2,
    backgroundColor: Palette.action.tint8,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBody: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
});
