import { CommonActions } from "@react-navigation/native";
import {
  ArrowUUpLeftIcon,
  BookOpenIcon,
  BowlFoodIcon,
  ClipboardTextIcon,
  ClockIcon,
  CurrencyCircleDollarIcon,
  BookOpenTextIcon,
  ChalkboardTeacherIcon,
  ChatsCircleIcon,
  CompassIcon,
  GearSixIcon,
  HeartIcon,
  StarIcon,
  TargetIcon,
  type Icon,
} from "phosphor-react-native";
import React, { useCallback, useMemo } from "react";
import { Dimensions, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ColorPalette } from "@/apps";
import {
  FinanceSummaryCard,
  LatestActivityList,
  NeedsAttentionList,
  StudentSummaryCard,
  TodayTiles,
} from "@/components";
import { BottomSection, QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Icons } from "@/constants";
import { TAB_BAR_HEIGHT } from "@/constants/layout";
import {
  IconSize,
  Opacity,
  Palette,
  Radius,
  Size,
  Spacing,
  Type,
} from "@/constants/tokens";
import {
  useLatestActivities,
  useNeedsAttention,
  useStudentFinancialSummary,
  useStudentProfile,
  useStudentsRaw,
  useStudentToday,
  useWalletBalance,
} from "@/hooks";
import { useStyles } from "@/hooks";
import { useBehaviourEnabled } from "@/hooks/useBehaviourFeature";
import { useDailyBook } from "@/hooks/queries/useDailyBook";
import { useLearningPlan } from "@/hooks/queries/useLearningPlan";
import { useShadow } from "@/hooks/queries/useShadow";
import { useBehaviourPlan } from "@/hooks/queries/useBehaviourPlan";
import { useTherapy } from "@/hooks/queries/useTherapy";
import { useLearningPlanEnabled } from "@/hooks/useLearningPlanFeature";
import { dailyBookStrings } from "@/i18n/dailyBook";
import { learningPlanStrings, planModuleLabel } from "@/i18n/learningPlan";
import { shadowStrings } from "@/i18n/shadow";
import { behaviourPlanStrings } from "@/i18n/behaviourPlan";
import { therapyStrings } from "@/i18n/therapy";
import { StackTabBar } from "@/navigation/FloatingTabBar";
import type { RootStackScreenProps } from "@/navigation/types";
import { behaviourStrings } from "@/i18n/behaviour";
import { studentsApi } from "@/services/api";
import type { AttentionItem, LatestActivity, NeedsAttention } from "@/services/mappers";

// ─── Module grid config ──────────────────────────────────────────────────────
type QuickActionKey =
  | "finances"
  | "reports"
  | "wellness"
  | "agenda"
  | "meals"
  | "timesheet"
  | "behaviour"
  | "learningPlan"
  | "dailyBook"
  | "therapy"
  | "shadow"
  | "behaviourPlan";

const QUICK_ACTIONS: {
  key: QuickActionKey;
  label: string;
  Icon: Icon;
  color: string;
}[] = [
  { key: "finances", label: "Finances", Icon: CurrencyCircleDollarIcon, color: Palette.module.finance.solid },
  { key: "reports", label: "Reports", Icon: ClipboardTextIcon, color: Palette.module.reports.solid },
  { key: "wellness", label: "Wellness", Icon: HeartIcon, color: Palette.module.wellness.solid },
  { key: "agenda", label: "Agenda", Icon: BookOpenIcon, color: Palette.module.agenda.solid },
  { key: "meals", label: "Meals", Icon: BowlFoodIcon, color: Palette.module.meals.solid },
  { key: "timesheet", label: "Timesheet", Icon: ClockIcon, color: Palette.module.timesheet.solid },
  { key: "behaviour", label: behaviourStrings().module, Icon: StarIcon, color: Palette.module.behaviour.solid },
  { key: "learningPlan", label: learningPlanStrings().module, Icon: TargetIcon, color: Palette.module.inclusion.solid },
  { key: "dailyBook", label: dailyBookStrings().module, Icon: BookOpenTextIcon, color: Palette.module.inclusion.solid },
  { key: "therapy", label: therapyStrings().module, Icon: ChatsCircleIcon, color: Palette.module.inclusion.solid },
  { key: "shadow", label: shadowStrings().module, Icon: ChalkboardTeacherIcon, color: Palette.module.inclusion.solid },
  { key: "behaviourPlan", label: behaviourPlanStrings().module, Icon: CompassIcon, color: Palette.module.inclusion.solid },
];

const GRID_COLUMNS = 3;

type Props = RootStackScreenProps<"StudentProfile">;

export default function StudentProfileScreen({ navigation, route }: Props) {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();

  const {
    studentSeasonId,
    name,
    year,
    activeBus = false,
    allergies = "N/A",
    bloodType = "N/A",
    attendance = "N/A",
    avatarIcon = Icons.GirlAvatar,
  } = route.params;

  // Only the header reads this now — Latest comes from the dashboard
  // endpoint, so the profile request no longer gates any section's state.
  const { data: profile } = useStudentProfile(studentSeasonId);

  // Prefer live profile data; fall back to the params the list passed in so the
  // header renders instantly instead of waiting on the request.
  const displayName = profile?.name || name;
  const displayYear = profile?.year || year;

  // Three independent dashboard sections. Separate queries so one slow or
  // failing section never holds up the others.
  const today = useStudentToday(studentSeasonId);
  const attention = useNeedsAttention(studentSeasonId);
  const latest = useLatestActivities(studentSeasonId);

  // Modules the school hasn't switched on are left out. Until the profile
  // loads everything shows, so nothing flickers out of a correct grid.
  const behaviourEnabled = useBehaviourEnabled();
  const showMeals = profile?.features.meals ?? true;
  const showFinance = profile?.features.finance ?? true;

  // The learning plan tile shows only for a child the school sent a plan to
  // (People of Determination), and only while the school has it on.
  const learningPlanEnabled = useLearningPlanEnabled();
  const { data: learningPlan } = useLearningPlan(studentSeasonId, {
    enabled: learningPlanEnabled,
  });
  const showLearningPlan = learningPlanEnabled && !!learningPlan;
  const planAwaiting = showLearningPlan && !!learningPlan?.awaitingDecision;

  // The daily book tile shows for a child the school keeps a book for, or
  // who still has notes after it was turned off; a dot when something is new.
  const { data: dailyBook } = useDailyBook(studentSeasonId, null, {
    enabled: learningPlanEnabled,
  });
  const showDailyBook =
    learningPlanEnabled && !!dailyBook && (dailyBook.enabled || dailyBook.months.length > 0);
  const dailyBookNew = showDailyBook && (dailyBook?.unreadCount ?? 0) > 0;

  // The therapy tile shows for a child with a plan or any sessions; a dot
  // while a session summary the therapist sent is unopened.
  const { data: therapy } = useTherapy(studentSeasonId, null, {
    enabled: learningPlanEnabled,
  });
  const showTherapy = learningPlanEnabled && !!therapy?.enabled;
  const therapyNew = showTherapy && (therapy?.unreadCount ?? 0) > 0;

  // The shadow teacher tile shows for a child who has (or had this year) a
  // shadow teacher or learning support assistant.
  const { data: shadow } = useShadow(studentSeasonId, null, {
    enabled: learningPlanEnabled,
  });
  const showShadow = learningPlanEnabled && !!shadow?.enabled;

  // The behaviour plan tile shows once the school shares a plan, with a red
  // dot until the parent presses "I've read it" on the current version.
  const { data: behaviourPlan } = useBehaviourPlan(studentSeasonId, {
    enabled: learningPlanEnabled,
  });
  const showBehaviourPlan = learningPlanEnabled && !!behaviourPlan?.enabled;
  const behaviourPlanNew = showBehaviourPlan && !!behaviourPlan?.needsRead;

  const modules = QUICK_ACTIONS.filter(
    (action) =>
      (action.key !== "meals" || showMeals) &&
      (action.key !== "finances" || showFinance) &&
      (action.key !== "behaviour" || behaviourEnabled) &&
      (action.key !== "learningPlan" || showLearningPlan) &&
      (action.key !== "dailyBook" || showDailyBook) &&
      (action.key !== "therapy" || showTherapy) &&
      (action.key !== "shadow" || showShadow) &&
      (action.key !== "behaviourPlan" || showBehaviourPlan),
  ).map((action) =>
    action.key === "learningPlan"
      ? { ...action, label: planModuleLabel(learningPlan?.planType), badge: planAwaiting }
      : action.key === "dailyBook"
        ? { ...action, badge: dailyBookNew }
        : action.key === "therapy"
          ? { ...action, badge: therapyNew }
          : action.key === "behaviourPlan"
            ? { ...action, badge: behaviourPlanNew }
            : action,
  );

  // A plan awaiting the parent's decision joins "Needs attention" on top of
  // what the dashboard sends.
  const attentionData = useMemo<NeedsAttention | undefined>(() => {
    if (!planAwaiting || !learningPlan) return attention.data;
    const s = learningPlanStrings();
    const planItem: AttentionItem = {
      id: `learning-plan-${learningPlan.iepId}-${learningPlan.version}`,
      type: "learning-plan",
      title: s.attentionTitle,
      subtitle: s.attentionSubtitle(learningPlan.version),
      cta: s.attentionCta,
      destination: "LearningPlan",
      navigationId: studentSeasonId,
      severity: "warning",
    };
    return {
      ...(attention.data ?? { isPartial: false, failedSections: [] }),
      items: [planItem, ...(attention.data?.items ?? [])],
    };
  }, [attention.data, planAwaiting, learningPlan, studentSeasonId]);

  const finance = useStudentFinancialSummary(studentSeasonId, showFinance);
  const wallet = useWalletBalance(studentSeasonId, showFinance);

  // Today's attendance status only comes on the students list — a cached
  // request the rest of the app already makes.
  const { data: students } = useStudentsRaw();
  const attendanceToday = students?.find(
    (s) => s.studentSeasonId === studentSeasonId,
  )?.attendance;

  // ── Dispatch a quick-action tap to the matching screen ──────────────────
  const handleQuickAction = useCallback(
    (key: QuickActionKey) => {
      switch (key) {
        case "reports":
          navigation.navigate("Reports", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "wellness":
          navigation.navigate("Wellness", {
            studentName: displayName,
            studentSeasonId,
            year: displayYear,
            activeBus,
            allergies,
            bloodType,
            attendance,
            avatarIcon,
          });
          return;
        case "agenda":
          navigation.navigate("Agenda", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "timesheet":
          navigation.navigate("Timesheet", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "meals":
          navigation.navigate("Meals", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "finances":
          navigation.navigate("Finances", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "behaviour":
          navigation.navigate("Behaviour", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "learningPlan":
          navigation.navigate("LearningPlan", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "dailyBook":
          navigation.navigate("DailyBook", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "therapy":
          navigation.navigate("Therapy", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "shadow":
          navigation.navigate("ShadowTeacher", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
        case "behaviourPlan":
          navigation.navigate("BehaviourPlan", {
            studentName: displayName,
            studentSeasonId,
          });
          return;
      }
    },
    [
      navigation,
      displayName,
      displayYear,
      studentSeasonId,
      activeBus,
      allergies,
      bloodType,
      attendance,
      avatarIcon,
    ],
  );

  /** Wellness takes the whole student header, so it gets its own helper. */
  const goToWellness = useCallback(
    () =>
      navigation.navigate("Wellness", {
        studentName: displayName,
        studentSeasonId,
        year: displayYear,
        activeBus,
        allergies,
        bloodType,
        attendance,
        avatarIcon,
      }),
    [
      navigation,
      displayName,
      displayYear,
      studentSeasonId,
      activeBus,
      allergies,
      bloodType,
      attendance,
      avatarIcon,
    ],
  );

  /**
   * Both dashboard lists route by `navigation.destination`, never by the
   * activity's `type` — the guides are explicit that type is for display and
   * destination is the stable contract. Unknown destinations are ignored
   * rather than crashing, so a new backend value degrades to an inert row.
   */
  const handleDestination = useCallback(
    async (destination: string, id: number, title: string) => {
      switch (destination) {
        case "StudentReport":
          // `id` is the StudentReport id, which is exactly what the report
          // file endpoint is keyed on — so this opens the document itself
          // rather than dropping the parent on the reports list.
          navigation.navigate("Pdf", {
            title,
            uri: studentsApi.getReportFileUrl(studentSeasonId, id),
            headers: await studentsApi.getReportFileHeaders(),
          });
          return;

        case "HealthProfile":
          goToWellness();
          return;

        case "StudentPayments":
        case "WalletTopUp":
          navigation.navigate("Finances", {
            studentName: displayName,
            studentSeasonId,
          });
          return;

        case "LearningPlan":
          navigation.navigate("LearningPlan", {
            studentName: displayName,
            studentSeasonId,
          });
          return;

        case "CafeteriaMeals":
          navigation.navigate("Meals", {
            studentName: displayName,
            studentSeasonId,
          });
          return;

        // ⚠️ HomeworkDetails, TeacherExamGrade and TeacherExamDetails have no
        // screens yet — their endpoints are part of a refactor the guide
        // itself flags as unverified. Agenda is where homework and exams live
        // today, so taps land somewhere useful instead of doing nothing.
        case "HomeworkDetails":
        case "TeacherExamGrade":
        case "TeacherExamDetails":
          navigation.navigate("Agenda", {
            studentName: displayName,
            studentSeasonId,
          });
          return;

        default:
          return;
      }
    },
    [navigation, studentSeasonId, displayName, goToWellness],
  );

  const handleAttentionPress = useCallback(
    (item: AttentionItem) =>
      handleDestination(item.destination, item.navigationId, item.title),
    [handleDestination],
  );

  const handleActivityPress = useCallback(
    (activity: LatestActivity) =>
      handleDestination(
        activity.destination,
        activity.navigationId,
        activity.title,
      ),
    [handleDestination],
  );

  const goToFinances = useCallback(
    () =>
      navigation.navigate("Finances", {
        studentName: displayName,
        studentSeasonId,
      }),
    [navigation, displayName, studentSeasonId],
  );

  // No dedicated settings screen is registered; Account is where the app's
  // settings live, so the header's gear opens that tab.
  const goToSettings = useCallback(
    () =>
      navigation.dispatch(
        CommonActions.navigate({ name: "Main", params: { screen: "Account" } }),
      ),
    [navigation],
  );

  const tileWidth = Math.floor(
    (Dimensions.get("window").width -
      Spacing.screenX * 2 -
      Spacing.gridGap.modulesColumn * (GRID_COLUMNS - 1)) /
      GRID_COLUMNS,
  );

  return (
    <View style={styles.root}>
      <ScreenTemplate
        scrollHeader
        headerStyle={styles.header}
        headerContent={
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={8}
              style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
            >
              <ArrowUUpLeftIcon
                weight="bold"
                size={IconSize.header}
                color={Palette.text.primary}
              />
            </Pressable>
            <Text style={Type.headerTitle} color={Palette.text.onBrand}>
              Student Profile
            </Text>
            <Pressable
              onPress={goToSettings}
              hitSlop={8}
              style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
            >
              <GearSixIcon size={20} color={Palette.text.primary} />
            </Pressable>
          </View>
        }
        // The Latest sheet runs to the screen bottom, under the tab bar.
        contentStyle={styles.content}
      >
        <View style={styles.body}>
          <StudentSummaryCard
            name={displayName}
            year={displayYear}
            hasBus={activeBus}
            attendanceToday={attendanceToday}
          />

          {/* ── Modules ──────────────────────────────────────────────── */}
          <View style={styles.grid}>
            {modules.map((action) => (
              <QuickAction
                key={action.key}
                action={action}
                width={tileWidth}
                onPress={handleQuickAction}
              />
            ))}
          </View>

          {/* ── Needs attention — hides itself when there's nothing ────── */}
          <QueryState
            isLoading={attention.isLoading}
            error={attention.error}
            onRetry={attention.refetch}
          >
            <NeedsAttentionList
              data={attentionData}
              onSelect={handleAttentionPress}
            />
          </QueryState>

          {/* ── Today ────────────────────────────────────────────────── */}
          <QueryState
            isLoading={today.isLoading}
            error={today.error}
            onRetry={today.refetch}
          >
            {today.data ? (
              <TodayTiles
                tiles={today.data.tiles}
                isPartial={today.data.isPartial}
              />
            ) : null}
          </QueryState>

          {/* ── Finance summary ──────────────────────────────────────── */}
          {showFinance && finance.data ? (
            <FinanceSummaryCard
              outstanding={finance.data.totalOutstanding}
              overdue={finance.data.overdueAmount}
              currency={finance.data.currency}
              wallet={wallet.data?.amount}
              onPress={goToFinances}
            />
          ) : null}
        </View>

        {/* ── Latest ─────────────────────────────────────────────────── */}
        <BottomSection
          title={`Latest For ${displayName.split(" ")[0]}`}
          bottomInset={TAB_BAR_HEIGHT + insets.bottom}
        >
          <QueryState
            isLoading={latest.isLoading}
            error={latest.error}
            isEmpty={!latest.data?.length}
            emptyMessage="Nothing new right now"
            onRetry={latest.refetch}
          >
            <LatestActivityList
              activities={latest.data ?? []}
              onSelect={handleActivityPress}
            />
          </QueryState>
        </BottomSection>
      </ScreenTemplate>

      <StackTabBar active="Home" />
    </View>
  );
}

// ─── Memoized grid cell ──────────────────────────────────────────────────────
// Keeps each tile from re-rendering when unrelated screen state changes.
interface QuickActionProps {
  /** `badge`: a red dot (a plan awaiting a decision, a new daily book note or therapy summary). */
  action: (typeof QUICK_ACTIONS)[number] & { badge?: boolean };
  width: number;
  onPress: (key: QuickActionKey) => void;
}

const QuickAction = React.memo<QuickActionProps>(({ action, width, onPress }) => {
  const styles = useStyles(createStyles);
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, { width }, pressed && styles.pressed]}
      onPress={() => onPress(action.key)}
    >
      <action.Icon weight="fill" size={IconSize.module} color={action.color} />
      {"badge" in action && action.badge ? <View style={styles.badge} /> : null}
      <Text style={Type.moduleLabel} numberOfLines={1}>
        {action.label}
      </Text>
    </Pressable>
  );
});
QuickAction.displayName = "QuickAction";

const createStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    root: {
      flex: 1,
    },
    header: {
      minHeight: Size.headerHeight.studentDashboard,
      borderBottomLeftRadius: Radius.header,
      borderBottomRightRadius: Radius.header,
      paddingBottom: 10,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: Spacing.screenX,
    },
    headerButton: {
      width: Size.headerButton,
      height: Size.headerButton,
      borderRadius: Size.headerButton / 2,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    pressed: {
      opacity: Opacity.pressed,
    },
    content: {
      paddingBottom: 0,
    },
    body: {
      width: "100%",
      paddingHorizontal: Spacing.screenX,
      paddingTop: Spacing.contentTop.studentDashboard,
      paddingBottom: 15,
      gap: Spacing.sectionGap.studentDashboard,
    },

    // ── Modules ──────────────────────────────────────────────
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: Spacing.gridGap.modulesRow,
      columnGap: Spacing.gridGap.modulesColumn,
    },
    tile: {
      height: Size.moduleTile,
      alignItems: "center",
      justifyContent: "center",
      gap: 9,
      backgroundColor: colors.surface,
      borderRadius: Radius.moduleTile,
    },
    badge: {
      position: "absolute",
      top: 10,
      end: 12,
      width: 9,
      height: 9,
      borderRadius: 4.5,
      backgroundColor: Palette.nav.badge,
    },
  });
