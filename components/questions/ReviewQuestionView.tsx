import {
  CheckCircleIcon,
  CheckSquareIcon,
  CircleIcon,
  RadioButtonIcon,
  SquareIcon,
  XCircleIcon,
} from "phosphor-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette, Radius, Shadow } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { QUESTION_KIND_BY_API, type ReviewQuestionDto } from "@/types/questions";
import { QUESTION_KIND_LABEL } from "@/utils/questionAnswers";

/**
 * One answered question on a result screen (homework grade, exam result,
 * self-test result). Before grading the server sends every "correct" field
 * as null: the student sees their own answers only. After grading (and
 * always for self-tests) it shows right/wrong, the right answer, the model
 * answer and any explanation.
 */
export function ReviewQuestionView({ q }: { q: ReviewQuestionDto }) {
  const { colors } = useTheme();
  const kind = QUESTION_KIND_BY_API[q.type] ?? "shortAnswer";
  const handMarked = kind === "shortAnswer" || kind === "essay";
  const verdict =
    q.isCorrect === true
      ? { label: "Correct", fg: Palette.status.success.fg, bg: Palette.status.success.tint }
      : q.isCorrect === false
        ? { label: "Incorrect", fg: Palette.status.danger.fg, bg: Palette.status.danger.tint }
        : null;

  return (
    <View style={[styles.card, Shadow.card]}>
      <View style={styles.head}>
        <View style={styles.number}>
          <Text style={styles.numberText} color={Palette.text.secondary}>
            {q.number}
          </Text>
        </View>
        <Text style={styles.kind} color={Palette.text.tertiary} numberOfLines={1}>
          {QUESTION_KIND_LABEL[kind]}
        </Text>
        {q.marks != null ? (
          <Text style={styles.kind} color={Palette.text.secondary}>
            {q.marksAwarded != null ? `${q.marksAwarded}/${q.marks}` : `${q.marks} marks`}
          </Text>
        ) : null}
        {verdict ? (
          <View style={[styles.pill, { backgroundColor: verdict.bg }]}>
            <Text style={styles.pillText} color={verdict.fg}>
              {verdict.label}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.text} color={Palette.text.primary}>
        {q.text}
      </Text>

      {q.options?.length ? (
        <View style={styles.options}>
          {q.options.map((o) => {
            const multiple = kind === "multipleAnswers";
            const Mark = multiple ? (o.selected ? CheckSquareIcon : SquareIcon) : o.selected ? RadioButtonIcon : CircleIcon;
            const tone =
              o.isCorrect === true
                ? Palette.status.success
                : o.selected && o.isCorrect === false
                  ? Palette.status.danger
                  : null;
            return (
              <View
                key={o.id}
                style={[
                  styles.option,
                  o.selected && !tone && { borderColor: colors.primary },
                  tone && { borderColor: tone.fg, backgroundColor: tone.tint },
                ]}
                accessible
                accessibilityLabel={`${o.text}${o.selected ? ", your answer" : ""}${o.isCorrect ? ", correct answer" : ""}`}
              >
                <Mark size={20} weight={o.selected ? "fill" : "regular"} color={o.selected ? (tone?.fg ?? colors.primary) : Palette.text.chevron} />
                <Text style={styles.optionText} color={Palette.text.primary}>
                  {o.text}
                </Text>
                {o.isCorrect ? <CheckCircleIcon size={18} weight="fill" color={Palette.status.success.fg} /> : null}
              </View>
            );
          })}
        </View>
      ) : null}

      {kind === "trueFalse" || kind === "trueFalseCorrection" ? (
        <Line label="Your answer" value={q.trueFalseAnswer == null ? "Not answered" : q.trueFalseAnswer ? "True" : "False"} />
      ) : null}
      {(kind === "trueFalse" || kind === "trueFalseCorrection") && q.trueFalseCorrect != null ? (
        <Line label="Right answer" value={q.trueFalseCorrect ? "True" : "False"} good />
      ) : null}

      {kind === "trueFalseCorrection" || handMarked ? (
        <Line
          label={kind === "trueFalseCorrection" ? "Your correction" : "Your answer"}
          value={q.answerText?.trim() || (kind === "trueFalseCorrection" ? "None" : "Not answered")}
          block={kind === "essay"}
        />
      ) : null}
      {q.modelAnswer ? (
        <Line label={handMarked ? "Model answer" : "Correct sentence"} value={q.modelAnswer} good block={kind === "essay"} />
      ) : null}

      {q.matches?.length ? (
        <View style={styles.options}>
          {q.matches.map((m, i) => (
            <View key={i} style={styles.match}>
              <Text style={styles.matchLeft} color={Palette.text.primary}>
                {`${i + 1}. ${m.leftText}`}
              </Text>
              <View style={styles.matchRow}>
                {m.isCorrect === true ? (
                  <CheckCircleIcon size={16} weight="fill" color={Palette.status.success.fg} />
                ) : m.isCorrect === false ? (
                  <XCircleIcon size={16} weight="fill" color={Palette.status.danger.fg} />
                ) : null}
                <Text style={styles.matchChosen} color={m.chosenText ? Palette.text.secondary : Palette.text.tertiary}>
                  {m.chosenText ?? "Not answered"}
                </Text>
              </View>
              {m.isCorrect === false && m.correctText ? (
                <Text style={styles.matchCorrect} color={Palette.status.success.fg}>
                  {`Right answer: ${m.correctText}`}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {q.explanation ? (
        <View style={styles.explain}>
          <Text style={styles.explainText} color={Palette.text.secondary}>
            {q.explanation}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Line({ label, value, good, block }: { label: string; value: string; good?: boolean; block?: boolean }) {
  return (
    <View style={[styles.line, block && styles.lineBlock]}>
      <Text style={styles.lineLabel} color={Palette.text.tertiary}>
        {label}
      </Text>
      <Text style={styles.lineValue} color={good ? Palette.status.success.fg : Palette.text.primary} selectable>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 15, gap: 10 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  number: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.status.neutral.tint,
  },
  numberText: { fontSize: 12, fontWeight: "700" },
  kind: { fontSize: 12, fontWeight: "600" },
  pill: { marginLeft: "auto", borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: "700" },
  text: { fontSize: 16, lineHeight: 23, fontWeight: "500" },
  options: { gap: 7 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderColor: Palette.border.default,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  optionText: { flex: 1, fontSize: 15 },
  line: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  lineBlock: { flexDirection: "column", gap: 2 },
  lineLabel: { fontSize: 13, fontWeight: "600" },
  lineValue: { fontSize: 14.5, flexShrink: 1, lineHeight: 20 },
  match: { gap: 3 },
  matchLeft: { fontSize: 15 },
  matchRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 14 },
  matchChosen: { fontSize: 14 },
  matchCorrect: { fontSize: 13, paddingLeft: 36 },
  explain: { backgroundColor: Palette.surface.subtle, borderRadius: 10, padding: 10 },
  explainText: { fontSize: 13.5, lineHeight: 19 },
});
