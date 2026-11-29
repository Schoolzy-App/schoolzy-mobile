import type { RouteProp } from "@react-navigation/native";
import { useRoute } from "@react-navigation/native";
import { CheckCircleIcon } from "phosphor-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";

import { ReviewQuestionView } from "@/components/questions/ReviewQuestionView";
import { ScoreCard } from "@/components/student/WorkParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Spacing } from "@/constants/tokens";
import { useStudentExamResult } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";

/**
 * The student's exam once submitted (`exams/submissions/{id}/grade`): marks,
 * feedback and the answer key once graded; their own answers before that.
 */
export default function StudentExamResultScreen() {
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentExamResult">>();
  const query = useStudentExamResult(params.submissionId);
  const r = query.data;

  return (
    <ScreenTemplate title="Exam result" scrollHeader>
      <View style={styles.content}>
        {params.justSubmitted ? (
          <View style={styles.sent}>
            <CheckCircleIcon size={22} weight="fill" color={Palette.status.success.fg} />
            <Text style={styles.sentText} color={Palette.status.success.fg}>
              Your exam was submitted.
            </Text>
          </View>
        ) : null}
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {r ? (
            <>
              <View style={styles.head}>
                <Text style={styles.subject} color={Palette.text.tertiary}>
                  {r.subjectName}
                </Text>
                <Text style={styles.title} color={Palette.text.primary}>
                  {r.title}
                </Text>
              </View>
              <ScoreCard
                graded={r.isGraded}
                score={r.score}
                total={r.totalMarks}
                feedback={r.teacherFeedback}
                submittedAt={r.submittedAt}
                label="Mark"
              />
              <Text style={styles.section} color={Palette.text.secondary}>
                {r.isGraded ? "Your answers" : "Your answers (the right answers show once it's graded)"}
              </Text>
              {r.questions.map((q) => (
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
  sent: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Palette.status.success.tint, borderRadius: 14, padding: 12 },
  sentText: { fontSize: 14.5, fontWeight: "600" },
  head: { gap: 2, paddingHorizontal: 2 },
  subject: { fontSize: 12.5, fontWeight: "600" },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 26 },
  section: { fontSize: 13, fontWeight: "600", marginTop: 4 },
});
