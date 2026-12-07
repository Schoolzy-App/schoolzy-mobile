import { CaretRightIcon, HouseLineIcon } from "phosphor-react-native";
import React, { memo, useCallback } from "react";
import { I18nManager, Pressable, StyleSheet, View } from "react-native";

import { InfoHint, InfoNote } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import {
  HomeLocationStateChip,
  homeLocationState,
  type HomeLocationState,
} from "@/components/homeLocation/HomeLocationParts";
import { S, formatHomeDate, writingDirection } from "@/components/homeLocation/strings";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Size, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useHomeLocation } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { RootStackScreenProps } from "@/navigation/types";
import type { HomeLocationStudentDto } from "@/types/api";

type Props = RootStackScreenProps<"HomeLocation">;

/**
 * Home location (bus tracking, step 1): one card per child with the state of
 * its pin. The parent places the pin once; afterwards a move is a change
 * request the school approves on the web.
 */
export default function HomeLocationScreen({ navigation }: Props) {
  const { data, isLoading, error, refetch } = useHomeLocation();
  const { colors } = useTheme();

  // The school decides on the web: pick up a decision when the parent comes back.
  useRefetchOnRefocus(refetch);

  const open = useCallback(
    (student: HomeLocationStudentDto) =>
      navigation.navigate("HomeLocationDetails", { studentId: student.studentId }),
    [navigation],
  );

  const setPin = useCallback(
    (student: HomeLocationStudentDto) =>
      navigation.navigate("HomeLocationPicker", {
        studentId: student.studentId,
        mode: "set",
      }),
    [navigation],
  );

  const students = data?.students ?? [];
  const blockingError = data ? null : error;

  return (
    <ScreenTemplate variant="form" title={S.title} headerStyle={styles.header}>
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={blockingError} onRetry={refetch}>
          {error && data ? <InfoHint text={S.refreshError} /> : null}
          <InfoNote text={S.intro} />
          {data && students.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={[styles.emptyIcon, { backgroundColor: `${colors.primary}14` }]}>
                <HouseLineIcon size={30} color={colors.primary} />
              </View>
              <Text style={[Type.body, styles.center]} color={Palette.text.secondary}>
                {S.empty}
              </Text>
            </View>
          ) : null}
          {students.map((student, index) => (
            <StudentCard
              key={student.studentId}
              student={student}
              index={index}
              color={colors.primary}
              onOpen={open}
              onSet={setPin}
            />
          ))}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

/** The line under the name, per state. */
function subtitle(student: HomeLocationStudentDto, state: HomeLocationState): string | null {
  const request = student.latestRequest;
  switch (state) {
    case "notSet":
      return null;
    case "pending":
      return request ? S.requestedOn(formatHomeDate(request.requestedAtUtc)) : null;
    case "rejected":
      return request?.rejectReason
        ? `${S.rejectReason}: ${request.rejectReason}`
        : request?.decidedAtUtc
          ? S.decidedOn(formatHomeDate(request.decidedAtUtc))
          : null;
    default:
      return student.location ? S.setOn(formatHomeDate(student.location.setAtUtc)) : null;
  }
}

const StudentCard = memo(function StudentCard({
  student,
  index,
  color,
  onOpen,
  onSet,
}: {
  student: HomeLocationStudentDto;
  index: number;
  color: string;
  onOpen: (student: HomeLocationStudentDto) => void;
  onSet: (student: HomeLocationStudentDto) => void;
}) {
  const state = homeLocationState(student);
  const line = subtitle(student, state);
  const avatar = Palette.avatar.children[index % Palette.avatar.children.length];

  return (
    <Pressable
      onPress={() => onOpen(student)}
      accessibilityRole="button"
      accessibilityLabel={[student.name, student.className, line].filter(Boolean).join(", ")}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardTop}>
        <View style={[styles.avatar, { backgroundColor: avatar }]}>
          <Text style={styles.initial} color={Palette.text.onBrand}>
            {student.name.trim().charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.flex}>
          <Text style={[Type.cardTitle, { writingDirection }]} numberOfLines={1}>
            {student.name}
          </Text>
          {student.className ? (
            <Text style={Type.meta} color={Palette.text.secondary} numberOfLines={1}>
              {student.className}
            </Text>
          ) : null}
        </View>
        <CaretRightIcon
          weight="bold"
          size={14}
          color={Palette.text.chevron}
          style={I18nManager.isRTL ? styles.flip : undefined}
        />
      </View>

      <View style={styles.stateRow}>
        <HomeLocationStateChip state={state} />
        {line ? (
          <Text
            style={[Type.caption, styles.flex, { writingDirection }]}
            color={state === "rejected" ? Palette.status.danger.fg : Palette.text.tertiary}
            numberOfLines={2}
          >
            {line}
          </Text>
        ) : null}
      </View>

      {student.canSetDirectly ? (
        <FormButton
          label={S.setLocation}
          Icon={HouseLineIcon}
          color={color}
          height={44}
          onPress={() => onSet(student)}
        />
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  center: {
    textAlign: "center",
  },
  flip: {
    transform: [{ scaleX: -1 }],
  },
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  body: {
    width: "100%",
    padding: Spacing.form.bodyPadding,
    gap: Spacing.form.bodyGap.list,
  },
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  cardPressed: {
    backgroundColor: Palette.surface.pressedRow,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: Size.avatar.picker,
    height: Size.avatar.picker,
    borderRadius: Size.avatar.picker / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 20,
  },
  stateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
    alignItems: "center",
    justifyContent: "center",
  },
});
