import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import { HourglassIcon } from "phosphor-react-native";
import React, { useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";

import FormButton from "@/components/FormButton";
import { TimedFooter, TimedQuestions, useTimedAnswering } from "@/components/questions/TimedAnswering";
import { TeacherFiles } from "@/components/student/WorkParts";
import { Loader, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { queryKeys, useStudentExamSession } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import { studentSelfApi } from "@/services/api";
import { ApiError, type ExamSessionDto } from "@/types/api";
import { fromQuestionDto } from "@/types/questions";
import { createIdempotencyKey } from "@/utils/idempotency";

type Nav = NativeStackNavigationProp<StudentStackParamList>;

const START_ERRORS: Record<string, string> = {
  timeUp: "Time is up for this exam. Your answers couldn't be sent in time, so nothing was saved.",
  alreadySubmitted: "You've already submitted this exam.",
  examNotOpenYet: "This exam isn't open yet.",
  examEnded: "This exam has ended.",
  examClosed: "Your teacher closed this exam.",
};

/**
 * Taking an exam. Opening this screen calls `start`, which starts the exam
 * or resumes it with the same deadline and question order, so it's also the
 * way back after the app was killed. Answers live on the phone until sent.
 */
export default function StudentExamTakeScreen() {
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentExamTake">>();
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const session = useStudentExamSession(params.id);

  if (session.isLoading) {
    return (
      <ScreenTemplate title={params.title ?? "Exam"} scrollHeader>
        <View style={styles.center}>
          <Loader />
        </View>
      </ScreenTemplate>
    );
  }

  if (session.error || !session.data) {
    const code = session.error instanceof ApiError ? session.error.errors[0] : undefined;
    return (
      <ScreenTemplate title={params.title ?? "Exam"} scrollHeader>
        <View style={styles.content}>
          <View style={styles.stopped}>
            <HourglassIcon size={40} color={Palette.text.tertiary} />
            <Text style={styles.stoppedText} color={Palette.text.primary}>
              {(code && START_ERRORS[code]) ?? "Couldn't open the exam. Check your connection."}
            </Text>
          </View>
          {!code ? (
            <FormButton label="Try again" color={colors.primary} onPress={() => void session.refetch()} />
          ) : (
            <FormButton label="Back to the exam" variant="outline" color={colors.primary} onPress={() => navigation.goBack()} />
          )}
        </View>
      </ScreenTemplate>
    );
  }

  return <Taking examId={params.id} title={params.title} session={session.data} />;
}

function Taking({
  examId,
  title,
  session,
}: {
  examId: number;
  title?: string;
  session: ExamSessionDto & { receivedAt: number };
}) {
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();
  const questions = useMemo(() => session.questions.map(fromQuestionDto), [session.questions]);
  // One key for this attempt: a retry after a lost response replays the first answer.
  const keyRef = useRef(createIdempotencyKey());

  const t = useTimedAnswering({
    session: { ...session, questions },
    draftKey: `exam-${examId}-${session.submissionId}`,
    submitLabel: "Submit exam",
    submit: (answers) => studentSelfApi.submitExam(examId, answers, keyRef.current),
    onSubmitted: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.all });
      navigation.replace("StudentExamResult", { submissionId: session.submissionId, title, justSubmitted: true });
    },
    onTimeUp: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.all });
      navigation.replace("StudentExam", { id: examId, title });
    },
  });

  return (
    <ScreenTemplate title={title ?? "Exam"} bottomContent={<TimedFooter t={t} />}>
      <View style={styles.content}>
        <TeacherFiles files={session.attachments} />
        <TimedQuestions t={t} />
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
  center: { paddingTop: 80 },
  stopped: { alignItems: "center", gap: 14, paddingVertical: 40, paddingHorizontal: 12 },
  stoppedText: { fontSize: 16, textAlign: "center", lineHeight: 23 },
});
