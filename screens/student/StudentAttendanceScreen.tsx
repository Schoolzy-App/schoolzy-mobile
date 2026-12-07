import { ClipboardTextIcon } from "phosphor-react-native";
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import FilterChips from "@/components/FilterChips";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { parseSchoolDate } from "@/components/student/ClassroomParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentAttendance } from "@/hooks";
import type { AttendanceStatus, AttendanceTotalsDto } from "@/types/api";

export const ATTENDANCE_STATUS: Record<AttendanceStatus, { label: string; fg: string; bg: string }> = {
  present: { label: "Present", fg: Palette.status.success.fg, bg: Palette.status.success.tint },
  late: { label: "Late", fg: Palette.status.warning.fg, bg: Palette.status.warning.tint },
  leftEarly: { label: "Left early", fg: Palette.status.warning.fg, bg: Palette.status.warning.tint },
  excused: { label: "Excused", fg: Palette.status.info.fg, bg: Palette.status.info.tint },
  absent: { label: "Absent", fg: Palette.status.danger.fg, bg: Palette.status.danger.tint },
  unexcused: { label: "Unexcused", fg: Palette.status.danger.fg, bg: Palette.status.danger.tint },
};

type Range = "year" | "month" | "30";
type StatusFilter = "all" | AttendanceStatus;

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function rangeDates(range: Range): { from?: string; to?: string } {
  const today = new Date();
  if (range === "month") return { from: ymd(new Date(today.getFullYear(), today.getMonth(), 1)) };
  if (range === "30") {
    const from = new Date(today);
    from.setDate(from.getDate() - 29);
    return { from: ymd(from) };
  }
  return {};
}

/**
 * The student's own attendance for this school year, from
 * `student/attendance`: a summary for the range, status chips and the
 * records, newest first, 20 at a time. The summary ignores the status chip
 * (the server sends totals for the whole range).
 */
export default function StudentAttendanceScreen() {
  const [range, setRange] = useState<Range>("year");
  const [status, setStatus] = useState<StatusFilter>("all");
  const { from, to } = useMemo(() => rangeDates(range), [range]);
  const query = useStudentAttendance(from, to, status === "all" ? undefined : status);

  const pages = query.data?.pages ?? [];
  const totals = pages[0]?.totals;
  const items = pages.flatMap((p) => p.items);

  // Statuses that never happened in the range are left out (Absent always shows).
  const statusChips = [
    { value: "all" as const, label: "All", count: totals?.recordedDays },
    ...(["absent", "late", "leftEarly", "excused", "unexcused", "present"] as AttendanceStatus[])
      .filter((s) => s === "absent" || (totals?.[s] ?? 0) > 0)
      .map((s) => ({ value: s, label: ATTENDANCE_STATUS[s].label, count: totals?.[s] })),
  ];

  return (
    <ScreenTemplate title="Attendance" scrollHeader>
      <View style={styles.content}>
        <FilterChips<Range>
          size="sm"
          value={range}
          onChange={(r) => {
            setRange(r);
            setStatus("all");
          }}
          options={[
            { value: "year", label: "This year" },
            { value: "month", label: "This month" },
            { value: "30", label: "Last 30 days" },
          ]}
        />

        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {totals ? <Summary totals={totals} /> : null}

          <FilterChips<StatusFilter> value={status} onChange={setStatus} options={statusChips} size="sm" />

          {items.length ? (
            <View style={[styles.list, Shadow.card]}>
              {items.map((r, i) => {
                const s = ATTENDANCE_STATUS[r.status] ?? ATTENDANCE_STATUS.present;
                const d = parseSchoolDate(r.date);
                return (
                  <View
                    key={r.id}
                    style={[styles.row, i > 0 && styles.rowBorder]}
                    accessible
                    accessibilityLabel={`${d?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) ?? ""}: ${s.label}${r.notes ? `. ${r.notes}` : ""}`}
                  >
                    <View style={styles.date}>
                      <Text style={styles.dateDay} color={Palette.text.primary}>
                        {d?.getDate() ?? ""}
                      </Text>
                      <Text style={styles.dateMonth} color={Palette.text.tertiary}>
                        {d?.toLocaleDateString("en-GB", { month: "short" }) ?? ""}
                      </Text>
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.weekday} color={Palette.text.primary}>
                        {d?.toLocaleDateString("en-GB", { weekday: "long" }) ?? ""}
                      </Text>
                      {r.notes ? (
                        <Text style={styles.notes} color={Palette.text.secondary} numberOfLines={2}>
                          {r.notes}
                        </Text>
                      ) : null}
                    </View>
                    <View style={[styles.pill, { backgroundColor: s.bg }]}>
                      <Text style={styles.pillText} color={s.fg}>
                        {s.label}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <ScheduleEmpty
              Icon={ClipboardTextIcon}
              title={status === "all" ? "Nothing recorded yet" : `No ${ATTENDANCE_STATUS[status].label.toLowerCase()} days`}
              hint={
                status === "all"
                  ? "Your attendance shows here once the school records it."
                  : "Nothing in this range with this status."
              }
            />
          )}

          {query.hasNextPage ? (
            <LoadMore loading={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()} />
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function Summary({ totals }: { totals: AttendanceTotalsDto }) {
  const pct = totals.attendancePercent;
  return (
    <View style={[styles.summary, Shadow.card]}>
      <View style={styles.summaryTop}>
        <View>
          <Text style={styles.big} color={Palette.status.success.fg}>
            {pct == null ? "—" : `${Math.round(pct)}%`}
          </Text>
          <Text style={styles.notes} color={Palette.text.secondary}>
            {totals.recordedDays
              ? `Attended ${totals.attendedDays} of ${totals.recordedDays} days`
              : "Nothing recorded in this range"}
          </Text>
        </View>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${Math.max(0, Math.min(100, pct ?? 0))}%`, backgroundColor: Palette.status.success.fg },
          ]}
        />
      </View>
      <View style={styles.counts}>
        {(["present", "absent", "late", "leftEarly", "excused", "unexcused"] as const).map((k) => (
          <View key={k} style={styles.count}>
            <Text style={styles.countValue} color={ATTENDANCE_STATUS[k].fg}>
              {totals[k]}
            </Text>
            <Text style={styles.countLabel} color={Palette.text.tertiary} numberOfLines={1}>
              {ATTENDANCE_STATUS[k].label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function LoadMore({ loading, onPress }: { loading: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      style={({ pressed }) => [styles.more, pressed && { opacity: 0.6 }]}
    >
      <Text style={styles.moreText} color={colors.primary}>
        {loading ? "Loading…" : "Load more"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 12,
  },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  summary: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.moduleTile,
    padding: 15,
    gap: 10,
  },
  summaryTop: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  big: { fontSize: 32, fontWeight: "800" },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.status.neutral.tint,
    overflow: "hidden",
  },
  fill: { height: 6, borderRadius: 3 },
  counts: { flexDirection: "row", flexWrap: "wrap", rowGap: 8 },
  count: { width: "33.33%", gap: 1 },
  countValue: { fontSize: 17, fontWeight: "700" },
  countLabel: { fontSize: 12 },
  list: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.moduleTile,
    paddingHorizontal: 15,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
  rowBorder: { borderTopWidth: 1, borderTopColor: Palette.border.divider },
  date: {
    width: 42,
    alignItems: "center",
    backgroundColor: Palette.surface.subtle,
    borderRadius: 10,
    paddingVertical: 4,
  },
  dateDay: { fontSize: 16, fontWeight: "700", lineHeight: 19 },
  dateMonth: { fontSize: 11 },
  weekday: { fontSize: 14, fontWeight: "600" },
  notes: { fontSize: 13 },
  pill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: "700" },
  more: { alignItems: "center", paddingVertical: 12 },
  moreText: { fontSize: 14, fontWeight: "600" },
});
