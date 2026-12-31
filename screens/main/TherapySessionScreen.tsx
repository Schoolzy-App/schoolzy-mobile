import { HouseIcon, TargetIcon } from "phosphor-react-native";
import React from "react";
import { I18nManager, RefreshControl, StyleSheet, View } from "react-native";

import type { ColorPalette } from "@/apps";
import { directionalAlign } from "@/components/report/ReportCard";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStyles } from "@/hooks";
import { useTherapySession } from "@/hooks/queries/useTherapy";
import { formatDay, statusLabel, therapyStrings } from "@/i18n/therapy";
import type { RootStackScreenProps } from "@/navigation/types";
import type { TherapySessionDto } from "@/types/api";

import { statusTone } from "./TherapyScreen";

type Props = RootStackScreenProps<"TherapySession">;

/** Server text keeps its own direction in an LTR layout (Arabic notes). */
const serverAlign = (text?: string | null) =>
  I18nManager.isRTL || !text ? null : directionalAlign(text);

/**
 * One session: attendance, and — when the therapist sent them — the summary,
 * the home activity and the goals worked on. The school's internal notes are
 * never sent to the app. Opening it tells the school the parent read it.
 */
export default function TherapySessionScreen({ route }: Props) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = therapyStrings();
  const { studentSeasonId, sessionId } = route.params;

  const { data, isLoading, error, refetch, isRefetching } = useTherapySession(studentSeasonId, sessionId);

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
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {data ? <SessionCard session={data} /> : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function SessionCard({ session }: { session: TherapySessionDto }) {
  const styles = useStyles(createStyles);
  const s = therapyStrings();
  const tone = statusTone(session.status);

  return (
    <View style={[styles.card, styles.details]}>
      <View style={styles.section}>
        <View style={styles.rowTop}>
          <Text style={[Type.cardHeading, styles.flex, serverAlign(session.typeName)]}>
            {session.typeName}
          </Text>
          <View style={[styles.chip, { backgroundColor: tone.tint }]}>
            <Text style={Type.chipSmall} color={tone.fg}>
              {statusLabel(session.status)}
            </Text>
          </View>
        </View>
        <Text style={[Type.meta, serverAlign(session.therapistName)]} color={Palette.text.secondary}>
          {[session.therapistName, session.startTime, s.minutes(session.durationMinutes)]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>

      {session.summary ? (
        <View style={styles.summary}>
          <Text style={Type.caption} color={Palette.module.inclusion.solid}>
            {s.summary}
          </Text>
          <Text style={[styles.bodyText, serverAlign(session.summary)]}>{session.summary}</Text>
        </View>
      ) : (
        <Text style={Type.meta} color={Palette.text.tertiary}>
          {s.noSummary}
        </Text>
      )}

      {session.homeActivity ? (
        <View style={styles.section}>
          <View style={styles.label}>
            <HouseIcon size={14} weight="fill" color={Palette.module.inclusion.solid} />
            <Text style={Type.caption} color={Palette.module.inclusion.solid}>
              {s.home}
            </Text>
          </View>
          <Text style={[styles.bodyText, serverAlign(session.homeActivity)]}>{session.homeActivity}</Text>
        </View>
      ) : null}

      {session.goals.length ? (
        <View style={styles.section}>
          <View style={styles.label}>
            <TargetIcon size={14} weight="fill" color={Palette.module.inclusion.solid} />
            <Text style={Type.caption} color={Palette.module.inclusion.solid}>
              {s.goals}
            </Text>
          </View>
          {session.goals.map((goal, i) => (
            <Text key={`${i}-${goal}`} style={[styles.bodyText, serverAlign(goal)]}>
              • {goal}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={Type.caption} color={Palette.text.tertiary}>
        {s.noReply}
      </Text>
    </View>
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
      paddingBottom: 24,
      gap: 16,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.card,
    },
    details: { padding: 16, gap: 14 },
    section: { gap: 4 },
    rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
    chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    label: { flexDirection: "row", alignItems: "center", gap: 5 },
    summary: {
      gap: 4,
      backgroundColor: Palette.module.inclusion.tint,
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    bodyText: { fontSize: 15, lineHeight: 22, color: Palette.text.body },
  });
