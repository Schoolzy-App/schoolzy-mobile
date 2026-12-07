import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BellIcon, CaretRightIcon, CheckIcon, HeartIcon } from "phosphor-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { AppConfig } from "@/apps";
import { formatSchoolDate, parseSchoolDate, scoreText } from "@/components/student/ClassroomParts";
import { periodColor } from "@/components/student/periodColors";
import { StudentPhoto } from "@/components/student/StudentPhoto";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentDashboard } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import { useSafeSpaceEnabled, useStudentBehaviourEnabled } from "@/hooks/useStudentFeatures";
import type { StudentStackParamList } from "@/navigation/types";
import { classworkRoute } from "@/utils/studentRoutes";
import type {
  StudentDashboardDto,
  StudentPeriodDto,
  StudentResultDto,
  StudentTodayPanelDto,
  TodayAttendance,
  TodoRowDto,
} from "@/types/api";

type Nav = NativeStackNavigationProp<StudentStackParamList>;

/**
 * Student Home, as the owner approved it on 2026-11-29: a header with the
 * student's photo, full name, Year/Class/code and the bell; Today; four
 * stat tiles; Due soon; Latest results; the subject strip; Safe Space.
 * Everything comes from one call, `GET student/dashboard`. A part the server
 * couldn't load (`failedSections`) shows its own "couldn't load" line and the
 * rest of the page stays.
 */
export default function StudentHomeScreen() {
  const navigation = useNavigation<Nav>();
  const dashboard = useStudentDashboard();
  const safeSpace = useSafeSpaceEnabled();
  const behaviourOn = useStudentBehaviourEnabled();
  useRefetchOnRefocus(dashboard.refetch);

  const data = dashboard.data;
  const failed = (section: StudentDashboardDto["failedSections"][number]) =>
    !!data?.failedSections.includes(section);

  const openTodo = (tab: "assigned" | "missing") =>
    navigation.navigate("StudentMain", { screen: "StudentTodo", params: { tab } });

  return (
    <ScreenTemplate showHeader={false}>
      <Hero data={data} onBell={() => navigation.navigate("Notification")} />

      <View style={styles.body}>
        {!data ? (
          <View style={[styles.card, Shadow.card, styles.stateCard]}>
            <QueryState
              isLoading={dashboard.isLoading}
              error={dashboard.error}
              onRetry={dashboard.refetch}
            >
              {null}
            </QueryState>
          </View>
        ) : (
          <>
            <TodayCard today={data.today} failed={failed("today") || !data.today} />

            <StatTiles
              data={data}
              attendanceFailed={failed("attendance") || !data.attendance}
              classworkFailed={failed("classwork")}
              onHomework={() => openTodo(data.work.missing > 0 ? "missing" : "assigned")}
              onAverage={() => navigation.navigate("StudentGrades")}
              onAttendance={() => navigation.navigate("StudentAttendance")}
              onBehaviour={behaviourOn ? () => navigation.navigate("StudentBehaviour") : undefined}
            />

            <Card
              title="Due soon"
              action="See all"
              onAction={() => openTodo(data.work.missing > 0 ? "missing" : "assigned")}
            >
              {failed("classwork") ? (
                <CardNote>We couldn&apos;t load your work. Pull down later to try again.</CardNote>
              ) : data.dueSoon.length ? (
                data.dueSoon.map((row, i) => (
                  <DueRow key={`${row.item.kind}-${row.item.id}`} row={row} first={i === 0} />
                ))
              ) : (
                <CardNote>Nothing due. You&apos;re all caught up.</CardNote>
              )}
            </Card>

            {!failed("classwork") && data.latestResults.length ? (
              <Card
                title="Latest results"
                action="My grades"
                onAction={() => navigation.navigate("StudentGrades")}
              >
                {data.latestResults.map((r, i) => (
                  <ResultRow key={`${r.item.kind}-${r.item.id}`} result={r} first={i === 0} />
                ))}
              </Card>
            ) : null}

            {!failed("classwork") && data.subjects.length ? (
              <Card title="My subjects" meta={String(data.subjects.length)} flush>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.subjects}
                >
                  {data.subjects.map((s) => (
                    <Pressable
                      key={s.subjectId}
                      accessibilityRole="button"
                      accessibilityLabel={`${s.name}, ${s.doneCount} of ${s.totalCount} done`}
                      onPress={() =>
                        navigation.navigate("StudentSubject", {
                          subjectId: s.subjectId,
                          name: s.name,
                          colorHex: s.colorHex,
                        })
                      }
                      style={({ pressed }) => [
                        styles.subject,
                        { backgroundColor: s.colorHex },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.subjectName} color={Palette.text.onBrand} numberOfLines={2}>
                        {s.name}
                      </Text>
                      <Text style={styles.subjectMeta} color={Palette.text.onBrand}>
                        {s.totalCount ? `${s.doneCount}/${s.totalCount} done` : "No work yet"}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </Card>
            ) : null}
          </>
        )}

        {safeSpace ? <SafeSpaceCard onPress={() => navigation.navigate("SafeSpace")} /> : null}
      </View>
    </ScreenTemplate>
  );
}

// ─── Header ──────────────────────────────────────────────────────────────────

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function Hero({ data, onBell }: { data?: StudentDashboardDto; onBell: () => void }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const header = data?.header;
  const fullName = header?.fullName?.trim() || user?.name || "";
  const chips = [
    header?.yearGroup,
    header?.className ? `Class ${header.className}` : null,
    header?.code,
  ].filter((c): c is string => !!c);
  const unread = data?.unreadNotifications ?? 0;
  const [from, to] = colors.splashGradient;

  return (
    <View style={[styles.hero, { paddingTop: insets.top + 14, backgroundColor: colors.primary }]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="studentHero" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="0.6" stopColor={colors.primary} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#studentHero)" />
      </Svg>

      <View style={styles.heroTop}>
        <View style={styles.school}>
          <View style={[styles.schoolDot, { backgroundColor: colors.secondary }]} />
          <Text style={styles.schoolName} color={Palette.text.onBrand} numberOfLines={1}>
            {AppConfig.name}
          </Text>
        </View>
        <Pressable
          onPress={onBell}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={unread ? `Notifications, ${unread} unread` : "Notifications"}
          style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
        >
          <BellIcon size={18} weight="fill" color={Palette.text.onBrand} />
          {unread > 0 ? (
            <View style={[styles.badge, { backgroundColor: colors.secondary, borderColor: colors.primary }]}>
              <Text style={styles.badgeText} color={Palette.text.primary}>
                {unread > 9 ? "9+" : unread}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.who}>
        <StudentPhoto
          photoUrl={header?.photoUrl ?? null}
          initials={header?.initials || initialsOf(fullName)}
          fallbackColor={colors.secondary}
        />
        <View style={styles.flex}>
          <Text style={styles.greeting} color={Palette.text.onBrand}>
            {greeting()}
          </Text>
          <Text style={styles.fullName} color={Palette.text.onBrand} numberOfLines={2}>
            {fullName}
          </Text>
          {chips.length ? (
            <View style={styles.chips}>
              {chips.map((c) => (
                <View key={c} style={styles.chip}>
                  <Text style={styles.chipText} color={Palette.text.onBrand}>
                    {c}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

// ─── Today ───────────────────────────────────────────────────────────────────


const ATTENDANCE: Record<
  Exclude<TodayAttendance, "notRecorded">,
  { label: string; fg: string; bg: string }
> = {
  present: { label: "Present", fg: Palette.status.success.fg, bg: Palette.status.success.tint },
  late: { label: "Late", fg: Palette.status.warning.fg, bg: Palette.status.warning.tint },
  leftEarly: { label: "Left early", fg: Palette.status.warning.fg, bg: Palette.status.warning.tint },
  excused: { label: "Excused", fg: Palette.status.neutral.fg, bg: Palette.status.neutral.tint },
  absent: { label: "Absent", fg: Palette.status.danger.fg, bg: Palette.status.danger.tint },
};

function abbreviation(subject: string): string {
  const word = subject.trim().split(/\s+/)[0] ?? "";
  return (word.length <= 3 ? word : word.slice(0, 3)).toUpperCase();
}

/** A lesson is over once a later one is running or next; all are over after school. */
function isDone(p: StudentPeriodDto, today: StudentTodayPanelDto): boolean {
  const marker = today.currentPeriodNumber ?? today.nextPeriodNumber;
  return marker == null ? true : p.periodNumber < marker;
}

function TodayCard({ today, failed }: { today: StudentTodayPanelDto | null; failed: boolean }) {
  const { colors } = useTheme();
  const date = today ? formatSchoolDate(today.date, false) : "";
  const pill = today && today.attendance !== "notRecorded" ? ATTENDANCE[today.attendance] : null;
  const next = today?.periods.find((p) => p.periodNumber === today.nextPeriodNumber) ?? null;
  const index = next && today ? today.periods.indexOf(next) + 1 : 0;

  return (
    <View style={[styles.card, Shadow.card]}>
      <View style={styles.todayTop}>
        <Text style={styles.cardTitle} color={Palette.text.primary}>
          Today
          {date ? (
            <Text style={styles.cardMeta} color={Palette.text.tertiary}>
              {`  ·  ${date}`}
            </Text>
          ) : null}
        </Text>
        {pill ? (
          <View style={[styles.pill, { backgroundColor: pill.bg }]}>
            {today?.attendance === "present" ? <CheckIcon size={11} weight="bold" color={pill.fg} /> : null}
            <Text style={styles.pillText} color={pill.fg}>
              {pill.label}
            </Text>
          </View>
        ) : null}
      </View>

      {failed || !today ? (
        <CardNote>We couldn&apos;t load today&apos;s lessons.</CardNote>
      ) : !today.periods.length ? (
        <CardNote>No lessons today.</CardNote>
      ) : (
        <>
          {next ? (
            <View style={[styles.next, { backgroundColor: `${colors.primary}12` }]}>
              <View style={[styles.nextTime, { backgroundColor: colors.primary }]}>
                <Text style={styles.nextLabel} color={Palette.text.onBrand}>
                  NEXT
                </Text>
                <Text style={styles.nextClock} color={Palette.text.onBrand}>
                  {next.startTime}
                </Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.nextSubject} color={Palette.text.primary} numberOfLines={1}>
                  {next.subjectName}
                </Text>
                <Text style={styles.rowMeta} color={Palette.text.secondary} numberOfLines={1}>
                  {[next.teacherName, `period ${index} of ${today.periods.length}`]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </View>
            </View>
          ) : (
            <CardNote>No more lessons today.</CardNote>
          )}

          <View style={styles.periods} accessible accessibilityLabel="Today's lessons">
            {today.periods.map((p) => {
              const now = p.periodNumber === today.currentPeriodNumber;
              return (
                <View
                  key={p.periodNumber}
                  style={[
                    styles.period,
                    { backgroundColor: periodColor(p.colorKey) },
                    isDone(p, today) && !now && styles.periodDone,
                    now && { borderWidth: 2, borderColor: colors.secondary },
                  ]}
                >
                  <Text style={styles.periodText} color={Palette.text.onBrand} numberOfLines={1}>
                    {abbreviation(p.subjectName)}
                  </Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

// ─── Stat tiles ──────────────────────────────────────────────────────────────

function StatTiles({
  data,
  attendanceFailed,
  classworkFailed,
  onHomework,
  onAverage,
  onAttendance,
  onBehaviour,
}: {
  data: StudentDashboardDto;
  attendanceFailed: boolean;
  classworkFailed: boolean;
  onHomework: () => void;
  onAverage: () => void;
  onAttendance: () => void;
  onBehaviour?: () => void;
}) {
  const { colors } = useTheme();
  const attendance = data.attendance;
  const behaviour = data.behaviour;
  // Behaviour off (null): the other three share one row.
  const compact = !behaviour;
  const pct = (v: number | null | undefined) => (v == null ? "—" : `${Math.round(v)}%`);
  const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

  return (
    <View style={styles.stats}>
      <Stat
        compact={compact}
        label="Attendance"
        value={attendanceFailed ? "—" : pct(attendance?.percentage)}
        valueColor={Palette.status.success.fg}
        sub={
          attendanceFailed
            ? "Couldn't load"
            : attendance && attendance.recordedDays
              ? `${compact ? "" : "This year · "}${attendance.absentDays} ${attendance.absentDays === 1 ? "absence" : "absences"}`
              : "Nothing recorded yet"
        }
        bar={attendanceFailed ? null : (attendance?.percentage ?? null)}
        barColor={Palette.status.success.fg}
        onPress={onAttendance}
      />
      {behaviour ? (
        <Stat
          label="Behaviour points"
          value={signed(behaviour.net)}
          valueColor={colors.primary}
          sub={[
            `${signed(behaviour.lastSevenDays)} this week`,
            behaviour.houseName ? `${behaviour.houseName} house` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
          onPress={onBehaviour}
        />
      ) : null}
      <Stat
        compact={compact}
        label="Homework"
        value={classworkFailed ? "—" : String(data.work.dueThisWeek)}
        extra={
          !classworkFailed && data.work.missing > 0 ? `· ${data.work.missing} missing` : undefined
        }
        sub={classworkFailed ? "Couldn't load" : "Due this week"}
        onPress={onHomework}
      />
      <Stat
        compact={compact}
        label="Average"
        value={classworkFailed ? "—" : pct(data.averagePercent)}
        sub={classworkFailed ? "Couldn't load" : "All graded work"}
        bar={classworkFailed ? null : data.averagePercent}
        barColor={colors.primary}
        onPress={onAverage}
      />
    </View>
  );
}

function Stat({
  label,
  value,
  valueColor = Palette.text.primary,
  extra,
  sub,
  bar,
  barColor,
  compact,
  onPress,
}: {
  label: string;
  value: string;
  valueColor?: string;
  extra?: string;
  sub: string;
  bar?: number | null;
  barColor?: string;
  compact?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${label}: ${value}${extra ? ` ${extra}` : ""}. ${sub}`}
      style={({ pressed }) => [
        styles.stat,
        compact && styles.statCompact,
        Shadow.card,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.statLabel} color={Palette.text.tertiary} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.statValue} color={valueColor} numberOfLines={1}>
        {value}
        {extra ? (
          <Text style={styles.statExtra} color={Palette.status.danger.fg}>
            {` ${extra}`}
          </Text>
        ) : null}
      </Text>
      <Text style={styles.statSub} color={Palette.text.tertiary} numberOfLines={2}>
        {sub}
      </Text>
      {bar != null ? (
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${Math.max(0, Math.min(100, bar))}%`, backgroundColor: barColor },
            ]}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

// ─── Lists ───────────────────────────────────────────────────────────────────

function Card({
  title,
  action,
  meta,
  onAction,
  flush,
  children,
}: {
  title: string;
  action?: string;
  meta?: string;
  onAction?: () => void;
  /** Children run to the card's edges (the subject strip scrolls under them). */
  flush?: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={[styles.card, Shadow.card, flush && styles.cardFlush]}>
      <View style={[styles.cardHead, flush && styles.cardHeadFlush]}>
        <Text style={styles.cardTitle} color={Palette.text.primary}>
          {title}
        </Text>
        {action && onAction ? (
          <Pressable
            onPress={onAction}
            hitSlop={10}
            accessibilityRole="button"
            style={({ pressed }) => [styles.cardAction, pressed && styles.pressed]}
          >
            <Text style={styles.cardMeta} color={Palette.text.tertiary}>
              {action}
            </Text>
            <CaretRightIcon size={11} color={Palette.text.tertiary} />
          </Pressable>
        ) : meta ? (
          <Text style={styles.cardMeta} color={Palette.text.tertiary}>
            {meta}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function CardNote({ children }: { children: React.ReactNode }) {
  return (
    <Text style={styles.note} color={Palette.text.tertiary}>
      {children}
    </Text>
  );
}

/** Whole days from today to a school-local due date (negative = past). */
function daysUntil(value: string | null): number | null {
  const due = value ? parseSchoolDate(value) : null;
  if (!due) return null;
  const today = new Date();
  const a = Date.UTC(due.getFullYear(), due.getMonth(), due.getDate());
  const b = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((a - b) / 86_400_000);
}

function SubjectDot({ name, color }: { name: string; color: string }) {
  return (
    <View style={[styles.dot, { backgroundColor: color }]}>
      <Text style={styles.dotText} color={Palette.text.onBrand}>
        {name.trim()[0]?.toUpperCase() ?? "?"}
      </Text>
    </View>
  );
}

function DueRow({ row, first }: { row: TodoRowDto; first: boolean }) {
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const route = classworkRoute(row.item.kind, row.item.id, row.item.title);
  const { item } = row;
  const missing = item.status === "missing";
  const kind = item.kind === "exam" ? "Exam" : "Homework";
  const when = item.endDate ? formatSchoolDate(item.endDate, false) : "No due date";
  const meta = missing
    ? `${row.subjectName} · ${kind}`
    : [row.subjectName, item.kind === "exam" ? "Exam" : null, when].filter(Boolean).join(" · ");

  let pill: { label: string; fg: string; bg: string };
  if (missing) {
    pill = { label: "Missing", fg: Palette.status.danger.fg, bg: Palette.status.danger.tint };
  } else if (item.kind === "exam") {
    pill = { label: "Exam", fg: colors.primary, bg: `${colors.primary}14` };
  } else {
    const days = daysUntil(item.endDate);
    const label =
      days == null ? "Open" : days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `${days} days`;
    pill = { label, fg: colors.primary, bg: `${colors.primary}14` };
  }

  return (
    <Pressable
      disabled={!route}
      onPress={route ? () => navigation.navigate(route.screen, route.params) : undefined}
      accessibilityRole={route ? "button" : undefined}
      style={({ pressed }) => [styles.row, !first && styles.rowBorder, pressed && styles.pressed]}
    >
      <SubjectDot name={row.subjectName} color={row.colorHex} />
      <View style={styles.flex}>
        <Text style={styles.rowTitle} color={Palette.text.primary} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.rowMeta} color={Palette.text.tertiary} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      <View style={[styles.pill, { backgroundColor: pill.bg }]}>
        <Text style={styles.pillText} color={pill.fg}>
          {pill.label}
        </Text>
      </View>
    </Pressable>
  );
}

function ResultRow({ result, first }: { result: StudentResultDto; first: boolean }) {
  const { item } = result;
  const date = formatSchoolDate(item.endDate ?? item.postedAt, false);
  return (
    <View style={[styles.row, !first && styles.rowBorder]} accessible>
      <SubjectDot name={result.subjectName} color={result.colorHex} />
      <View style={styles.flex}>
        <Text style={styles.rowTitle} color={Palette.text.primary} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.rowMeta} color={Palette.text.tertiary} numberOfLines={1}>
          {[result.subjectName, date].filter(Boolean).join(" · ")}
        </Text>
      </View>
      <View style={[styles.pill, { backgroundColor: Palette.status.success.tint }]}>
        <Text style={styles.pillText} color={Palette.status.success.fg}>
          {scoreText(item) ?? "Graded"}
        </Text>
      </View>
    </View>
  );
}

function SafeSpaceCard({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.safe,
        { borderColor: colors.primary, backgroundColor: `${colors.primary}0D` },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.safeIcon, { backgroundColor: colors.primary }]}>
        <HeartIcon size={16} weight="fill" color={Palette.text.onBrand} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.rowTitle} color={Palette.text.primary}>
          Safe Space
        </Text>
        <Text style={styles.rowMeta} color={Palette.text.secondary}>
          Tell the school privately. You can hide your name.
        </Text>
      </View>
      <CaretRightIcon size={14} color={Palette.text.chevron} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 2 },
  pressed: { opacity: 0.7 },

  hero: {
    width: "100%",
    paddingHorizontal: 18,
    paddingBottom: 56,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  school: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  schoolDot: { width: 7, height: 7, borderRadius: 4 },
  schoolName: { fontSize: 13, fontWeight: "600", opacity: 0.9 },
  greeting: { fontSize: 12.5, opacity: 0.85 },
  bell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 10, fontWeight: "800", lineHeight: 12 },
  who: { flexDirection: "row", alignItems: "center", gap: 12 },
  fullName: { fontSize: 19, fontWeight: "700", lineHeight: 24 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 },
  chip: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  chipText: { fontSize: 11.5, fontWeight: "600" },

  body: {
    width: "100%",
    paddingHorizontal: Spacing.screenX,
    marginTop: -40,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.moduleTile,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  cardFlush: { paddingHorizontal: 0 },
  stateCard: { minHeight: 160, justifyContent: "center" },
  cardHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  cardHeadFlush: { paddingHorizontal: 15 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  cardMeta: { fontSize: 12, fontWeight: "500" },
  cardAction: { flexDirection: "row", alignItems: "center", gap: 2 },
  note: { fontSize: 13, paddingVertical: 6 },

  todayTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  next: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderRadius: 14,
    padding: 10,
  },
  nextTime: {
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 9,
    alignItems: "center",
  },
  nextLabel: { fontSize: 9, fontWeight: "700", opacity: 0.8 },
  nextClock: { fontSize: 14, fontWeight: "700" },
  nextSubject: { fontSize: 15, fontWeight: "700" },
  periods: { flexDirection: "row", gap: 4, marginTop: 10 },
  period: {
    flex: 1,
    height: 28,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  periodDone: { opacity: 0.35 },
  periodText: { fontSize: 9.5, fontWeight: "700" },

  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: Palette.surface.card,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2,
  },
  statCompact: { flexBasis: "30%" },
  statLabel: { fontSize: 11.5, fontWeight: "600" },
  statValue: { fontSize: 22, fontWeight: "800", fontVariant: ["tabular-nums"] },
  statExtra: { fontSize: 12, fontWeight: "700" },
  statSub: { fontSize: 11, lineHeight: 14 },
  track: {
    height: 5,
    borderRadius: 3,
    backgroundColor: Palette.status.neutral.tint,
    overflow: "hidden",
    marginTop: 4,
  },
  fill: { height: 5, borderRadius: 3 },

  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  rowBorder: { borderTopWidth: 1, borderTopColor: Palette.border.divider },
  rowTitle: { fontSize: 14, fontWeight: "600" },
  rowMeta: { fontSize: 12 },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  dotText: { fontSize: 12, fontWeight: "800" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  pillText: { fontSize: 11, fontWeight: "700" },

  subjects: { gap: 8, paddingHorizontal: 15, paddingTop: 2 },
  subject: {
    width: 104,
    minHeight: 72,
    borderRadius: 14,
    padding: 10,
    justifyContent: "space-between",
    gap: 10,
  },
  subjectName: { fontSize: 13, fontWeight: "700" },
  subjectMeta: { fontSize: 11, opacity: 0.9 },

  safe: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  safeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});
