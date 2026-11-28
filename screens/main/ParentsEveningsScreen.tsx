import {
  CalendarBlankIcon,
  CalendarCheckIcon,
  CaretRightIcon,
  ChalkboardTeacherIcon,
  ClockIcon,
  MapPinIcon,
  UsersIcon,
  VideoCameraIcon,
} from "phosphor-react-native";
import React, { memo, useCallback } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { InfoHint } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import {
  MetaItem,
  PeChip,
  peStyles,
} from "@/components/parentsEvening/ParentsEveningParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Size, Spacing, Type } from "@/constants/tokens";
import { useParentsEvenings } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { RootStackScreenProps } from "@/navigation/types";
import {
  bookingStateInfo,
  eveningDateLabel,
  eveningModeLabel,
} from "@/services/mappers";
import {
  EveningMode,
  type ParentsEveningChildDto,
  type ParentsEveningDto,
} from "@/types/api";

type Props = RootStackScreenProps<"ParentsEvenings">;

/** Parents' Evening list: one card per evening, one row per child. */
export default function ParentsEveningsScreen({ navigation }: Props) {
  const { data, isLoading, error, refetch } = useParentsEvenings();
  // Back from booking: "booked x / y" must reflect what was just done.
  useRefetchOnRefocus(refetch);

  const openChild = useCallback(
    (evening: ParentsEveningDto, child: ParentsEveningChildDto) =>
      navigation.navigate("ParentsEveningTeachers", {
        eveningId: evening.id,
        studentId: child.studentId,
      }),
    [navigation],
  );

  const openBookings = useCallback(
    () => navigation.navigate("ParentsEveningBookings"),
    [navigation],
  );

  const evenings = data ?? [];
  const isEmpty = !isLoading && !!data && evenings.length === 0;

  return (
    <ScreenTemplate
      variant="form"
      title="Parents' Evening"
      headerStyle={styles.header}
      bottomContent={
        <FormButton
          label="My bookings"
          Icon={CalendarCheckIcon}
          variant={isEmpty ? "outline" : "primary"}
          onPress={openBookings}
        />
      }
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {error && data ? (
            <InfoHint text="Couldn't refresh. Showing the last loaded evenings." />
          ) : null}
          {isEmpty ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <ChalkboardTeacherIcon size={30} color={Palette.action.primary} />
              </View>
              <Text style={Type.emptyTitle}>No parents&apos; evenings</Text>
              <Text style={styles.emptyBody} color={Palette.text.secondary}>
                When the school sets up a parents&apos; evening for your children&apos;s
                classes, you can book a time with each teacher here.
              </Text>
            </View>
          ) : (
            evenings.map((evening) => (
              <EveningCard key={evening.id} evening={evening} onOpenChild={openChild} />
            ))
          )}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

const EveningCard = memo(function EveningCard({
  evening,
  onOpenChild,
}: {
  evening: ParentsEveningDto;
  onOpenChild: (evening: ParentsEveningDto, child: ParentsEveningChildDto) => void;
}) {
  const state = bookingStateInfo(
    evening.bookingState,
    evening.bookingOpensAt,
    evening.bookingClosesAt,
  );
  const open = evening.bookingState === "Open";

  return (
    <View style={[peStyles.card, styles.card]}>
      <View style={styles.cardTop}>
        <Text style={[Type.cardTitle, styles.flex]} numberOfLines={2}>
          {evening.title}
        </Text>
        <PeChip label={state.label} tone={state.tone} />
      </View>
      {evening.description ? (
        <Text style={Type.meta} color={Palette.text.body}>
          {evening.description}
        </Text>
      ) : null}

      <View style={peStyles.meta}>
        <MetaItem Icon={CalendarBlankIcon} text={eveningDateLabel(evening.eventDate)} />
        <MetaItem Icon={ClockIcon} text={`${evening.startTime} – ${evening.endTime}`} />
        <MetaItem
          Icon={evening.mode === EveningMode.Online ? VideoCameraIcon : UsersIcon}
          text={eveningModeLabel(evening.mode)}
        />
        {evening.location ? <MetaItem Icon={MapPinIcon} text={evening.location} /> : null}
      </View>
      <Text style={Type.caption} color={Palette.text.tertiary}>
        {state.detail}
      </Text>

      <View style={styles.children}>
        {evening.children.map((child, index) => (
          <Pressable
            key={child.studentId}
            onPress={() => onOpenChild(evening, child)}
            accessibilityRole="button"
            accessibilityLabel={`${child.name}, booked ${child.bookedCount} of ${child.teacherCount}, ${open ? "Book" : "View"}`}
            style={({ pressed }) => [
              styles.childRow,
              index > 0 && styles.childDivider,
              pressed && styles.childPressed,
            ]}
          >
            <View style={styles.flex}>
              <Text style={Type.itemTitle} numberOfLines={1}>
                {child.name}
              </Text>
              <Text style={Type.caption} color={Palette.text.secondary} numberOfLines={1}>
                {[child.className, `Booked ${child.bookedCount} / ${child.teacherCount}`]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
            <View
              style={[
                styles.childButton,
                open ? styles.childButtonOpen : styles.childButtonView,
              ]}
            >
              <Text
                style={Type.buttonSmall}
                color={open ? Palette.text.onBrand : Palette.action.primary}
              >
                {open ? "Book" : "View"}
              </Text>
              <CaretRightIcon
                weight="bold"
                size={12}
                color={open ? Palette.text.onBrand : Palette.action.primary}
              />
            </View>
          </Pressable>
        ))}
      </View>
    </View>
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
  card: {
    gap: 10,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  children: {
    marginTop: 2,
    borderRadius: Radius.iconTile,
    backgroundColor: Palette.surface.subtle,
    overflow: "hidden",
  },
  childRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  childDivider: {
    borderTopWidth: 1,
    borderTopColor: Palette.border.divider,
  },
  childPressed: {
    backgroundColor: Palette.surface.pressedRow,
  },
  childButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: Size.actionButton.height,
    paddingHorizontal: Size.actionButton.paddingX,
    borderRadius: Size.actionButton.height / 2,
  },
  childButtonOpen: {
    backgroundColor: Palette.action.primary,
  },
  childButtonView: {
    borderWidth: 1,
    borderColor: Palette.action.primary,
    backgroundColor: Palette.surface.card,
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
