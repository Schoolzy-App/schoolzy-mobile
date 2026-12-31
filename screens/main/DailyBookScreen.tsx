import { BookOpenTextIcon, CaretLeftIcon, CaretRightIcon, ChatCircleIcon } from "phosphor-react-native";
import React, { useCallback, useState } from "react";
import { I18nManager, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import type { ColorPalette } from "@/apps";
import { InfoHint, InfoNote } from "@/components/form/FormParts";
import { directionalAlign } from "@/components/report/ReportCard";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Opacity, Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStyles } from "@/hooks";
import { useDailyBook } from "@/hooks/queries/useDailyBook";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import { dailyBookStrings, formatDay, formatMonth, moodFace, moodLabel } from "@/i18n/dailyBook";
import type { RootStackScreenProps } from "@/navigation/types";
import type { DailyNoteRowDto } from "@/types/api";

type Props = RootStackScreenProps<"DailyBook">;

/** Server text keeps its own direction in an LTR layout (Arabic notes). */
const serverAlign = (text?: string | null) =>
  I18nManager.isRTL || !text ? null : directionalAlign(text);

/**
 * One child's daily book: the school's notes, a month at a time, newest day
 * first. A dot marks a note the parent hasn't opened, or one the school
 * replied to since.
 */
export default function DailyBookScreen({ navigation, route }: Props) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = dailyBookStrings();
  const { studentSeasonId, studentName } = route.params;

  // null = the newest month with notes (the server picks it).
  const [month, setMonth] = useState<string | null>(null);
  const { data, isLoading, error, refetch, isRefetching } = useDailyBook(studentSeasonId, month);
  useRefetchOnRefocus(refetch);

  const months = data?.months ?? [];
  const shown = data?.month ?? null;
  const index = shown ? months.indexOf(shown) : -1;
  const older = index >= 0 && index < months.length - 1 ? months[index + 1] : null;
  const newer = index > 0 ? months[index - 1] : null;

  const open = useCallback(
    (note: DailyNoteRowDto) =>
      navigation.navigate("DailyNote", { studentSeasonId, noteId: note.id, studentName }),
    [navigation, studentSeasonId, studentName],
  );

  // In RTL the "older" arrow points the other way.
  const OlderIcon = I18nManager.isRTL ? CaretRightIcon : CaretLeftIcon;
  const NewerIcon = I18nManager.isRTL ? CaretLeftIcon : CaretRightIcon;

  return (
    <ScreenTemplate
      scrollHeader
      headerStyle={styles.header}
      title={
        <Text style={Type.headerTitleModule} color={Palette.text.onBrand} numberOfLines={1}>
          {s.title}
        </Text>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetch}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {data ? (
            months.length === 0 ? (
              <ScheduleEmpty Icon={BookOpenTextIcon} title={s.emptyTitle} hint={s.emptyBody} />
            ) : (
              <>
                {error ? <InfoHint text={s.refreshFailed} /> : null}
                {!data.enabled ? <InfoNote text={s.offNote} /> : null}

                <View style={[styles.card, styles.monthBar]}>
                  <Pressable
                    onPress={() => older && setMonth(older)}
                    disabled={!older}
                    accessibilityRole="button"
                    accessibilityLabel={s.older}
                    hitSlop={8}
                    style={({ pressed }) => [styles.arrow, !older && styles.disabled, pressed && styles.pressed]}
                  >
                    <OlderIcon size={18} weight="bold" color={colors.primary} />
                  </Pressable>
                  <View style={styles.monthText}>
                    <Text style={Type.cardHeading}>{formatMonth(shown)}</Text>
                    {data.unreadCount > 0 ? (
                      <Text style={Type.caption} color={Palette.status.danger.fg}>
                        {s.unreadCount(data.unreadCount)}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() => newer && setMonth(newer)}
                    disabled={!newer}
                    accessibilityRole="button"
                    accessibilityLabel={s.newer}
                    hitSlop={8}
                    style={({ pressed }) => [styles.arrow, !newer && styles.disabled, pressed && styles.pressed]}
                  >
                    <NewerIcon size={18} weight="bold" color={colors.primary} />
                  </Pressable>
                </View>

                {data.notes.length ? (
                  <View style={[styles.card, styles.list]}>
                    {data.notes.map((note, i) => (
                      <NoteRow key={note.id} note={note} divided={i > 0} onPress={open} />
                    ))}
                  </View>
                ) : (
                  <Text style={Type.meta} color={Palette.text.tertiary}>
                    {s.noNotesMonth}
                  </Text>
                )}
              </>
            )
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function NoteRow({
  note,
  divided,
  onPress,
}: {
  note: DailyNoteRowDto;
  divided: boolean;
  onPress: (note: DailyNoteRowDto) => void;
}) {
  const styles = useStyles(createStyles);
  const s = dailyBookStrings();
  const face = moodFace(note.mood);

  return (
    <Pressable
      onPress={() => onPress(note)}
      accessibilityRole="button"
      accessibilityLabel={[formatDay(note.date), moodLabel(note.mood), note.isUnread ? s.unread : ""]
        .filter(Boolean)
        .join(", ")}
      style={({ pressed }) => [styles.row, divided && styles.divided, pressed && styles.pressed]}
    >
      <View style={styles.face}>
        <Text style={styles.faceText}>{face || "·"}</Text>
      </View>
      <View style={styles.rowText}>
        <View style={styles.rowTop}>
          <Text style={[Type.cardHeading, styles.flex]} numberOfLines={1}>
            {formatDay(note.date)}
          </Text>
          {note.isUnread ? <View style={styles.dot} accessibilityLabel={s.unread} /> : null}
        </View>
        <Text style={[Type.meta, serverAlign(note.preview)]} color={Palette.text.secondary} numberOfLines={2}>
          {note.preview}
        </Text>
        {note.replies > 0 ? (
          <View style={styles.replies}>
            <ChatCircleIcon size={13} color={Palette.text.tertiary} />
            <Text style={Type.caption} color={Palette.text.tertiary}>
              {s.replyCount(note.replies)}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const createStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    header: {
      borderBottomLeftRadius: Radius.header,
      borderBottomRightRadius: Radius.header,
    },
    body: {
      width: "100%",
      paddingHorizontal: Spacing.screenX,
      paddingTop: Spacing.contentTop.modules,
      paddingBottom: Spacing.bottomInset.modulesScroll,
      gap: 12,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.card,
    },
    monthBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      paddingVertical: 8,
    },
    monthText: { flex: 1, alignItems: "center", gap: 2 },
    arrow: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: Palette.surface.subtle,
    },
    disabled: { opacity: 0.35 },
    pressed: { opacity: Opacity.pressed },
    list: { paddingHorizontal: 14 },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingVertical: 12,
    },
    divided: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: Palette.border.default,
    },
    face: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: Palette.module.inclusion.tint,
    },
    faceText: { fontSize: 22, lineHeight: 28 },
    rowText: { flex: 1, gap: 3 },
    rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
    dot: {
      width: 9,
      height: 9,
      borderRadius: 4.5,
      backgroundColor: Palette.nav.badge,
    },
    replies: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  });
