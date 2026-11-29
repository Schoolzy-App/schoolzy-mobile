import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  CalendarBlankIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ExamIcon,
  type Icon,
  NotebookIcon,
  VideoCameraIcon,
} from "phosphor-react-native";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { timeRange } from "@/components/student/MeetingParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentCalendar } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import type { CalendarEventDto, CalendarEventKind } from "@/types/api";
import { classworkRoute } from "@/utils/studentRoutes";

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const KIND: Record<CalendarEventKind, { label: string; Icon: Icon }> = {
  homework: { label: "Homework", Icon: NotebookIcon },
  exam: { label: "Exam", Icon: ExamIcon },
  meeting: { label: "Class meeting", Icon: VideoCameraIcon },
};

/**
 * Homework and exam due dates and class meetings by month, from
 * `student/calendar` (the web calendar's feed). Tap a day for its events;
 * a meeting opens its page, homework and exams open To-do until their own
 * screens arrive (phases 2 and 3).
 */
export default function StudentCalendarScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [picked, setPicked] = useState<string>(ymd(today));

  const first = month;
  const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const query = useStudentCalendar(ymd(first), ymd(last));
  const events = query.data?.events ?? [];
  const byDay = new Map<string, CalendarEventDto[]>();
  for (const e of events) {
    const key = e.start.slice(0, 10);
    byDay.set(key, [...(byDay.get(key) ?? []), e]);
  }

  // Sunday-first grid, padded to whole weeks.
  const cells: (Date | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from({ length: last.getDate() }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);

  const goMonth = (delta: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(next);
    const isThisMonth = next.getFullYear() === today.getFullYear() && next.getMonth() === today.getMonth();
    setPicked(ymd(isThisMonth ? today : next));
  };

  const dayEvents = byDay.get(picked) ?? [];
  const pickedDate = new Date(`${picked}T00:00:00`);

  const open = (e: CalendarEventDto) => {
    if (e.kind === "meeting") return navigation.navigate("StudentClassMeeting", { id: e.id, title: e.title });
    const route = classworkRoute(e.kind, e.id, e.title);
    if (route) navigation.navigate(route.screen, route.params);
    else navigation.navigate("StudentMain", { screen: "StudentTodo" });
  };

  return (
    <ScreenTemplate title="Calendar" scrollHeader>
      <View style={styles.content}>
        <View style={[styles.card, Shadow.card]}>
          <View style={styles.nav}>
            <NavButton label="Previous month" onPress={() => goMonth(-1)}>
              <CaretLeftIcon size={16} weight="bold" color={Palette.text.primary} />
            </NavButton>
            <Text style={styles.month} color={Palette.text.primary}>
              {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </Text>
            <NavButton label="Next month" onPress={() => goMonth(1)}>
              <CaretRightIcon size={16} weight="bold" color={Palette.text.primary} />
            </NavButton>
          </View>

          <View style={styles.grid}>
            {WEEKDAYS.map((w, i) => (
              <Text key={i} style={styles.weekday} color={Palette.text.tertiary}>
                {w}
              </Text>
            ))}
            {cells.map((d, i) => {
              if (!d) return <View key={`x${i}`} style={styles.cell} />;
              const key = ymd(d);
              const on = key === picked;
              const isToday = key === ymd(today);
              const dots = (byDay.get(key) ?? []).slice(0, 3);
              return (
                <Pressable
                  key={key}
                  onPress={() => setPicked(key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${(byDay.get(key) ?? []).length} events`}
                  style={styles.cell}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      on && { backgroundColor: colors.primary },
                      !on && isToday && { borderWidth: 1.5, borderColor: colors.primary },
                    ]}
                  >
                    <Text style={styles.dayNum} color={on ? Palette.text.onBrand : Palette.text.primary}>
                      {d.getDate()}
                    </Text>
                  </View>
                  <View style={styles.dots}>
                    {dots.map((e) => (
                      <View key={`${e.kind}${e.id}`} style={[styles.dot, { backgroundColor: e.colorHex }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Text style={styles.dayTitle} color={Palette.text.primary}>
          {pickedDate.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </Text>

        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {dayEvents.length ? (
            dayEvents.map((e) => {
              const k = KIND[e.kind] ?? KIND.homework;
              const when =
                e.kind === "meeting"
                  ? timeRange(e.start, e.end)
                  : e.kind === "homework"
                    ? `Due ${timeRange(e.start, null)}`
                    : timeRange(e.start, null);
              return (
                <Pressable
                  key={`${e.kind}-${e.id}`}
                  onPress={() => open(e)}
                  accessibilityRole="button"
                  accessibilityLabel={`${k.label}: ${e.title}, ${when}`}
                  style={({ pressed }) => [styles.event, Shadow.card, pressed && styles.pressed]}
                >
                  <View style={[styles.bar, { backgroundColor: e.colorHex }]} />
                  <View style={[styles.kindIcon, { backgroundColor: `${e.colorHex}1F` }]}>
                    <k.Icon size={18} color={e.colorHex} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.eventTitle} color={Palette.text.primary} numberOfLines={2}>
                      {e.title}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.tertiary}>
                      {`${k.label} · ${when}`}
                    </Text>
                  </View>
                  <CaretRightIcon size={14} color={Palette.text.chevron} />
                </Pressable>
              );
            })
          ) : (
            <ScheduleEmpty
              Icon={CalendarBlankIcon}
              title="Nothing on this day"
              hint="Homework due dates, exams and class meetings show here."
            />
          )}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function NavButton({ children, label, onPress }: { children: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 10,
  },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  pressed: { opacity: 0.6 },
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 12, gap: 10 },
  nav: { flexDirection: "row", alignItems: "center", gap: 8 },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.surface.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  month: { flex: 1, textAlign: "center", fontSize: 16, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: { width: "14.2857%", textAlign: "center", fontSize: 12, fontWeight: "600", paddingBottom: 4 },
  cell: { width: "14.2857%", alignItems: "center", paddingVertical: 3, minHeight: 46 },
  dayCircle: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dayNum: { fontSize: 14, fontWeight: "600" },
  dots: { flexDirection: "row", gap: 2, height: 6, marginTop: 2 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  dayTitle: { fontSize: 17, fontWeight: "700", marginTop: 6 },
  event: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 12,
    paddingRight: 14,
    borderRadius: 16,
    backgroundColor: Palette.surface.card,
    overflow: "hidden",
  },
  bar: { width: 4, alignSelf: "stretch" },
  kindIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  eventTitle: { fontSize: 15, fontWeight: "600" },
  meta: { fontSize: 12.5 },
});
