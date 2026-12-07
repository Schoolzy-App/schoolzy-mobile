import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CaretRightIcon, ExamIcon } from "phosphor-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { EXAM_STATE, examWindow, minutesLabel } from "@/components/student/ExamParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useStudentExams } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { StudentStackParamList } from "@/navigation/types";

import { LoadMore } from "./StudentAttendanceScreen";

/** The class's exams this year (`student/exams`), with each one's state. */
export default function StudentExamsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const query = useStudentExams();
  useRefetchOnRefocus(query.refetch);
  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <ScreenTemplate title="Exams" scrollHeader>
      <View style={styles.content}>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {items.length ? (
            items.map((e) => {
              const s = EXAM_STATE[e.state] ?? EXAM_STATE.open;
              const label =
                e.state === "graded" && e.score != null
                  ? `${e.score}${e.totalMarks != null ? `/${e.totalMarks}` : ""}`
                  : s.label;
              return (
                <Pressable
                  key={e.id}
                  onPress={() => navigation.navigate("StudentExam", { id: e.id, title: e.title })}
                  accessibilityRole="button"
                  accessibilityLabel={`${e.title}, ${e.subjectName}, ${s.label}`}
                  style={({ pressed }) => [styles.row, Shadow.card, pressed && styles.pressed]}
                >
                  <View style={styles.flex}>
                    <Text style={styles.title} color={Palette.text.primary} numberOfLines={2}>
                      {e.title}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.secondary} numberOfLines={1}>
                      {`${e.subjectName} · ${minutesLabel(e.durationMinutes)}`}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.tertiary} numberOfLines={2}>
                      {examWindow(e.startDate, e.endDate)}
                    </Text>
                  </View>
                  <View style={[styles.pill, { backgroundColor: s.bg }]}>
                    <Text style={styles.pillText} color={s.fg}>
                      {label}
                    </Text>
                  </View>
                  <CaretRightIcon size={14} color={Palette.text.chevron} />
                </Pressable>
              );
            })
          ) : (
            <ScheduleEmpty Icon={ExamIcon} title="No exams yet" hint="Exams your teachers publish show here." />
          )}
          {query.hasNextPage ? (
            <LoadMore loading={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()} />
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  title: { fontSize: 15, fontWeight: "600" },
  meta: { fontSize: 12.5 },
  pill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: "700" },
});
