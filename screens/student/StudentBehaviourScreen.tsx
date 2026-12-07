import { MedalIcon, StarIcon, TrophyIcon } from "phosphor-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";

import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { formatSchoolDate } from "@/components/student/ClassroomParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentAppBehaviour } from "@/hooks";
import type { StudentSelfBehaviourDto, StudentSelfBehaviourItemDto } from "@/types/api";

import { LoadMore } from "./StudentAttendanceScreen";

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
};
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const validColour = (c: string | null | undefined) =>
  c && /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c.trim()) ? (c.startsWith("#") ? c : `#${c}`) : null;

/**
 * The student's own behaviour points (`student/behaviour`): the year's
 * totals, their house and its rank, the next certificate, certificates
 * earned, and every merit and demerit, newest first. Only mounted when the
 * school has Behaviour on.
 */
export default function StudentBehaviourScreen() {
  const query = useStudentAppBehaviour();
  const first = query.data?.pages[0];
  const items = query.data?.pages.flatMap((p) => p.items ?? []) ?? [];

  return (
    <ScreenTemplate title="Behaviour points" scrollHeader>
      <View style={styles.content}>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {first ? <Summary data={first} /> : null}

          {first?.certificates?.length ? (
            <View style={[styles.card, Shadow.card]}>
              <Text style={styles.cardTitle} color={Palette.text.primary}>
                Certificates
              </Text>
              {first.certificates.map((c) => (
                <View key={c.id} style={styles.cert}>
                  <MedalIcon size={22} weight="fill" color={validColour(c.colour) ?? "#C07A12"} />
                  <View style={styles.flex}>
                    <Text style={styles.rowTitle} color={Palette.text.primary}>
                      {c.name ?? "Certificate"}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.tertiary}>
                      {[`${c.threshold} points`, c.awardedAt ? formatSchoolDate(c.awardedAt, false) : null]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <Text style={styles.section} color={Palette.text.secondary}>
            History
          </Text>
          {items.length ? (
            <View style={[styles.card, styles.list, Shadow.card]}>
              {items.map((item, i) => (
                <HistoryRow key={item.id} item={item} first={i === 0} />
              ))}
            </View>
          ) : (
            <ScheduleEmpty
              Icon={StarIcon}
              title="No points yet"
              hint="Merits and demerits from your teachers show here."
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

function Summary({ data }: { data: StudentSelfBehaviourDto }) {
  const { colors } = useTheme();
  const house = data.house;
  const houseColour = validColour(house?.colour) ?? colors.primary;
  const next = data.nextMilestone;
  const progress = next && next.threshold > 0 ? Math.max(0, Math.min(1, data.net / next.threshold)) : 1;

  return (
    <View style={[styles.card, Shadow.card]}>
      <View style={styles.summaryTop}>
        <View style={styles.flex}>
          <Text style={styles.label} color={Palette.text.tertiary}>
            This year
          </Text>
          <Text style={styles.big} color={colors.primary}>
            {signed(data.net)}
          </Text>
        </View>
        {house?.name ? (
          <View style={[styles.house, { backgroundColor: `${houseColour}1F` }]}>
            <TrophyIcon size={18} weight="fill" color={houseColour} />
            <View>
              <Text style={styles.houseName} color={Palette.text.primary}>
                {house.name}
              </Text>
              {house.rank ? (
                <Text style={styles.meta} color={Palette.text.secondary}>
                  {`${ordinal(house.rank)}${house.houseCount ? ` of ${house.houseCount}` : ""}`}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.counts}>
        <View style={styles.count}>
          <Text style={styles.countValue} color={Palette.status.success.fg}>
            {`+${data.meritPoints}`}
          </Text>
          <Text style={styles.meta} color={Palette.text.tertiary}>
            {`${data.meritCount} ${data.meritCount === 1 ? "merit" : "merits"}`}
          </Text>
        </View>
        <View style={styles.count}>
          <Text style={styles.countValue} color={Palette.status.danger.fg}>
            {`-${data.demeritPoints}`}
          </Text>
          <Text style={styles.meta} color={Palette.text.tertiary}>
            {`${data.demeritCount} ${data.demeritCount === 1 ? "demerit" : "demerits"}`}
          </Text>
        </View>
      </View>

      {next ? (
        <View style={styles.next}>
          <Text style={styles.meta} color={Palette.text.secondary}>
            {`${next.remaining} more ${next.remaining === 1 ? "point" : "points"} to ${next.name ?? "your next certificate"}`}
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function HistoryRow({ item, first }: { item: StudentSelfBehaviourItemDto; first: boolean }) {
  const merit = item.kind !== 2;
  const amount = Math.abs(item.signed || item.points || 0);
  const label = `${merit ? "+" : "-"}${amount}`;
  const meta = [item.category, item.awardedBy, item.date ? formatSchoolDate(item.date, false) : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <View
      style={[styles.row, !first && styles.rowBorder]}
      accessible
      accessibilityLabel={`${label} ${amount === 1 ? "point" : "points"}, ${item.reason ?? ""}. ${meta}`}
    >
      <View
        style={[
          styles.points,
          { backgroundColor: merit ? Palette.status.success.tint : Palette.status.danger.tint },
        ]}
      >
        <Text style={styles.pointsText} color={merit ? Palette.status.success.fg : Palette.status.danger.fg}>
          {label}
        </Text>
      </View>
      <View style={styles.flex}>
        <Text style={styles.rowTitle} color={Palette.text.primary}>
          {item.reason || (merit ? "Merit" : "Demerit")}
        </Text>
        {meta ? (
          <Text style={styles.meta} color={Palette.text.tertiary}>
            {meta}
          </Text>
        ) : null}
        {item.note ? (
          <Text style={styles.note} color={Palette.text.secondary}>
            {item.note}
          </Text>
        ) : null}
      </View>
    </View>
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
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 15, gap: 12 },
  list: { paddingVertical: 4, gap: 0 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  summaryTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { fontSize: 12.5, fontWeight: "600" },
  big: { fontSize: 36, fontWeight: "800" },
  house: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  houseName: { fontSize: 14, fontWeight: "700" },
  counts: { flexDirection: "row", gap: 12 },
  count: { flex: 1, backgroundColor: Palette.surface.subtle, borderRadius: 12, padding: 10, gap: 1 },
  countValue: { fontSize: 18, fontWeight: "800" },
  next: { gap: 6 },
  track: { height: 6, borderRadius: 3, backgroundColor: Palette.status.neutral.tint, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  cert: { flexDirection: "row", alignItems: "center", gap: 10 },
  section: { fontSize: 13, fontWeight: "600", marginTop: 4 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 11 },
  rowBorder: { borderTopWidth: 1, borderTopColor: Palette.border.divider },
  points: { minWidth: 44, alignItems: "center", borderRadius: 10, paddingVertical: 6 },
  pointsText: { fontSize: 14, fontWeight: "800" },
  rowTitle: { fontSize: 14.5, fontWeight: "600" },
  meta: { fontSize: 12.5 },
  note: { fontSize: 13, fontStyle: "italic", marginTop: 2 },
});
