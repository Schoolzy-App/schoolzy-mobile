import {
  CalendarDotsIcon,
  CalendarXIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ClipboardTextIcon,
  ConfettiIcon,
  VideoCameraIcon,
} from "phosphor-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { parseSchoolDate } from "@/components/student/ClassroomParts";
import { LinkRow } from "@/components/student/LinkRow";
import { periodColor } from "@/components/student/periodColors";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentTimetableWeek } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { StudentStackParamList } from "@/navigation/types";
import type { WeekDayDto, WeekLessonDto } from "@/types/api";

/** "2026-11-29T00:00:00" → "2026-11-29", shifted by whole days. */
function queryDay(value: string, plusDays = 0): string {
  const d = parseSchoolDate(value) ?? new Date();
  d.setDate(d.getDate() + plusDays);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const sameDay = (a: string, b: string) => a.slice(0, 10) === b.slice(0, 10);

function fmt(value: string, options: Intl.DateTimeFormatOptions): string {
  const d = parseSchoolDate(value);
  return d ? d.toLocaleDateString("en-GB", options) : "";
}

/** Minutes since midnight from "HH:mm". */
const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};

/**
 * The Timetable tab (was Calendar): the class's published week, with that
 * day's substitutes and holidays, from `student/timetable/week`. Weeks start
 * on the school's first day after its weekend; the arrows move a week.
 * Attendance, calendar and class meetings open from the list below.
 */
export default function StudentTimetableScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const [weekDate, setWeekDate] = useState<string | undefined>(undefined);
  const [picked, setPicked] = useState<string | null>(null);
  const week = useStudentTimetableWeek(weekDate);
  useRefetchOnRefocus(week.refetch);
  const data = week.data;

  // Today when it's in this week, else the first school day, else the first day.
  const selected = useMemo<WeekDayDto | null>(() => {
    if (!data) return null;
    return (
      data.days.find((d) => picked && sameDay(d.date, picked)) ??
      data.days.find((d) => sameDay(d.date, data.today)) ??
      data.days.find((d) => !d.isWeekend) ??
      data.days[0] ??
      null
    );
  }, [data, picked]);

  const isThisWeek = !!data && data.days.some((d) => sameDay(d.date, data.today));
  const goWeek = (delta: number) => {
    if (!data) return;
    setPicked(null);
    setWeekDate(queryDay(data.weekStart, delta * 7));
  };

  return (
    <ScreenTemplate title="Timetable" scrollHeader hideBack>
      <View style={styles.content}>
        <View style={[styles.weekCard, Shadow.card]}>
          <View style={styles.weekNav}>
            <NavButton label="Previous week" onPress={() => goWeek(-1)} disabled={!data}>
              <CaretLeftIcon size={16} weight="bold" color={Palette.text.primary} />
            </NavButton>
            <View style={styles.weekTitle}>
              <Text style={styles.weekRange} color={Palette.text.primary}>
                {data
                  ? `${fmt(data.weekStart, { day: "numeric", month: "short" })} – ${fmt(data.weekEnd, { day: "numeric", month: "short" })}`
                  : " "}
              </Text>
              {data && !isThisWeek ? (
                <Pressable
                  onPress={() => {
                    setPicked(null);
                    setWeekDate(undefined);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                >
                  <Text style={styles.thisWeek} color={colors.primary}>
                    Back to this week
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.thisWeekMuted} color={Palette.text.tertiary}>
                  This week
                </Text>
              )}
            </View>
            <NavButton label="Next week" onPress={() => goWeek(1)} disabled={!data}>
              <CaretRightIcon size={16} weight="bold" color={Palette.text.primary} />
            </NavButton>
          </View>

          <View style={styles.days}>
            {data?.days.map((d) => {
              const on = selected?.date === d.date;
              const today = sameDay(d.date, data.today);
              return (
                <Pressable
                  key={d.date}
                  onPress={() => setPicked(d.date)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${fmt(d.date, { weekday: "long", day: "numeric", month: "long" })}${d.holidayName ? `, ${d.holidayName}` : d.isWeekend ? ", weekend" : `, ${d.lessons.length} lessons`}`}
                  style={[
                    styles.day,
                    on && { backgroundColor: colors.primary },
                    !on && today && { borderColor: colors.primary, borderWidth: 1.5 },
                  ]}
                >
                  <Text
                    style={styles.dayName}
                    color={on ? Palette.text.onBrand : d.isWeekend ? Palette.text.chevron : Palette.text.tertiary}
                  >
                    {fmt(d.date, { weekday: "short" }).slice(0, 3)}
                  </Text>
                  <Text
                    style={styles.dayNum}
                    color={on ? Palette.text.onBrand : d.isWeekend ? Palette.text.chevron : Palette.text.primary}
                  >
                    {fmt(d.date, { day: "numeric" })}
                  </Text>
                  <View
                    style={[
                      styles.dayDot,
                      d.holidayName
                        ? { backgroundColor: on ? Palette.text.onBrand : colors.secondary }
                        : null,
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        <QueryState isLoading={week.isLoading} error={week.error} onRetry={week.refetch}>
          {data && selected ? (
            <View style={styles.dayBody}>
              <Text style={styles.dayTitle} color={Palette.text.primary}>
                {fmt(selected.date, { weekday: "long", day: "numeric", month: "long" })}
              </Text>

              {!data.isActiveYear ? (
                <ScheduleEmpty
                  Icon={CalendarXIcon}
                  title="No timetable for this year"
                  hint="The timetable shows here during the current school year."
                />
              ) : selected.holidayName ? (
                <View style={[styles.holiday, { backgroundColor: `${colors.secondary}26` }]}>
                  <ConfettiIcon size={22} weight="fill" color={colors.secondary} />
                  <View style={styles.flex}>
                    <Text style={styles.holidayTitle} color={Palette.text.primary}>
                      {selected.holidayName}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.secondary}>
                      School holiday. No lessons.
                    </Text>
                  </View>
                </View>
              ) : selected.lessons.length ? (
                selected.lessons.map((l) => (
                  <LessonRow
                    key={l.periodNumber}
                    lesson={l}
                    now={sameDay(selected.date, data.today) && isNow(l)}
                  />
                ))
              ) : (
                <ScheduleEmpty
                  Icon={CalendarXIcon}
                  title={selected.isWeekend ? "Weekend" : "No lessons this day"}
                  hint={
                    selected.isWeekend
                      ? "Enjoy your day off."
                      : "When the school publishes the timetable, your lessons show here."
                  }
                />
              )}
            </View>
          ) : null}
        </QueryState>

        <Text style={styles.section} color={Palette.text.secondary}>
          More
        </Text>
        <LinkRow
          title="Attendance"
          description="Your attendance record by date and status."
          Icon={ClipboardTextIcon}
          onPress={() => navigation.navigate("StudentAttendance")}
        />
        <LinkRow
          title="Calendar"
          description="Homework, exams and meetings by date."
          Icon={CalendarDotsIcon}
          onPress={() => navigation.navigate("StudentCalendar")}
        />
        <LinkRow
          title="Class meetings"
          description="In-person or online meetings with their link and agenda."
          Icon={VideoCameraIcon}
          onPress={() => navigation.navigate("StudentClassMeetings")}
        />
      </View>
    </ScreenTemplate>
  );
}

function isNow(l: WeekLessonDto): boolean {
  const d = new Date();
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= minutes(l.startTime) && m < minutes(l.endTime);
}

function NavButton({
  children,
  label,
  onPress,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.nav, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

function LessonRow({ lesson, now }: { lesson: WeekLessonDto; now: boolean }) {
  const { colors } = useTheme();
  const teacher = lesson.substitutePending
    ? "Substitute to be confirmed"
    : lesson.teacherName;
  return (
    <View
      style={[styles.lesson, Shadow.card, now && { borderColor: colors.primary, borderWidth: 1.5 }]}
      accessible
      accessibilityLabel={`Period ${lesson.periodNumber}, ${lesson.startTime} to ${lesson.endTime}, ${lesson.subjectName}${teacher ? `, ${teacher}` : ""}${lesson.isSubstitution && !lesson.substitutePending ? ", substitute" : ""}${now ? ", now" : ""}`}
    >
      <View style={styles.time}>
        <Text style={styles.start} color={Palette.text.primary}>
          {lesson.startTime}
        </Text>
        <Text style={styles.end} color={Palette.text.tertiary}>
          {lesson.endTime}
        </Text>
      </View>
      <View style={[styles.bar, { backgroundColor: periodColor(lesson.colorKey) }]} />
      <View style={styles.flex}>
        <Text style={styles.subject} color={Palette.text.primary} numberOfLines={1}>
          {lesson.subjectName}
        </Text>
        {teacher ? (
          <Text
            style={styles.meta}
            color={lesson.substitutePending ? Palette.status.warning.fg : Palette.text.tertiary}
            numberOfLines={1}
          >
            {teacher}
          </Text>
        ) : null}
      </View>
      {now ? (
        <View style={[styles.tag, { backgroundColor: colors.primary }]}>
          <Text style={styles.tagText} color={Palette.text.onBrand}>
            Now
          </Text>
        </View>
      ) : lesson.isSubstitution && !lesson.substitutePending ? (
        <View style={[styles.tag, { backgroundColor: Palette.status.warning.tint }]}>
          <Text style={styles.tagText} color={Palette.status.warning.fg}>
            Substitute
          </Text>
        </View>
      ) : (
        <Text style={styles.period} color={Palette.text.tertiary}>
          P{lesson.periodNumber}
        </Text>
      )}
    </View>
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
  weekCard: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.moduleTile,
    padding: 12,
    gap: 12,
  },
  weekNav: { flexDirection: "row", alignItems: "center", gap: 8 },
  nav: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.surface.subtle,
    alignItems: "center",
    justifyContent: "center",
  },
  weekTitle: { flex: 1, alignItems: "center" },
  weekRange: { fontSize: 15, fontWeight: "700" },
  thisWeek: { fontSize: 12, fontWeight: "600" },
  thisWeekMuted: { fontSize: 12 },
  days: { flexDirection: "row", gap: 4 },
  day: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "transparent",
    gap: 2,
  },
  dayName: { fontSize: 11, fontWeight: "600" },
  dayNum: { fontSize: 16, fontWeight: "700" },
  dayDot: { width: 5, height: 5, borderRadius: 3 },
  dayBody: { gap: 10, width: "100%" },
  dayTitle: { fontSize: 17, fontWeight: "700", marginTop: 4 },
  holiday: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 15,
    borderRadius: Radius.moduleTile,
  },
  holidayTitle: { fontSize: 15, fontWeight: "700" },
  lesson: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: Palette.surface.card,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  time: { width: 46, gap: 1 },
  start: { fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"] },
  end: { fontSize: 12, fontVariant: ["tabular-nums"] },
  bar: { width: 4, alignSelf: "stretch", borderRadius: 2 },
  subject: { fontSize: 15, fontWeight: "600" },
  meta: { fontSize: 13 },
  period: { fontSize: 12, fontWeight: "600" },
  tag: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 11, fontWeight: "700" },
  section: { fontSize: 13, fontWeight: "600", marginTop: 10 },
});
