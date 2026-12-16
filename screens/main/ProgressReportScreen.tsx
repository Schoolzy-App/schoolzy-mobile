import { ArrowDownIcon, ArrowUpIcon, EqualsIcon, FilePdfIcon, MinusIcon, type Icon } from "phosphor-react-native";
import React, { useCallback } from "react";
import { I18nManager, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import type { ColorPalette } from "@/apps";
import { directionalAlign } from "@/components/report/ReportCard";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Opacity, Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStyles } from "@/hooks";
import { useProgressReport } from "@/hooks/queries/useLearningPlan";
import { formatPlanDate, formatPlanDateTime, goalAreaLabel, learningPlanStrings, ratingLabel } from "@/i18n/learningPlan";
import type { RootStackScreenProps } from "@/navigation/types";
import { learningPlanApi } from "@/services/api/learningPlan";
import { ProgressTrend, type ProgressReportGoalDto } from "@/types/api";

import { Chip, RATING_COLOR } from "./LearningPlanScreen";

type Props = RootStackScreenProps<"ProgressReport">;
type Tone = { fg: string; tint: string };

/** Server text keeps its own direction in an LTR layout (Arabic names, notes). */
const serverAlign = (text?: string | null) =>
  I18nManager.isRTL || !text ? null : directionalAlign(text);

/**
 * One term progress report (#353): each goal's rating at the start and end of
 * the period, the trend, and the school's comment. Opening it tells the school
 * the parent read it. Same content as the PDF.
 */
export default function ProgressReportScreen({ navigation, route }: Props) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = learningPlanStrings();
  const { studentSeasonId, reportId } = route.params;
  const { data, isLoading, error, refetch, isRefetching } = useProgressReport(studentSeasonId, reportId);

  const openPdf = useCallback(async () => {
    navigation.navigate("Pdf", {
      title: `${s.reportTitle} · ${data?.periodName ?? ""}`,
      uri: learningPlanApi.getReportPdfUrl(studentSeasonId, reportId),
      headers: await learningPlanApi.getPdfHeaders(),
      kind: "pdf",
    });
  }, [data?.periodName, navigation, reportId, s.reportTitle, studentSeasonId]);

  const goals = data?.goals ?? [];
  const subtitle = data ? [data.studentName, data.grade, data.className].filter(Boolean).join(" · ") : "";

  return (
    <ScreenTemplate
      scrollHeader
      headerStyle={styles.header}
      title={
        <Text style={Type.headerTitleModule} color={Palette.text.onBrand} numberOfLines={1}>
          {s.reportTitle}
        </Text>
      }
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {data ? (
            <>
              <View style={[styles.card, styles.details]}>
                <View style={styles.rowTop}>
                  <Text style={[Type.detailTitleComplaint, styles.flex, serverAlign(data.periodName)]}>{data.periodName}</Text>
                  <Pressable
                    onPress={openPdf}
                    accessibilityRole="button"
                    accessibilityLabel={s.pdf}
                    hitSlop={6}
                    style={({ pressed }) => [styles.pdf, pressed && styles.pressed]}
                  >
                    <FilePdfIcon weight="fill" size={16} color={Palette.status.pdf.fg} />
                    <Text style={Type.chipSmall} color={Palette.status.pdf.fg}>
                      {s.pdf}
                    </Text>
                  </Pressable>
                </View>
                <Text style={[Type.meta, serverAlign(subtitle)]} color={Palette.text.secondary}>
                  {subtitle}
                </Text>
                <Text style={Type.caption} color={Palette.text.tertiary}>
                  {s.period(formatPlanDate(data.fromDate), formatPlanDate(data.toDate))}
                </Text>
              </View>

              {data.comment ? (
                <View style={[styles.card, styles.details]}>
                  <Text style={Type.cardHeading}>{s.schoolComment}</Text>
                  <Text style={[styles.bodyText, serverAlign(data.comment)]}>{data.comment}</Text>
                </View>
              ) : null}

              <Text style={[Type.caption, styles.caption]} color={Palette.text.tertiary}>
                {s.startToEnd}
              </Text>
              {goals.length ? (
                goals.map((goal) => <ReportGoal key={goal.goalId} goal={goal} />)
              ) : (
                <Text style={Type.meta} color={Palette.text.tertiary}>
                  {s.noGoals}
                </Text>
              )}

              <Text style={Type.caption} color={Palette.text.tertiary}>
                {s.sentOn(formatPlanDateTime(data.sentAtUtc))}
                {data.nextReviewDate ? ` · ${s.nextReview}: ${formatPlanDate(data.nextReviewDate)}` : ""}
              </Text>
            </>
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

const TREND: Record<number, { Glyph: Icon; tone: Tone; key: "trendUp" | "trendSame" | "trendDown" }> = {
  [ProgressTrend.Up]: { Glyph: ArrowUpIcon, tone: Palette.status.success, key: "trendUp" },
  [ProgressTrend.Same]: { Glyph: EqualsIcon, tone: Palette.status.neutral, key: "trendSame" },
  [ProgressTrend.Down]: { Glyph: ArrowDownIcon, tone: Palette.status.danger, key: "trendDown" },
};

function ReportGoal({ goal }: { goal: ProgressReportGoalDto }) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = learningPlanStrings();
  const trend = TREND[goal.trend];

  return (
    <View style={[styles.card, styles.details]}>
      <View style={styles.rowCenter}>
        <Chip label={goalAreaLabel(goal.area)} tone={{ fg: colors.primary, tint: `${colors.primary}14` }} />
        <View style={styles.flex} />
        {trend ? (
          <View style={[styles.trend, { backgroundColor: trend.tone.tint }]}>
            <trend.Glyph weight="bold" size={12} color={trend.tone.fg} />
            <Text style={Type.statusChipText} color={trend.tone.fg}>
              {s[trend.key]}
            </Text>
          </View>
        ) : (
          <View style={[styles.trend, { backgroundColor: Palette.status.warning.tint }]}>
            <MinusIcon weight="bold" size={12} color={Palette.status.warning.fg} />
            <Text style={Type.statusChipText} color={Palette.status.warning.fg}>
              {s.noUpdate}
            </Text>
          </View>
        )}
      </View>
      <Text style={[Type.itemTitle, serverAlign(goal.description)]}>{goal.description}</Text>

      <View style={styles.pair}>
        <Steps label={ratingLabel(goal.startRating) || "—"} rating={goal.startRating} faded />
        <Steps label={goal.endRating ? ratingLabel(goal.endRating) : s.noUpdate} rating={goal.endRating} />
      </View>

      {goal.note ? (
        <View style={styles.note}>
          <Text style={[Type.meta, serverAlign(goal.note)]} color={Palette.text.secondary}>
            “{goal.note}”
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Four steps filled up to the rating, with its name under them. */
function Steps({ label, rating, faded }: { label: string; rating: number | null; faded?: boolean }) {
  const styles = useStyles(createStyles);
  const value = rating ?? 0;
  return (
    <View style={[styles.pairCell, faded && styles.faded]}>
      <View
        style={styles.meter}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 4, now: value, text: label }}
      >
        {[1, 2, 3, 4].map((step) => (
          <View key={step} style={[styles.meterStep, step <= value && { backgroundColor: RATING_COLOR[value] }]} />
        ))}
      </View>
      <Text style={Type.caption} color={Palette.text.secondary}>
        {label}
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
      paddingBottom: Spacing.bottomInset.modulesScroll,
      gap: 12,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.card,
    },
    details: { padding: 14, gap: 8 },
    caption: { marginBottom: -4 },
    rowTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
    rowCenter: { flexDirection: "row", alignItems: "center", gap: 8 },
    pdf: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: Palette.status.pdf.tint,
    },
    pressed: { opacity: Opacity.pressed },
    bodyText: { fontSize: 15, lineHeight: 22, color: Palette.text.body },
    trend: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
    },
    pair: { flexDirection: "row", gap: 8 },
    pairCell: {
      flex: 1,
      backgroundColor: Palette.surface.subtle,
      borderRadius: 8,
      padding: 8,
      gap: 5,
    },
    faded: { opacity: 0.6 },
    meter: { flexDirection: "row", gap: 4 },
    meterStep: {
      flex: 1,
      height: 6,
      borderRadius: 3,
      backgroundColor: Palette.form.skeletonLabel,
    },
    note: {
      backgroundColor: Palette.form.notesBox,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
  });
