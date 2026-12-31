import { PaperPlaneTiltIcon } from "phosphor-react-native";
import React, { useState } from "react";
import { I18nManager, Pressable, RefreshControl, StyleSheet, TextInput, View } from "react-native";

import type { ColorPalette } from "@/apps";
import { directionalAlign } from "@/components/report/ReportCard";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStyles } from "@/hooks";
import { useDailyBookReply, useDailyNote } from "@/hooks/queries/useDailyBook";
import {
  dailyBookStrings,
  formatDay,
  formatSentAt,
  mealLabel,
  moodFace,
  moodLabel,
  toiletLabel,
} from "@/i18n/dailyBook";
import type { RootStackScreenProps } from "@/navigation/types";
import { DAILY_BOOK_MAX_REPLY_LENGTH } from "@/services/api/dailyBook";
import type { DailyNoteDto, DailyNoteReplyDto } from "@/types/api";

type Props = RootStackScreenProps<"DailyNote">;

/** Server text keeps its own direction in an LTR layout (Arabic notes). */
const serverAlign = (text?: string | null) =>
  I18nManager.isRTL || !text ? null : directionalAlign(text);

/**
 * One day's note: only the parts the teacher filled in, then the replies and a
 * box to answer. Opening it tells the school the parent read it.
 */
export default function DailyNoteScreen({ route }: Props) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = dailyBookStrings();
  const { studentSeasonId, noteId } = route.params;

  const { data, isLoading, error, refetch, isRefetching } = useDailyNote(studentSeasonId, noteId);
  const reply = useDailyBookReply(studentSeasonId, noteId);
  const [text, setText] = useState("");
  const canSend = text.trim().length > 0 && !reply.isPending;

  const send = () => {
    if (!canSend) return;
    reply.mutate(text.trim(), { onSuccess: () => setText("") });
  };

  return (
    <ScreenTemplate
      scrollHeader
      headerStyle={styles.header}
      title={
        <Text style={Type.headerTitleModule} color={Palette.text.onBrand} numberOfLines={1}>
          {data ? formatDay(data.date) : s.title}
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
      bottomContent={
        data ? (
          <View style={styles.footer}>
            {reply.error ? (
              <Text style={styles.sendError} color={Palette.status.danger.fg}>
                {reply.error.message || s.sendFailed}
              </Text>
            ) : null}
            <View style={styles.composer}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={s.replyPlaceholder}
                placeholderTextColor={Palette.text.tertiary}
                maxLength={DAILY_BOOK_MAX_REPLY_LENGTH}
                multiline
                style={styles.input}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={s.send}
                disabled={!canSend}
                onPress={send}
                style={[styles.send, !canSend && styles.sendDisabled]}
              >
                <PaperPlaneTiltIcon
                  size={20}
                  weight="fill"
                  color={Palette.text.onBrand}
                  style={I18nManager.isRTL ? styles.flip : undefined}
                />
              </Pressable>
            </View>
          </View>
        ) : undefined
      }
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {data ? (
            <>
              <NoteCard note={data} />
              <Replies replies={data.replies} />
            </>
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function NoteCard({ note }: { note: DailyNoteDto }) {
  const styles = useStyles(createStyles);
  const s = dailyBookStrings();
  const face = moodFace(note.mood);
  const meals = [
    note.breakfast ? [s.breakfast, mealLabel(note.breakfast)] : null,
    note.lunch ? [s.lunch, mealLabel(note.lunch)] : null,
  ].filter((pair): pair is string[] => pair !== null);
  const toilet = note.toileting
    ? [toiletLabel(note.toileting), note.toiletingNote].filter(Boolean).join(" — ")
    : "";

  return (
    <View style={[styles.card, styles.details]}>
      {face ? (
        <View style={styles.moodRow}>
          <Text style={styles.moodFace}>{face}</Text>
          <View>
            <Text style={Type.caption} color={Palette.text.tertiary}>
              {s.mood}
            </Text>
            <Text style={Type.cardHeading}>{moodLabel(note.mood)}</Text>
          </View>
        </View>
      ) : null}

      <Section title={s.day}>
        <Text style={[styles.bodyText, serverAlign(note.dayText)]}>{note.dayText}</Text>
      </Section>

      {meals.length || toilet ? (
        <View style={styles.pairs}>
          {meals.map(([name, value]) => (
            <Pair key={name} name={name} value={value} />
          ))}
          {toilet ? <Pair name={s.toilet} value={toilet} /> : null}
        </View>
      ) : null}

      {note.homePractice ? (
        <Section title={s.practice}>
          <Text style={[styles.bodyText, serverAlign(note.homePractice)]}>{note.homePractice}</Text>
        </Section>
      ) : null}

      {note.answers.length ? (
        <View style={styles.pairs}>
          {note.answers.map((answer) => (
            <Pair
              key={answer.question}
              name={answer.question}
              value={answer.answer == null ? "—" : answer.answer ? s.yes : s.no}
            />
          ))}
        </View>
      ) : null}

      <Text style={Type.caption} color={Palette.text.tertiary}>
        {s.sentBy(note.teacherName ?? "", formatSentAt(note.sentAtUtc))}
      </Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.section}>
      <Text style={Type.caption} color={Palette.module.inclusion.solid}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Pair({ name, value }: { name: string; value: string }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.pair}>
      <Text style={[Type.meta, styles.flex, serverAlign(name)]} color={Palette.text.secondary}>
        {name}
      </Text>
      <Text style={Type.cardHeading}>{value}</Text>
    </View>
  );
}

function Replies({ replies }: { replies: DailyNoteReplyDto[] }) {
  const styles = useStyles(createStyles);
  const s = dailyBookStrings();

  return (
    <View style={styles.thread}>
      <Text style={Type.cardHeading}>{s.replies}</Text>
      {replies.length ? (
        replies.map((r) => (
          <View key={r.id} style={[styles.bubble, r.fromParent ? styles.mine : styles.theirs]}>
            <View style={styles.bubbleTop}>
              <Text
                style={styles.sender}
                color={r.fromParent ? Palette.text.onBrand : Palette.action.primary}
              >
                {r.fromParent ? s.you : r.userName || s.school}
              </Text>
              {r.isNew ? (
                <Text style={styles.newTag} color={Palette.status.danger.fg}>
                  {s.newReply}
                </Text>
              ) : null}
            </View>
            <Text
              style={[styles.bubbleText, serverAlign(r.text)]}
              color={r.fromParent ? Palette.text.onBrand : Palette.text.primary}
            >
              {r.text}
            </Text>
            <Text
              style={styles.time}
              color={r.fromParent ? Palette.text.onBrand : Palette.text.tertiary}
            >
              {formatSentAt(r.createdAtUtc)}
            </Text>
          </View>
        ))
      ) : (
        <Text style={Type.meta} color={Palette.text.tertiary}>
          {s.noReplies}
        </Text>
      )}
    </View>
  );
}

const createStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    flip: { transform: [{ scaleX: -1 }] },
    header: {
      borderBottomLeftRadius: Radius.header,
      borderBottomRightRadius: Radius.header,
    },
    body: {
      width: "100%",
      paddingHorizontal: Spacing.screenX,
      paddingTop: Spacing.contentTop.modules,
      paddingBottom: 24,
      gap: 16,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.card,
    },
    details: { padding: 16, gap: 14 },
    moodRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    moodFace: { fontSize: 34, lineHeight: 40 },
    section: { gap: 4 },
    bodyText: { fontSize: 15, lineHeight: 22, color: Palette.text.body },
    pairs: {
      gap: 6,
      backgroundColor: Palette.surface.subtle,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    pair: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 2 },
    thread: { gap: 8 },
    bubble: { maxWidth: "88%", padding: 12, borderRadius: 16, gap: 4 },
    mine: { alignSelf: "flex-end", backgroundColor: Palette.action.primary },
    theirs: { alignSelf: "flex-start", backgroundColor: colors.surface },
    bubbleTop: { flexDirection: "row", alignItems: "center", gap: 8 },
    sender: { fontSize: 12, fontWeight: "600" },
    newTag: { fontSize: 11, fontWeight: "600" },
    bubbleText: { fontSize: 15, lineHeight: 21 },
    time: { fontSize: 11, opacity: 0.8, alignSelf: "flex-end" },
    footer: { paddingHorizontal: Spacing.screenX, paddingVertical: 10 },
    composer: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
    input: {
      flex: 1,
      minHeight: 44,
      maxHeight: 120,
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: Palette.border.default,
      backgroundColor: colors.surface,
      fontSize: 15,
      color: Palette.text.primary,
      textAlign: I18nManager.isRTL ? "right" : "left",
    },
    send: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: Palette.action.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    sendDisabled: { opacity: 0.4 },
    sendError: { fontSize: 13, lineHeight: 18, marginBottom: 6 },
  });
