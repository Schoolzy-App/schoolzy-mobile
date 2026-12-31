import {
  ArmchairIcon,
  CalendarBlankIcon,
  CaretRightIcon,
  ChartLineUpIcon,
  ClockIcon,
  FilePdfIcon,
  NotePencilIcon,
  SealCheckIcon,
  TargetIcon,
  type Icon,
} from "phosphor-react-native";
import React, { useCallback, useState } from "react";
import { I18nManager, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import type { ColorPalette } from "@/apps";
import { InfoHint, InfoNote } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import { directionalAlign } from "@/components/report/ReportCard";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { QueryState, ScreenTemplate, SegmentedTabs, Text } from "@/components/ui";
import { Opacity, Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStyles } from "@/hooks";
import { useLearningPlan, useProgressReports } from "@/hooks/queries/useLearningPlan";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import {
  formatPlanDate,
  formatPlanDateTime,
  goalAreaLabel,
  goalStatusLabel,
  learningPlanStrings,
  planModuleLabel,
  ratingLabel,
  scopeLabel,
} from "@/i18n/learningPlan";
import type { RootStackScreenProps } from "@/navigation/types";
import { learningPlanApi } from "@/services/api/learningPlan";
import {
  AccommodationScope,
  GoalStatus,
  LearningPlanDecisionCode,
  LearningPlanStatus,
  LearningPlanType,
  ProgressRating,
  type LearningPlanAccommodationDto,
  type LearningPlanDto,
  type LearningPlanGoalDto,
  type ProgressReportRowDto,
} from "@/types/api";

type Props = RootStackScreenProps<"LearningPlan">;
type Tab = "plan" | "goals" | "accommodations" | "reports";

/** Server text keeps its own direction in an LTR layout (Arabic names, notes). */
const serverAlign = (text?: string | null) =>
  I18nManager.isRTL || !text ? null : directionalAlign(text);

type Tone = { fg: string; tint: string };

/** Chip for the plan's state, as the parent sees it. */
export function planStatus(plan: LearningPlanDto): { label: string; tone: Tone } {
  const s = learningPlanStrings();
  if (plan.awaitingDecision) return { label: s.awaiting(plan.version), tone: Palette.status.warning };
  switch (plan.status) {
    case LearningPlanStatus.ChangesRequested:
      return { label: s.changesRequested, tone: Palette.status.danger };
    case LearningPlanStatus.UnderReview:
      return { label: s.underReview, tone: Palette.status.info };
    case LearningPlanStatus.Closed:
      return { label: s.closed, tone: Palette.status.neutral };
    default:
      return { label: s.active, tone: Palette.status.success };
  }
}

/** One child's learning plan (IEP / ALP): the plan, its goals and accommodations. */
export default function LearningPlanScreen({ navigation, route }: Props) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = learningPlanStrings();
  const { studentSeasonId, studentName } = route.params;

  const { data, isLoading, error, refetch, isRefetching } = useLearningPlan(studentSeasonId);
  const reportsQuery = useProgressReports(studentSeasonId, { enabled: !!data });
  const refetchAll = useCallback(() => {
    void refetch();
    void reportsQuery.refetch();
  }, [refetch, reportsQuery]);
  useRefetchOnRefocus(refetchAll);

  const [tab, setTab] = useState<Tab>("plan");

  const openPdf = useCallback(async () => {
    if (!data) return;
    navigation.navigate("Pdf", {
      title: planModuleLabel(data.planType),
      uri: learningPlanApi.getPdfUrl(studentSeasonId, data.iepId),
      headers: await learningPlanApi.getPdfHeaders(),
      kind: "pdf",
    });
  }, [data, navigation, studentSeasonId]);

  const review = useCallback(() => {
    if (!data) return;
    navigation.navigate("LearningPlanDecision", { studentSeasonId });
  }, [data, navigation, studentSeasonId]);

  const openReport = useCallback(
    (reportId: number) => navigation.navigate("ProgressReport", { studentSeasonId, reportId }),
    [navigation, studentSeasonId],
  );

  const goals = data?.goals ?? [];
  const accommodations = data?.accommodations ?? [];
  const reports = reportsQuery.data ?? [];
  const freshReport = reports.find((r) => !r.isRead);
  const firstName = (data?.studentName || studentName || "").split(" ")[0];

  return (
    <ScreenTemplate
      scrollHeader
      headerStyle={styles.header}
      title={
        <Text style={Type.headerTitleModule} color={Palette.text.onBrand} numberOfLines={1}>
          {planModuleLabel(data?.planType)}
        </Text>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetchAll}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      bottomContent={
        data?.awaitingDecision ? (
          <FormButton label={s.review} Icon={SealCheckIcon} onPress={review} />
        ) : undefined
      }
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {data === null ? (
            <ScheduleEmpty Icon={TargetIcon} title={s.emptyTitle} hint={s.emptyBody} />
          ) : data ? (
            <>
              {error ? <InfoHint text={s.refreshFailed} /> : null}

              <DecisionBanner plan={data} />

              {freshReport ? (
                <NewReportBanner report={freshReport} onOpen={() => openReport(freshReport.reportId)} />
              ) : null}

              <HeaderCard plan={data} onOpenPdf={openPdf} />

              <SegmentedTabs<Tab>
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: "plan", label: s.tabPlan },
                  { value: "goals", label: s.tabGoals(goals.length) },
                  { value: "accommodations", label: s.tabAccommodations(accommodations.length) },
                  { value: "reports", label: s.tabReports(reports.length) },
                ]}
              />

              {tab === "plan" ? <PlanTexts plan={data} /> : null}

              {tab === "goals" ? (
                goals.length ? (
                  goals.map((goal) => <GoalCard key={goal.id} goal={goal} />)
                ) : (
                  <Text style={Type.meta} color={Palette.text.tertiary}>
                    {s.noGoals}
                  </Text>
                )
              ) : null}

              {tab === "accommodations" ? (
                accommodations.length ? (
                  <>
                    <View style={[styles.card, styles.list]}>
                      {accommodations.map((item, index) => (
                        <AccommodationRow
                          key={`${item.name}-${index}`}
                          item={item}
                          divided={index > 0}
                        />
                      ))}
                    </View>
                    <InfoNote text={s.accommodationsNote(firstName)} />
                  </>
                ) : (
                  <Text style={Type.meta} color={Palette.text.tertiary}>
                    {s.noAccommodations}
                  </Text>
                )
              ) : null}

              {tab === "reports" ? (
                reports.length ? (
                  <View style={[styles.card, styles.list]}>
                    {reports.map((item, index) => (
                      <ReportRow
                        key={item.reportId}
                        report={item}
                        divided={index > 0}
                        onPress={() => openReport(item.reportId)}
                      />
                    ))}
                  </View>
                ) : (
                  <Text style={Type.meta} color={Palette.text.tertiary}>
                    {s.noReports}
                  </Text>
                )
              ) : null}
            </>
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

// ─── Pieces ──────────────────────────────────────────────────────────────────

/** "You approved …" or "You asked for changes …", from the last decision. */
function DecisionBanner({ plan }: { plan: LearningPlanDto }) {
  const styles = useStyles(createStyles);
  const s = learningPlanStrings();
  const last = plan.lastDecision;
  // A decision on an older version is history: the current one is waiting.
  if (!last || plan.awaitingDecision) return null;

  const approved = last.decision === LearningPlanDecisionCode.Approved;
  const tone = approved ? Palette.status.success : Palette.status.warning;
  const Glyph: Icon = approved ? SealCheckIcon : NotePencilIcon;

  return (
    <View style={[styles.card, styles.banner, { backgroundColor: tone.tint }]}>
      <Glyph weight="fill" size={22} color={tone.fg} />
      <View style={[styles.flex, styles.bannerText]}>
        <Text style={Type.cardHeading} color={tone.fg}>
          {approved ? s.youApproved : s.youAskedChanges}
        </Text>
        <Text style={Type.meta} color={Palette.text.secondary}>
          {s.decidedLine(last.signerName, formatPlanDateTime(last.createdAtUtc), last.iepVersion)}
        </Text>
        {!approved && last.comment ? (
          <Text style={[Type.meta, serverAlign(last.comment)]} color={Palette.text.body}>
            “{last.comment}”
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** The newest report the parent hasn't opened yet. */
function NewReportBanner({ report, onOpen }: { report: ProgressReportRowDto; onOpen: () => void }) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = learningPlanStrings();
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${s.newReport} · ${report.periodName}. ${s.readReport}`}
      style={({ pressed }) => [
        styles.card,
        styles.banner,
        { backgroundColor: `${colors.primary}14` },
        pressed && styles.pressed,
      ]}
    >
      <ChartLineUpIcon weight="fill" size={22} color={colors.primary} />
      <View style={[styles.flex, styles.bannerText]}>
        <Text style={Type.cardHeading} color={colors.primary}>
          {s.newReport} · {report.periodName}
        </Text>
        <Text style={Type.meta} color={Palette.text.secondary}>
          {s.trendLine(report.up, report.same, report.down)}
        </Text>
        <Text style={[Type.meta, Type.bold]} color={colors.primary}>
          {s.readReport}
        </Text>
      </View>
    </Pressable>
  );
}

function ReportRow({
  report,
  divided,
  onPress,
}: {
  report: ProgressReportRowDto;
  divided: boolean;
  onPress: () => void;
}) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = learningPlanStrings();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.accRow, styles.reportRow, divided && styles.divided, pressed && styles.pressed]}
    >
      <View style={[styles.accIcon, { backgroundColor: `${colors.primary}14` }]}>
        <ChartLineUpIcon size={18} color={colors.primary} />
      </View>
      <View style={[styles.flex, styles.accText]}>
        <View style={styles.rowCenter}>
          <Text style={[Type.cardHeading, styles.flex, serverAlign(report.periodName)]} numberOfLines={1}>
            {report.periodName}
          </Text>
          {!report.isRead ? <Chip label={s.newChip} tone={Palette.status.warning} /> : null}
        </View>
        <Text style={Type.meta} color={Palette.text.secondary}>
          {s.period(formatPlanDate(report.fromDate), formatPlanDate(report.toDate))}
        </Text>
        <Text style={Type.caption} color={Palette.text.tertiary}>
          {s.trendLine(report.up, report.same, report.down)}
        </Text>
      </View>
      <CaretRightIcon
        size={16}
        color={Palette.text.tertiary}
        style={I18nManager.isRTL ? styles.flipped : undefined}
      />
    </Pressable>
  );
}

function HeaderCard({ plan, onOpenPdf }: { plan: LearningPlanDto; onOpenPdf: () => void }) {
  const styles = useStyles(createStyles);
  const s = learningPlanStrings();
  const status = planStatus(plan);
  const subtitle = [
    plan.grade,
    plan.className,
    plan.yearName,
    plan.planType === LearningPlanType.Alp ? s.typeAlp : s.typeIep,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={[styles.card, styles.details]}>
      <View style={styles.rowTop}>
        <Text style={[Type.detailTitleComplaint, styles.flex, serverAlign(plan.studentName)]}>
          {plan.studentName}
        </Text>
        <Pressable
          onPress={onOpenPdf}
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
      <Text style={Type.meta} color={Palette.text.secondary}>
        {subtitle}
      </Text>
      <Chip label={status.label} tone={status.tone} />
      <View style={styles.facts}>
        <Fact Icon={CalendarBlankIcon} label={s.nextReview} value={formatPlanDate(plan.nextReviewDate) || "—"} />
        <Fact Icon={TargetIcon} label={s.goals} value={s.goalsCount(plan.goals?.length ?? 0)} />
      </View>
    </View>
  );
}

function Fact({ Icon, label, value }: { Icon: Icon; label: string; value: string }) {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.fact}>
      <Icon size={16} color={Palette.text.tertiary} />
      <View style={styles.flex}>
        <Text style={Type.caption} color={Palette.text.tertiary}>
          {label}
        </Text>
        <Text style={Type.cardHeading} numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

export function Chip({ label, tone }: { label: string; tone: Tone }) {
  const styles = useStyles(createStyles);
  return (
    <View style={[styles.chip, { backgroundColor: tone.tint }]}>
      <Text style={Type.statusChipText} color={tone.fg} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function PlanTexts({ plan }: { plan: LearningPlanDto }) {
  const styles = useStyles(createStyles);
  const s = learningPlanStrings();
  const parts = [
    { title: s.strengths, text: plan.strengths },
    { title: s.parentView, text: plan.parentInput },
    { title: s.studentVoice, text: plan.studentVoice },
  ].filter((p) => p.text?.trim());

  if (!parts.length) {
    return (
      <Text style={Type.meta} color={Palette.text.tertiary}>
        {s.nothingWritten}
      </Text>
    );
  }
  return (
    <View style={[styles.card, styles.details]}>
      {parts.map((p) => (
        <View key={p.title} style={styles.textBlock}>
          <Text style={Type.cardHeading}>{p.title}</Text>
          <Text style={[styles.bodyText, serverAlign(p.text)]}>{p.text}</Text>
        </View>
      ))}
    </View>
  );
}

const STATUS_TONE: Record<number, Tone> = {
  [GoalStatus.NotStarted]: Palette.status.neutral,
  [GoalStatus.InProgress]: Palette.status.info,
  [GoalStatus.Achieved]: Palette.status.success,
  [GoalStatus.PartiallyAchieved]: Palette.status.warning,
  [GoalStatus.NotAchieved]: Palette.status.danger,
  [GoalStatus.Discontinued]: Palette.status.neutral,
};

export const RATING_COLOR: Record<number, string> = {
  [ProgressRating.NoProgress]: "#B9B9BE",
  [ProgressRating.Emerging]: "#F6A93B",
  [ProgressRating.Developing]: Palette.nav.active,
  [ProgressRating.Secure]: Palette.status.success.solid,
};

function GoalCard({ goal }: { goal: LearningPlanGoalDto }) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = learningPlanStrings();
  const rating = goal.lastRating ?? 0;

  return (
    <View style={[styles.card, styles.details]}>
      <View style={styles.rowCenter}>
        <Chip label={goalAreaLabel(goal.area)} tone={{ fg: colors.primary, tint: `${colors.primary}14` }} />
        <View style={styles.flex} />
        <Chip label={goalStatusLabel(goal.status)} tone={STATUS_TONE[goal.status] ?? Palette.status.neutral} />
      </View>
      <Text style={[Type.itemTitle, serverAlign(goal.description)]}>{goal.description}</Text>

      {goal.baseline || goal.target ? (
        <View style={styles.pair}>
          {goal.baseline ? (
            <View style={styles.pairCell}>
              <Text style={Type.caption} color={Palette.text.tertiary}>
                {s.baseline}
              </Text>
              <Text style={[Type.meta, serverAlign(goal.baseline)]}>{goal.baseline}</Text>
            </View>
          ) : null}
          {goal.target ? (
            <View style={styles.pairCell}>
              <Text style={Type.caption} color={Palette.text.tertiary}>
                {goal.targetDate ? s.targetBy(formatPlanDate(goal.targetDate)) : s.target}
              </Text>
              <Text style={[Type.meta, serverAlign(goal.target)]}>{goal.target}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {rating ? (
        <>
          <View style={styles.rowCenter}>
            <Text style={Type.meta}>
              <Text style={[Type.meta, Type.bold]}>{s.lastProgress}: </Text>
              {ratingLabel(rating)}
            </Text>
            <View style={styles.flex} />
            <Text style={Type.caption} color={Palette.text.tertiary}>
              {formatPlanDate(goal.lastDate)}
            </Text>
          </View>
          <View
            style={styles.meter}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 4, now: rating, text: ratingLabel(rating) }}
          >
            {[1, 2, 3, 4].map((step) => (
              <View
                key={step}
                style={[
                  styles.meterStep,
                  step <= rating && { backgroundColor: RATING_COLOR[rating] },
                ]}
              />
            ))}
          </View>
          {goal.lastNote ? (
            <View style={styles.note}>
              <Text style={[Type.meta, serverAlign(goal.lastNote)]} color={Palette.text.secondary}>
                “{goal.lastNote}”
              </Text>
            </View>
          ) : null}
        </>
      ) : (
        <Text style={Type.caption} color={Palette.text.tertiary}>
          {s.noProgress}
        </Text>
      )}
    </View>
  );
}

function AccommodationRow({
  item,
  divided,
}: {
  item: LearningPlanAccommodationDto;
  divided: boolean;
}) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = learningPlanStrings();
  const exam = item.scope === AccommodationScope.Exam;
  const Glyph: Icon = item.percent ? ClockIcon : exam ? NotePencilIcon : ArmchairIcon;
  const tone =
    item.scope === AccommodationScope.Classroom
      ? Palette.status.info
      : exam
        ? Palette.status.warning
        : { fg: colors.primary, tint: `${colors.primary}14` };
  const name = item.percent ? s.extraTime(item.name, item.percent) : item.name;

  return (
    <View style={[styles.accRow, divided && styles.divided]}>
      <View style={[styles.accIcon, { backgroundColor: `${colors.primary}14` }]}>
        <Glyph size={18} color={colors.primary} />
      </View>
      <View style={[styles.flex, styles.accText]}>
        <View style={styles.rowCenter}>
          <Text style={[Type.cardHeading, styles.flex, serverAlign(name)]}>{name}</Text>
          <Chip label={scopeLabel(item.scope)} tone={tone} />
        </View>
        {item.details ? (
          <Text style={[Type.meta, serverAlign(item.details)]} color={Palette.text.secondary}>
            {item.details}
          </Text>
        ) : null}
      </View>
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
    details: {
      padding: 14,
      gap: 8,
    },
    list: {
      paddingHorizontal: 14,
    },
    banner: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      padding: 14,
    },
    bannerText: { gap: 3 },
    rowTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
    },
    rowCenter: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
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
    chip: {
      alignSelf: "flex-start",
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
    },
    facts: {
      flexDirection: "row",
      gap: 8,
      marginTop: 2,
    },
    fact: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: Palette.surface.subtle,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
    },
    textBlock: { gap: 3, marginBottom: 4 },
    bodyText: {
      fontSize: 15,
      lineHeight: 22,
      color: Palette.text.body,
    },
    pair: {
      flexDirection: "row",
      gap: 8,
    },
    pairCell: {
      flex: 1,
      backgroundColor: Palette.surface.subtle,
      borderRadius: 8,
      padding: 8,
      gap: 2,
    },
    meter: {
      flexDirection: "row",
      gap: 4,
    },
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
    accRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingVertical: 12,
    },
    divided: {
      borderTopWidth: 1,
      borderTopColor: Palette.border.divider,
    },
    accIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    accText: { gap: 3 },
    reportRow: { alignItems: "center" },
    flipped: { transform: [{ scaleX: -1 }] },
  });
