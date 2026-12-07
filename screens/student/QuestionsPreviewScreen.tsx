import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

import { QuestionView } from "@/components/questions/QuestionView";
import { ScreenTemplate, Text } from "@/components/ui";
import { Palette, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { DEMO_QUESTIONS as DEMO_QUESTION_DTOS } from "@/services/demo/demoQuestions";
import { type AnswerDraft, fromQuestionDto } from "@/types/questions";
import { isAnswered, toAnswersBody } from "@/utils/questionAnswers";

const DEMO_QUESTIONS = DEMO_QUESTION_DTOS.map(fromQuestionDto);

/**
 * Demo mode only: every question type with live answers and the submit body
 * they'd produce. A place to review the shared question components before the
 * homework / exam / self-test endpoints exist. Not mounted outside demo mode.
 */
export default function QuestionsPreviewScreen() {
  const { colors } = useTheme();
  const [answers, setAnswers] = useState<Record<number, AnswerDraft>>({});
  const answered = DEMO_QUESTIONS.filter((q) => isAnswered(q, answers[q.id])).length;
  const total = DEMO_QUESTIONS.length;

  return (
    <ScreenTemplate title="Question types (demo)">
      <View style={styles.content}>
        <View style={styles.progressRow}>
          <Text style={styles.progressText} color={Palette.text.secondary}>
            {answered} of {total} answered
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(answered / total) * 100}%`, backgroundColor: colors.primary }]} />
          </View>
        </View>

        {DEMO_QUESTIONS.map((q, i) => (
          <QuestionView
            key={q.id}
            question={q}
            number={i + 1}
            answer={answers[q.id]}
            onChange={(a) => setAnswers((prev) => ({ ...prev, [q.id]: a }))}
          />
        ))}

        <Text style={styles.label} color={Palette.text.tertiary}>
          Submit body (homework, exams and self-tests)
        </Text>
        <Text style={styles.code} color={Palette.text.secondary} selectable>
          {JSON.stringify({ answers: toAnswersBody(DEMO_QUESTIONS, answers) }, null, 1)}
        </Text>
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
  progressRow: { gap: 6 },
  progressText: { fontSize: 13, fontWeight: "600" },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.status.neutral.tint,
    overflow: "hidden",
  },
  fill: { height: 6, borderRadius: 3 },
  label: { fontSize: 12, fontWeight: "600", marginTop: 8 },
  code: { fontFamily: "monospace", fontSize: 11 },
});
