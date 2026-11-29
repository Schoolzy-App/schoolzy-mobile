import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CaretRightIcon, NotebookIcon } from "phosphor-react-native";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import FilterChips from "@/components/FilterChips";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { formatSchoolDate } from "@/components/student/ClassroomParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useStudentHomeworks } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { StudentStackParamList } from "@/navigation/types";
import type { HomeworkListItemDto, HomeworkStatus } from "@/types/api";

import { LoadMore } from "./StudentAttendanceScreen";

const HOMEWORK_STATUS: Record<HomeworkStatus, { label: string; fg: string; bg: string }> = {
  assigned: { label: "To do", fg: Palette.status.info.fg, bg: Palette.status.info.tint },
  missing: { label: "Missing", fg: Palette.status.danger.fg, bg: Palette.status.danger.tint },
  turnedIn: { label: "Turned in", fg: Palette.status.neutral.fg, bg: Palette.status.neutral.tint },
  graded: { label: "Graded", fg: Palette.status.success.fg, bg: Palette.status.success.tint },
};

type Filter = "open" | "done" | "all";

const isOpen = (h: HomeworkListItemDto) => h.status === "assigned" || h.status === "missing";

/** Every homework of the class this year (`student/homeworks`), newest first. */
export default function StudentHomeworksScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const query = useStudentHomeworks();
  useRefetchOnRefocus(query.refetch);
  const [filter, setFilter] = useState<Filter>("open");
  const all = query.data?.pages.flatMap((p) => p.items) ?? [];
  const items = filter === "all" ? all : all.filter((h) => (filter === "open" ? isOpen(h) : !isOpen(h)));

  return (
    <ScreenTemplate title="Homework" scrollHeader>
      <View style={styles.content}>
        <FilterChips<Filter>
          size="sm"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "open", label: "To do", count: all.filter(isOpen).length },
            { value: "done", label: "Done", count: all.filter((h) => !isOpen(h)).length },
            { value: "all", label: "All", count: all.length },
          ]}
        />
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {items.length ? (
            items.map((h) => {
              const s = HOMEWORK_STATUS[h.status] ?? HOMEWORK_STATUS.assigned;
              const label =
                h.status === "graded" && h.score != null
                  ? `${h.score}${h.totalPoints != null ? `/${h.totalPoints}` : ""}`
                  : s.label;
              return (
                <Pressable
                  key={h.id}
                  onPress={() => navigation.navigate("StudentHomework", { id: h.id, title: h.title })}
                  accessibilityRole="button"
                  accessibilityLabel={`${h.title}, ${h.subjectName}, ${s.label}`}
                  style={({ pressed }) => [styles.row, Shadow.card, pressed && styles.pressed]}
                >
                  <View style={styles.flex}>
                    <Text style={styles.title} color={Palette.text.primary} numberOfLines={2}>
                      {h.title}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.secondary} numberOfLines={1}>
                      {[h.subjectName, h.endDate ? `Due ${formatSchoolDate(h.endDate)}` : "No due date"].join(" · ")}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.tertiary}>
                      {[
                        h.questionsCount
                          ? `${h.questionsCount} ${h.questionsCount === 1 ? "question" : "questions"}`
                          : "Files only",
                        h.attachmentsCount
                          ? `${h.attachmentsCount} ${h.attachmentsCount === 1 ? "file" : "files"} from your teacher`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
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
            <ScheduleEmpty
              Icon={NotebookIcon}
              title={filter === "open" ? "All caught up" : "Nothing here"}
              hint={filter === "open" ? "No homework to do right now." : "Homework you turn in shows here."}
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
