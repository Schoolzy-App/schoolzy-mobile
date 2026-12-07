import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { StyleSheet, View } from "react-native";

import { GradedList, AverageBadge } from "@/components/student/GradesParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing, Type } from "@/constants/tokens";
import { useStudentGrades } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<StudentStackParamList, "StudentGrades">;

/** Every subject's homework and exams with scores and the subject average, like the web Grades page. */
export default function StudentGradesScreen({ navigation }: Props) {
  const grades = useStudentGrades();
  const subjects = grades.data?.subjects ?? [];

  return (
    <ScreenTemplate title="My grades" onBack={() => navigation.goBack()}>
      <View style={styles.content}>
        <QueryState
          isLoading={grades.isLoading}
          error={grades.error}
          onRetry={grades.refetch}
          isEmpty={!subjects.length}
          emptyMessage="No subjects yet."
        >
          {subjects.map((subject) => (
            <View key={subject.subjectId} style={[styles.card, Shadow.card]}>
              <View style={styles.head}>
                <View style={[styles.dot, { backgroundColor: subject.colorHex }]} />
                <Text style={[Type.cardHeading, styles.flex]} color={Palette.text.primary}>
                  {subject.name}
                </Text>
                <AverageBadge value={subject.averagePercent} color={subject.colorHex} />
              </View>
              <GradedList items={subject.items} />
            </View>
          ))}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    padding: 14,
    gap: 10,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  flex: { flex: 1 },
});
