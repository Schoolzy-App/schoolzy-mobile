import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  CalendarBlankIcon,
  ClockIcon,
  type Icon,
  ListNumbersIcon,
  PlayIcon,
  TrophyIcon,
} from "phosphor-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";

import FormButton from "@/components/FormButton";
import { EXAM_STATE, examWindow, minutesLabel } from "@/components/student/ExamParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentExam } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { StudentStackParamList } from "@/navigation/types";
import type { ExamDetailDto } from "@/types/api";
import { confirmAction } from "@/utils/confirm";

/**
 * One exam before, during or after it (`student/exams/{id}`, header only).
 * What it offers depends on the server's `state`: not open yet, Start,
 * Resume, time up, waiting for a grade, the result, closed or ended.
 */
export default function StudentExamScreen() {
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentExam">>();
  const query = useStudentExam(params.id);
  useRefetchOnRefocus(query.refetch);

  return (
    <ScreenTemplate title="Exam" scrollHeader>
      <View style={styles.content}>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {query.data ? <ExamBody exam={query.data} /> : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function ExamBody({ exam }: { exam: ExamDetailDto }) {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const { colors } = useTheme();
  const s = EXAM_STATE[exam.state] ?? EXAM_STATE.open;

  const start = () =>
    confirmAction(
      "Start the exam?",
      exam.durationMinutes
        ? `You'll have ${minutesLabel(exam.durationMinutes)}. The timer starts now and keeps running if you leave the app.`
        : "The exam has no time limit, but it closes at its end date.",
      "Start",
      () => navigation.navigate("StudentExamTake", { id: exam.id, title: exam.title }),
    );

  const message: Partial<Record<ExamDetailDto["state"], string>> = {
    notOpenYet: exam.startDate ? `This exam opens ${examWindow(exam.startDate, null).replace("Opens ", "")}.` : "This exam isn't open yet.",
    timeUp: "Time ran out before your answers were sent, so nothing was saved. Talk to your teacher.",
    submitted: "You've submitted this exam. Your teacher hasn't graded it yet.",
    closed: "Your teacher closed this exam before you submitted it.",
    ended: "This exam has ended. You didn't start it.",
  };

  return (
    <>
      <View style={[styles.card, Shadow.card]}>
        <View style={styles.titleRow}>
          <Text style={styles.subject} color={Palette.text.tertiary}>
            {exam.subjectName}
          </Text>
          <View style={[styles.pill, { backgroundColor: s.bg }]}>
            <Text style={styles.pillText} color={s.fg}>
              {s.label}
            </Text>
          </View>
        </View>
        <Text style={styles.title} color={Palette.text.primary}>
          {exam.title}
        </Text>
        <Line Icon={ClockIcon}>{minutesLabel(exam.durationMinutes)}</Line>
        <Line Icon={ListNumbersIcon}>
          {[`${exam.questionCount} questions`, exam.totalMarks != null ? `${exam.totalMarks} marks` : null]
            .filter(Boolean)
            .join(" · ")}
        </Line>
        {exam.startDate || exam.endDate ? (
          <Line Icon={CalendarBlankIcon}>{examWindow(exam.startDate, exam.endDate)}</Line>
        ) : null}
        {exam.instructions?.trim() ? (
          <Text style={styles.body} color={Palette.text.body} selectable>
            {exam.instructions.trim()}
          </Text>
        ) : null}
      </View>

      {message[exam.state] ? (
        <View style={[styles.notice, { backgroundColor: s.bg }]}>
          <Text style={styles.noticeText} color={s.fg}>
            {message[exam.state]}
          </Text>
        </View>
      ) : null}

      {exam.state === "open" ? (
        <FormButton label="Start exam" Icon={PlayIcon} color={colors.primary} onPress={start} />
      ) : null}
      {exam.state === "inProgress" ? (
        <FormButton
          label="Resume exam"
          Icon={PlayIcon}
          color={colors.primary}
          onPress={() => navigation.navigate("StudentExamTake", { id: exam.id, title: exam.title })}
        />
      ) : null}
      {(exam.state === "submitted" || exam.state === "graded") && exam.submissionId ? (
        <FormButton
          label={exam.state === "graded" ? "See my result" : "See my answers"}
          Icon={TrophyIcon}
          color={colors.primary}
          variant={exam.state === "graded" ? "primary" : "outline"}
          onPress={() =>
            navigation.navigate("StudentExamResult", { submissionId: exam.submissionId as number, title: exam.title })
          }
        />
      ) : null}
    </>
  );
}

function Line({ Icon, children }: { Icon: Icon; children: string }) {
  return (
    <View style={styles.line}>
      <Icon size={16} color={Palette.text.tertiary} />
      <Text style={styles.lineText} color={Palette.text.secondary}>
        {children}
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
    gap: 12,
  },
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 16, gap: 8 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  subject: { fontSize: 12.5, fontWeight: "600" },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 26, marginBottom: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  lineText: { fontSize: 14, flex: 1 },
  body: { fontSize: 15, lineHeight: 22, marginTop: 4 },
  pill: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: "700" },
  notice: { borderRadius: 14, padding: 14 },
  noticeText: { fontSize: 14, fontWeight: "600", lineHeight: 20 },
});
