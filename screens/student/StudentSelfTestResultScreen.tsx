import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ArrowClockwiseIcon } from "phosphor-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";

import FormButton from "@/components/FormButton";
import { ReviewQuestionView } from "@/components/questions/ReviewQuestionView";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentSelfTestResult } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";

import { DIFFICULTY_LABEL } from "./StudentSelfTestsScreen";

/**
 * A practice test's result (`self-tests/{id}/result`): scored straight away,
 * always with the right answers, explanations and model answers for short
 * answers and essays (which aren't scored, so the student checks them).
 */
export default function StudentSelfTestResultScreen() {
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentSelfTestResult">>();
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const { colors } = useTheme();
  const query = useStudentSelfTestResult(params.id);
  const r = query.data;
  const pct = r?.scorePercent;

  return (
    <ScreenTemplate title="Practice result" scrollHeader>
      <View style={styles.content}>
        {params.timeUp ? (
          <View style={[styles.notice, { backgroundColor: Palette.status.warning.tint }]}>
            <Text style={styles.noticeText} color={Palette.status.warning.fg}>
              Time ran out before your answers were sent, so this test was closed without them.
            </Text>
          </View>
        ) : null}
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {r ? (
            <>
              <View style={[styles.card, Shadow.card]}>
                <Text style={styles.label} color={Palette.text.tertiary}>
                  {`${r.subjectName} · ${r.difficulty ? DIFFICULTY_LABEL[r.difficulty] : "Any level"}`}
                </Text>
                <Text style={styles.big} color={colors.primary}>
                  {pct == null ? "—" : `${Math.round(pct)}%`}
                </Text>
                <Text style={styles.meta} color={Palette.text.secondary}>
                  {r.scorableCount
                    ? `${r.correctCount} of ${r.scorableCount} right`
                    : "Nothing to score automatically"}
                  {r.questionsCount > r.scorableCount
                    ? ` · ${r.questionsCount - r.scorableCount} to check yourself`
                    : ""}
                </Text>
                <View style={styles.track}>
                  <View
                    style={[styles.fill, { width: `${Math.max(0, Math.min(100, pct ?? 0))}%`, backgroundColor: colors.primary }]}
                  />
                </View>
              </View>

              <FormButton
                label="Practise again"
                Icon={ArrowClockwiseIcon}
                variant="outline"
                color={colors.primary}
                onPress={() => navigation.replace("StudentSelfTestNew")}
              />

              <Text style={styles.section} color={Palette.text.secondary}>
                Answers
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
  notice: { borderRadius: 14, padding: 13 },
  noticeText: { fontSize: 14, fontWeight: "600", lineHeight: 20 },
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 16, gap: 6 },
  label: { fontSize: 12.5, fontWeight: "600" },
  big: { fontSize: 40, fontWeight: "800" },
  meta: { fontSize: 13.5 },
  track: { height: 6, borderRadius: 3, backgroundColor: Palette.status.neutral.tint, overflow: "hidden", marginTop: 4 },
  fill: { height: 6, borderRadius: 3 },
  section: { fontSize: 13, fontWeight: "600", marginTop: 4 },
});
