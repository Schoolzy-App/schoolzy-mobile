import {
  CaretDownIcon,
  CheckIcon,
  CheckSquareIcon,
  CircleIcon,
  RadioButtonIcon,
  SquareIcon,
} from "phosphor-react-native";
import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";

import { Modal, Text } from "@/components/ui";
import { Palette, Radius, Shadow } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import {
  type AnswerDraft,
  FALSE_OPTION_ID,
  type Question,
  TRUE_OPTION_ID,
} from "@/types/questions";
import { emptyAnswer, isAnswered, MAX_ANSWER_TEXT, QUESTION_KIND_LABEL } from "@/utils/questionAnswers";

/**
 * One question with its answer controls, for all 7 types. Shared by the
 * homework, exam and self-test screens: they own the answers and pass each
 * change up through `onChange`. `readOnly` shows what was answered (after
 * submit, or while an exam is being sent) without letting it change.
 */
export function QuestionView({
  question,
  number,
  answer,
  onChange,
  readOnly,
}: {
  question: Question;
  /** Shown in the badge; defaults to the question's own number. */
  number?: number;
  answer: AnswerDraft | undefined;
  onChange: (next: AnswerDraft) => void;
  readOnly?: boolean;
}) {
  const { colors } = useTheme();
  const a = answer ?? emptyAnswer();
  const set = (patch: Partial<AnswerDraft>) => onChange({ ...a, ...patch });
  const done = isAnswered(question, answer);

  return (
    <View style={[styles.card, Shadow.card]}>
      <View style={styles.head}>
        <View style={[styles.number, { backgroundColor: done ? colors.primary : Palette.status.neutral.tint }]}>
          {done ? (
            <CheckIcon size={13} weight="bold" color={Palette.text.onBrand} />
          ) : (
            <Text style={styles.numberText} color={Palette.text.secondary}>
              {number ?? question.number}
            </Text>
          )}
        </View>
        <Text style={styles.kind} color={Palette.text.tertiary} numberOfLines={1}>
          {QUESTION_KIND_LABEL[question.kind]}
        </Text>
        {question.points != null ? (
          <Text style={styles.points} color={Palette.text.tertiary}>
            {question.points} {question.points === 1 ? "pt" : "pts"}
          </Text>
        ) : null}
      </View>

      <Text style={styles.text} color={Palette.text.primary}>
        {question.text}
      </Text>

      {question.kind === "mcq" ? (
        <Choices
          options={question.options}
          isSelected={(id) => a.selectedOptionId === id}
          onPick={(id) => set({ selectedOptionId: id })}
          readOnly={readOnly}
        />
      ) : null}

      {question.kind === "multipleAnswers" ? (
        <Choices
          multiple
          options={question.options}
          isSelected={(id) => a.selectedOptionIds.includes(id)}
          onPick={(id) =>
            set({
              selectedOptionIds: a.selectedOptionIds.includes(id)
                ? a.selectedOptionIds.filter((x) => x !== id)
                : [...a.selectedOptionIds, id],
            })
          }
          readOnly={readOnly}
        />
      ) : null}

      {question.kind === "trueFalse" || question.kind === "trueFalseCorrection" ? (
        <TrueFalse value={a.selectedOptionId} onPick={(id) => set({ selectedOptionId: id })} readOnly={readOnly} />
      ) : null}

      {question.kind === "trueFalseCorrection" && a.selectedOptionId === FALSE_OPTION_ID ? (
        <AnswerInput
          label="Correction"
          placeholder="Write the correct sentence…"
          value={a.text}
          onChange={(text) => set({ text })}
          lines={2}
          readOnly={readOnly}
        />
      ) : null}

      {question.kind === "shortAnswer" || question.kind === "essay" ? (
        <AnswerInput
          placeholder={question.kind === "essay" ? "Write your answer…" : "Your answer"}
          value={a.text}
          onChange={(text) => set({ text })}
          lines={question.kind === "essay" ? 6 : 2}
          maxLength={MAX_ANSWER_TEXT}
          readOnly={readOnly}
        />
      ) : null}

      {question.kind === "matching" ? (
        <Matching question={question} matches={a.matches} onChange={(matches) => set({ matches })} readOnly={readOnly} />
      ) : null}
    </View>
  );
}

function Choices({
  options,
  isSelected,
  onPick,
  multiple,
  readOnly,
}: {
  options: Question["options"];
  isSelected: (id: number) => boolean;
  onPick: (id: number) => void;
  multiple?: boolean;
  readOnly?: boolean;
}) {
  const { colors } = useTheme();
  if (!options.length) {
    return (
      <Text style={styles.hint} color={Palette.status.warning.fg}>
        This question has no options. Tell your teacher.
      </Text>
    );
  }
  return (
    <View style={styles.options} accessibilityRole={multiple ? undefined : "radiogroup"}>
      {options.map((o) => {
        const on = isSelected(o.id);
        const Mark = multiple ? (on ? CheckSquareIcon : SquareIcon) : on ? RadioButtonIcon : CircleIcon;
        return (
          <Pressable
            key={o.id}
            disabled={readOnly}
            onPress={() => onPick(o.id)}
            accessibilityRole={multiple ? "checkbox" : "radio"}
            accessibilityState={{ checked: on, disabled: readOnly }}
            style={({ pressed }) => [
              styles.option,
              on && { borderColor: colors.primary, backgroundColor: `${colors.primary}0F` },
              pressed && styles.pressed,
            ]}
          >
            <Mark size={22} weight={on ? "fill" : "regular"} color={on ? colors.primary : Palette.text.chevron} />
            <Text style={styles.optionText} color={Palette.text.primary}>
              {o.text}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function TrueFalse({
  value,
  onPick,
  readOnly,
}: {
  value: number | null;
  onPick: (id: number) => void;
  readOnly?: boolean;
}) {
  const { colors } = useTheme();
  const items = [
    { id: TRUE_OPTION_ID, label: "True" },
    { id: FALSE_OPTION_ID, label: "False" },
  ];
  return (
    <View style={styles.tfRow} accessibilityRole="radiogroup">
      {items.map((it) => {
        const on = value === it.id;
        return (
          <Pressable
            key={it.id}
            disabled={readOnly}
            onPress={() => onPick(it.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: readOnly }}
            style={({ pressed }) => [
              styles.tf,
              on && { borderColor: colors.primary, backgroundColor: colors.primary },
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.tfText} color={on ? Palette.text.onBrand : Palette.text.primary}>
              {it.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function AnswerInput({
  label,
  placeholder,
  value,
  onChange,
  lines,
  maxLength = MAX_ANSWER_TEXT,
  readOnly,
}: {
  label?: string;
  placeholder: string;
  value: string;
  onChange: (text: string) => void;
  lines: number;
  maxLength?: number;
  readOnly?: boolean;
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.inputWrap}>
      {label ? (
        <Text style={styles.inputLabel} color={Palette.text.secondary}>
          {label}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChange}
        editable={!readOnly}
        placeholder={placeholder}
        placeholderTextColor={Palette.text.tertiary}
        multiline
        maxLength={maxLength}
        textAlignVertical="top"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={label ?? placeholder}
        style={[
          styles.input,
          { minHeight: 22 * lines + 20 },
          focused && { borderColor: colors.primary },
        ]}
      />
      {lines > 2 ? (
        <Text style={styles.counter} color={Palette.text.tertiary}>
          {value.length}/{maxLength}
        </Text>
      ) : null}
    </View>
  );
}

function Matching({
  question,
  matches,
  onChange,
  readOnly,
}: {
  question: Question;
  matches: Record<number, number>;
  onChange: (next: Record<number, number>) => void;
  readOnly?: boolean;
}) {
  const { colors } = useTheme();
  // The server already shuffled the right side, in the same order every time.
  const rights = question.matchRight;
  const [openFor, setOpenFor] = useState<number | null>(null);
  const textOf = (rightId: number | undefined) => rights.find((r) => r.id === rightId)?.text;
  const usedBy = (rightId: number) =>
    Object.entries(matches).find(([, v]) => v === rightId)?.[0];

  return (
    <View style={styles.options}>
      {question.matchLeft.map((left, i) => {
        const picked = textOf(matches[left.pairId]);
        return (
          <View key={left.pairId} style={styles.match}>
            <Text style={styles.matchLeft} color={Palette.text.primary}>
              {`${i + 1}. ${left.text}`}
            </Text>
            <Pressable
              disabled={readOnly}
              onPress={() => setOpenFor(left.pairId)}
              accessibilityRole="button"
              accessibilityLabel={`Match for ${left.text}: ${picked ?? "not chosen"}`}
              style={({ pressed }) => [
                styles.matchPick,
                picked && {
                  borderColor: colors.primary,
                  borderStyle: "solid",
                  backgroundColor: `${colors.primary}0F`,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={styles.optionText}
                color={picked ? Palette.text.primary : Palette.text.tertiary}
                numberOfLines={2}
              >
                {picked ?? "Choose the match"}
              </Text>
              {!readOnly ? <CaretDownIcon size={14} color={Palette.text.tertiary} /> : null}
            </Pressable>
          </View>
        );
      })}

      <Modal isVisible={openFor !== null} closeModal={() => setOpenFor(null)}>
        <Text style={styles.sheetTitle} color={Palette.text.primary}>
          {question.matchLeft.find((l) => l.pairId === openFor)?.text ?? ""}
        </Text>
        <ScrollView style={styles.sheetList} contentContainerStyle={styles.options}>
          {rights.map((r) => {
            const on = openFor !== null && matches[openFor] === r.id;
            const elsewhere = usedBy(r.id);
            const takenByOther = elsewhere != null && Number(elsewhere) !== openFor;
            return (
              <Pressable
                key={r.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => {
                  if (openFor === null) return;
                  const next = { ...matches };
                  // A right text matches one left sentence: move it here.
                  if (takenByOther) delete next[Number(elsewhere)];
                  next[openFor] = r.id;
                  onChange(next);
                  setOpenFor(null);
                }}
                style={({ pressed }) => [
                  styles.option,
                  on && { borderColor: colors.primary, backgroundColor: `${colors.primary}0F` },
                  pressed && styles.pressed,
                ]}
              >
                {on ? (
                  <RadioButtonIcon size={22} weight="fill" color={colors.primary} />
                ) : (
                  <CircleIcon size={22} color={Palette.text.chevron} />
                )}
                <View style={styles.flex}>
                  <Text style={styles.optionText} color={Palette.text.primary}>
                    {r.text}
                  </Text>
                  {takenByOther ? (
                    <Text style={styles.hint} color={Palette.text.tertiary}>
                      Used for another sentence; picking it moves it here.
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  pressed: { opacity: 0.7 },
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.moduleTile,
    padding: 15,
    gap: 12,
  },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  number: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: { fontSize: 12, fontWeight: "700" },
  kind: { flex: 1, fontSize: 12, fontWeight: "600" },
  points: { fontSize: 12, fontWeight: "600" },
  text: { fontSize: 16, lineHeight: 23, fontWeight: "500" },
  options: { gap: 8 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderColor: Palette.border.default,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  optionText: { flex: 1, fontSize: 15, lineHeight: 20 },
  hint: { fontSize: 12 },
  tfRow: { flexDirection: "row", gap: 10 },
  tf: {
    flex: 1,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: Palette.border.default,
    borderRadius: 14,
    paddingVertical: 12,
  },
  tfText: { fontSize: 15, fontWeight: "600" },
  inputWrap: { gap: 6 },
  inputLabel: { fontSize: 13, fontWeight: "600" },
  input: {
    borderWidth: 1.5,
    borderColor: Palette.form.inputBorder,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    lineHeight: 22,
    color: Palette.text.primary,
    backgroundColor: Palette.surface.card,
  },
  counter: { fontSize: 11, alignSelf: "flex-end" },
  match: { gap: 6 },
  matchLeft: { fontSize: 15, lineHeight: 21 },
  matchPick: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: Palette.border.default,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  sheetTitle: { fontSize: 16, fontWeight: "600", marginBottom: 12 },
  sheetList: { maxHeight: 420, alignSelf: "stretch", width: "100%" },
});
