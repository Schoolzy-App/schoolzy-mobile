import type { RouteProp } from "@react-navigation/native";
import { useRoute } from "@react-navigation/native";
import React from "react";
import { StyleSheet, View } from "react-native";

import { ReviewQuestionView } from "@/components/questions/ReviewQuestionView";
import { MyFiles, ScoreCard } from "@/components/student/WorkParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Spacing } from "@/constants/tokens";
import { useStudentHomeworkGrade } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";

/**
 * The student's turned-in homework (`homeworks/submissions/{id}/grade`):
 * score and feedback once graded, their files, and their answers. The
 * answer key shows only after the teacher grades it.
 */
export default function StudentHomeworkGradeScreen() {
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentHomeworkGrade">>();
  const query = useStudentHomeworkGrade(params.submissionId);
  const g = query.data;

  return (
    <ScreenTemplate title="My homework" scrollHeader>
      <View style={styles.content}>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {g ? (
            <>
              <View style={styles.head}>
                <Text style={styles.subject} color={Palette.text.tertiary}>
                  {g.subjectName}
                </Text>
                <Text style={styles.title} color={Palette.text.primary}>
                  {g.title}
                </Text>
              </View>
              <ScoreCard
                graded={g.isGraded}
                score={g.score}
                total={g.totalPoints}
                feedback={g.teacherFeedback}
                submittedAt={g.submittedAt}
              />
              <MyFiles files={g.files} />
              {g.questions.length ? (
                <Text style={styles.section} color={Palette.text.secondary}>
                  {g.isGraded ? "Your answers" : "Your answers (the right answers show once it's graded)"}
                </Text>
              ) : null}
              {g.questions.map((q) => (
                <ReviewQuestionView key={q.questionId} q={q} />
              ))}
            </>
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
    gap: 12,
  },
  head: { gap: 2, paddingHorizontal: 2 },
  subject: { fontSize: 12.5, fontWeight: "600" },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 26 },
  section: { fontSize: 13, fontWeight: "600", marginTop: 4 },
});
