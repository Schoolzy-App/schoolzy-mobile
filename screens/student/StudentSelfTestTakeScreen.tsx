import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";

import FormButton from "@/components/FormButton";
import { TimedFooter, TimedQuestions, useTimedAnswering } from "@/components/questions/TimedAnswering";
import { Loader, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { queryKeys, useStudentSelfTest } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import { studentSelfApi } from "@/services/api";
import type { SelfTestTakeDto } from "@/types/api";
import { fromQuestionDto } from "@/types/questions";

import { DIFFICULTY_LABEL } from "./StudentSelfTestsScreen";

type Nav = NativeStackNavigationProp<StudentStackParamList>;

/**
 * Taking a practice test (`self-tests/{id}`), with the same timer rules as
 * exams. If the time ran out while the app was away, the server already
 * closed it (`isSubmitted`), so the result opens instead.
 */
export default function StudentSelfTestTakeScreen() {
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentSelfTestTake">>();
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const test = useStudentSelfTest(params.id);
  const closed = test.data?.isSubmitted;

  useEffect(() => {
    if (closed) navigation.replace("StudentSelfTestResult", { id: params.id });
  }, [closed, navigation, params.id]);

  if (test.isLoading || closed) {
    return (
      <ScreenTemplate title="Practice test" scrollHeader>
        <View style={styles.center}>
          <Loader />
        </View>
      </ScreenTemplate>
    );
  }
  if (test.error || !test.data) {
    return (
      <ScreenTemplate title="Practice test" scrollHeader>
        <View style={styles.content}>
          <Text style={styles.stopped} color={Palette.text.primary}>
            Couldn&apos;t open the test. Check your connection.
          </Text>
          <FormButton label="Try again" color={colors.primary} onPress={() => void test.refetch()} />
        </View>
      </ScreenTemplate>
    );
  }
  return <Taking id={params.id} test={test.data} />;
}

function Taking({ id, test }: { id: number; test: SelfTestTakeDto & { receivedAt: number } }) {
  const navigation = useNavigation<Nav>();
  const queryClient = useQueryClient();
  const questions = useMemo(() => test.questions.map(fromQuestionDto), [test.questions]);
  const done = (timeUp: boolean) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.student.selfTests() });
    navigation.replace("StudentSelfTestResult", { id, justSubmitted: !timeUp, timeUp });
  };

  const t = useTimedAnswering({
    session: { ...test, questions },
    draftKey: `selftest-${id}`,
    submitLabel: "Finish",
    submit: (answers) => studentSelfApi.submitSelfTest(id, answers),
    onSubmitted: () => done(false),
    onTimeUp: () => done(true),
  });

  const level = test.difficulty ? DIFFICULTY_LABEL[test.difficulty] : "Any level";
  return (
    <ScreenTemplate title={test.subjectName} bottomContent={<TimedFooter t={t} />}>
      <View style={styles.content}>
        <Text style={styles.meta} color={Palette.text.secondary}>
          {`Practice · ${level} · ${questions.length} questions`}
        </Text>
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
  stopped: { fontSize: 16, textAlign: "center", paddingVertical: 30 },
  meta: { fontSize: 13, fontWeight: "600" },
});
