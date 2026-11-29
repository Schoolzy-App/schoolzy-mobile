import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ClassworkRow, SectionLabel } from "@/components/student/ClassroomParts";
import { QueryState, ScreenTemplate, SegmentedTabs } from "@/components/ui";
import { Spacing } from "@/constants/tokens";
import { useStudentTodo } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { StudentStackParamList, StudentTabParamList, StudentTodoTab } from "@/navigation/types";
import { classworkRoute } from "@/utils/studentRoutes";
import type { TodoBucket, TodoRowDto } from "@/types/api";

type Props = BottomTabScreenProps<StudentTabParamList, "StudentTodo">;

const TABS: { value: StudentTodoTab; label: string }[] = [
  { value: "assigned", label: "Assigned" },
  { value: "missing", label: "Missing" },
  { value: "done", label: "Done" },
];

const BUCKET_LABEL: Record<TodoBucket, string> = {
  thisWeek: "This week",
  nextWeek: "Next week",
  later: "Later",
  noDueDate: "No due date",
  past: "Past",
};

const BUCKET_ORDER: TodoBucket[] = ["thisWeek", "nextWeek", "later", "noDueDate", "past"];

const EMPTY: Record<StudentTodoTab, string> = {
  assigned: "Nothing assigned right now.",
  missing: "No missing work. Well done!",
  done: "Nothing handed in yet.",
};

/** Homework and exams across subjects, like the web To-do: Assigned / Missing / Done. */
export default function StudentTodoScreen({ navigation, route }: Props) {
  const [tab, setTab] = useState<StudentTodoTab>(route.params?.tab ?? "assigned");
  const todo = useStudentTodo();
  useRefetchOnRefocus(todo.refetch);

  // Home's counters open this tab on a given segment. The param is applied
  // once and then cleared, so the same counter works again next time.
  const requested = route.params?.tab;
  if (requested && requested !== tab) setTab(requested);
  useEffect(() => {
    if (requested) navigation.setParams({ tab: undefined });
  }, [navigation, requested]);

  const rows: TodoRowDto[] = todo.data?.[tab] ?? [];
  const counts = {
    assigned: todo.data?.assigned.length ?? 0,
    missing: todo.data?.missing.length ?? 0,
    done: todo.data?.done.length ?? 0,
  };

  return (
    <ScreenTemplate title="To-do" scrollHeader hideBack>
      <View style={styles.content}>
        <SegmentedTabs
          tabs={TABS.map((t) => ({
            value: t.value,
            label: counts[t.value] ? `${t.label} (${counts[t.value]})` : t.label,
          }))}
          value={tab}
          onChange={setTab}
        />

        <QueryState
          isLoading={todo.isLoading}
          error={todo.error}
          onRetry={todo.refetch}
          isEmpty={!rows.length}
          emptyMessage={EMPTY[tab]}
        >
          {tab === "assigned" ? (
            BUCKET_ORDER.map((bucket) => {
              const inBucket = rows.filter((r) => r.bucket === bucket);
              if (!inBucket.length) return null;
              return (
                <View key={bucket} style={styles.group}>
                  <SectionLabel>{BUCKET_LABEL[bucket]}</SectionLabel>
                  {inBucket.map((row) => (
                    <Row key={`${row.item.kind}-${row.item.id}`} row={row} />
                  ))}
                </View>
              );
            })
          ) : (
            <View style={styles.group}>
              {rows.map((row) => (
                <Row key={`${row.item.kind}-${row.item.id}`} row={row} />
              ))}
            </View>
          )}
        </QueryState>

      </View>
    </ScreenTemplate>
  );
}

function Row({ row }: { row: TodoRowDto }) {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const route = classworkRoute(row.item.kind, row.item.id, row.item.title);
  return (
    <ClassworkRow
      item={row.item}
      colorHex={row.colorHex}
      subjectName={row.subjectName}
      onPress={route ? () => navigation.navigate(route.screen, route.params) : undefined}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 12,
  },
  group: { gap: 10 },
});
