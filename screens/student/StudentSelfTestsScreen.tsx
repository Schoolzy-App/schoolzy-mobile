import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CaretRightIcon, PlusIcon, TargetIcon } from "phosphor-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import FormButton from "@/components/FormButton";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentSelfTests } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { StudentStackParamList } from "@/navigation/types";
import type { SelfTestHistoryItemDto, SelfTestProgressDto } from "@/types/api";

import { LoadMore } from "./StudentAttendanceScreen";

export const DIFFICULTY_LABEL: Record<string, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const pct = (v: number | null | undefined) => (v == null ? "—" : `${Math.round(v)}%`);

/**
 * Practice tests (`student/self-tests`): the student's progress, per-subject
 * scores and their tests, newest first. Only the student sees these.
 */
export default function StudentSelfTestsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const { colors } = useTheme();
  const query = useStudentSelfTests();
  useRefetchOnRefocus(query.refetch);
  const progress = query.data?.pages[0]?.progress;
  const history = query.data?.pages.flatMap((p) => p.history.items) ?? [];

  const open = (t: SelfTestHistoryItemDto) =>
    t.isSubmitted
      ? navigation.navigate("StudentSelfTestResult", { id: t.id })
      : navigation.navigate("StudentSelfTestTake", { id: t.id });

  return (
    <ScreenTemplate title="Practice tests" scrollHeader>
      <View style={styles.content}>
        <FormButton
          label="New practice test"
          Icon={PlusIcon}
          color={colors.primary}
          onPress={() => navigation.navigate("StudentSelfTestNew")}
        />
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {progress && progress.completedTests > 0 ? <Progress p={progress} /> : null}

          <Text style={styles.section} color={Palette.text.secondary}>
            Your tests
          </Text>
          {history.length ? (
            history.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => open(t)}
                accessibilityRole="button"
                accessibilityLabel={`${t.subjectName}, ${t.isSubmitted ? `score ${pct(t.scorePercent)}` : "not finished"}`}
                style={({ pressed }) => [styles.row, Shadow.card, pressed && styles.pressed]}
              >
                <View style={styles.flex}>
                  <Text style={styles.rowTitle} color={Palette.text.primary}>
                    {t.subjectName}
                  </Text>
                  <Text style={styles.meta} color={Palette.text.tertiary}>
                    {[
                      `${t.questionsCount} questions`,
                      t.difficulty ? DIFFICULTY_LABEL[t.difficulty] : "Any level",
                      new Date(t.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
                    ].join(" · ")}
                  </Text>
                </View>
                {t.isSubmitted ? (
                  <View style={styles.score}>
                    <Text style={styles.scoreText} color={colors.primary}>
                      {pct(t.scorePercent)}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.tertiary}>
                      {`${t.correctCount}/${t.scorableCount}`}
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.pill, { backgroundColor: Palette.status.warning.tint }]}>
                    <Text style={styles.pillText} color={Palette.status.warning.fg}>
                      Continue
                    </Text>
                  </View>
                )}
                <CaretRightIcon size={14} color={Palette.text.chevron} />
              </Pressable>
            ))
          ) : (
            <ScheduleEmpty
              Icon={TargetIcon}
              title="No practice tests yet"
              hint="Pick a subject and how many questions, and check what you know."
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

function Progress({ p }: { p: SelfTestProgressDto }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, Shadow.card]}>
      <View style={styles.stats}>
        <Stat label="Tests" value={String(p.completedTests)} />
        <Stat label="Questions" value={String(p.questionsAnswered)} />
        <Stat label="Average" value={pct(p.averageScore)} color={colors.primary} />
        <Stat label="Best" value={pct(p.bestScore)} color={Palette.status.success.fg} />
      </View>
      {p.subjects.map((s) => (
        <View key={s.subjectId} style={styles.subject}>
          <View style={styles.flex}>
            <Text style={styles.rowTitle} color={Palette.text.primary}>
              {s.name}
            </Text>
            <Text style={styles.meta} color={Palette.text.tertiary}>
              {`${s.attempts} ${s.attempts === 1 ? "test" : "tests"} · best ${pct(s.bestScore)}`}
            </Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                { width: `${Math.max(0, Math.min(100, s.averageScore ?? 0))}%`, backgroundColor: colors.primary },
              ]}
            />
          </View>
          <Text style={styles.avg} color={Palette.text.secondary}>
            {pct(s.averageScore)}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Stat({ label, value, color = Palette.text.primary }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} color={color}>
        {value}
      </Text>
      <Text style={styles.meta} color={Palette.text.tertiary}>
        {label}
      </Text>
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
  pressed: { opacity: 0.7 },
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 15, gap: 12 },
  stats: { flexDirection: "row" },
  stat: { flex: 1, alignItems: "center", gap: 1 },
  statValue: { fontSize: 20, fontWeight: "800" },
  subject: { flexDirection: "row", alignItems: "center", gap: 10 },
  track: { width: 70, height: 6, borderRadius: 3, backgroundColor: Palette.status.neutral.tint, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  avg: { width: 40, textAlign: "right", fontSize: 13, fontWeight: "600" },
  section: { fontSize: 13, fontWeight: "600", marginTop: 6 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  rowTitle: { fontSize: 15, fontWeight: "600" },
  meta: { fontSize: 12.5 },
  score: { alignItems: "flex-end" },
  scoreText: { fontSize: 18, fontWeight: "800" },
  pill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: "700" },
});
