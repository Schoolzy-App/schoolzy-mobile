import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useMutation } from "@tanstack/react-query";
import { MinusIcon, PlayIcon, PlusIcon } from "phosphor-react-native";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import FilterChips from "@/components/FilterChips";
import FormButton from "@/components/FormButton";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentSelfTestAvailable, useStudentSelfTestSetup } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import { studentSelfApi } from "@/services/api";
import { ApiError, type CreateSelfTestDto } from "@/types/api";

type Difficulty = CreateSelfTestDto["difficulty"];
const TIMERS = [0, 10, 20, 30, 45, 60];

const CREATE_ERRORS: Record<string, string> = {
  chooseSubject: "Pick a subject.",
  invalidQuestionCount: "Pick a different number of questions.",
  invalidDifficulty: "Pick a level.",
  invalidDuration: "Pick a different time limit.",
  noClass: "You're not in a class yet.",
  subjectNotAllowed: "This subject isn't available for practice.",
  noQuestions: "There aren't any questions for this subject and level yet.",
};

/**
 * Build a practice test (`self-tests/setup`, `available-count`, `POST
 * self-tests`): subject, level, how many questions and an optional timer.
 * The timer starts as soon as it's created.
 */
export default function StudentSelfTestNewScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const { colors } = useTheme();
  const setup = useStudentSelfTestSetup();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("any");
  const [count, setCount] = useState(10);
  const [minutes, setMinutes] = useState(20);

  const s = setup.data;
  const subject = subjectId ?? s?.subjects.find((x) => x.availableQuestions > 0)?.id ?? null;
  const available = useStudentSelfTestAvailable(subject, difficulty);
  const max = Math.min(s?.maxQuestions ?? 50, available.data ?? s?.maxQuestions ?? 50);
  const min = s?.minQuestions ?? 1;
  const questions = Math.max(Math.min(count, max), Math.min(min, max));

  const create = useMutation({
    mutationFn: () =>
      studentSelfApi.createSelfTest({
        subjectId: subject as number,
        difficulty,
        questionCount: questions,
        durationMinutes: minutes || null,
      }),
    onSuccess: ({ id }) => navigation.replace("StudentSelfTestTake", { id }),
  });
  const errorCode = create.error instanceof ApiError ? create.error.errors[0] : undefined;

  return (
    <ScreenTemplate title="New practice test" scrollHeader>
      <View style={styles.content}>
        <QueryState isLoading={setup.isLoading} error={setup.error} onRetry={setup.refetch}>
          {s && !s.hasClass ? (
            <Text style={styles.note} color={Palette.text.secondary}>
              You&apos;re not in a class yet, so there&apos;s nothing to practise.
            </Text>
          ) : s ? (
            <>
              <Section title="Subject">
                <View style={styles.wrap}>
                  {s.subjects.map((x) => {
                    const on = x.id === subject;
                    const none = x.availableQuestions === 0;
                    return (
                      <Pressable
                        key={x.id}
                        disabled={none}
                        onPress={() => setSubjectId(x.id)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on, disabled: none }}
                        style={[
                          styles.choice,
                          on && { backgroundColor: colors.primary, borderColor: colors.primary },
                          none && styles.disabled,
                        ]}
                      >
                        <Text style={styles.choiceText} color={on ? Palette.text.onBrand : Palette.text.primary}>
                          {x.name}
                        </Text>
                        <Text style={styles.choiceMeta} color={on ? Palette.text.onBrand : Palette.text.tertiary}>
                          {`${x.availableQuestions} questions`}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Section>

              <Section title="Level">
                <FilterChips<Difficulty>
                  size="sm"
                  value={difficulty}
                  onChange={setDifficulty}
                  options={[
                    { value: "any", label: "Any" },
                    { value: "easy", label: "Easy" },
                    { value: "medium", label: "Medium" },
                    { value: "hard", label: "Hard" },
                  ]}
                />
                <Text style={styles.note} color={Palette.text.tertiary}>
                  {available.data == null ? " " : `${available.data} questions available`}
                </Text>
              </Section>

              <Section title="Questions">
                <View style={styles.stepper}>
                  <Step label="Fewer questions" disabled={questions <= min} onPress={() => setCount(questions - 1)}>
                    <MinusIcon size={18} weight="bold" color={colors.primary} />
                  </Step>
                  <Text style={styles.count} color={Palette.text.primary}>
                    {questions}
                  </Text>
                  <Step label="More questions" disabled={questions >= max} onPress={() => setCount(questions + 1)}>
                    <PlusIcon size={18} weight="bold" color={colors.primary} />
                  </Step>
                </View>
              </Section>

              <Section title="Time limit">
                <FilterChips<string>
                  size="sm"
                  value={String(minutes)}
                  onChange={(v) => setMinutes(Number(v))}
                  options={TIMERS.filter((m) => m <= (s.maxDurationMinutes || 180)).map((m) => ({
                    value: String(m),
                    label: m ? `${m} min` : "No timer",
                  }))}
                />
              </Section>

              {create.error ? (
                <Text style={styles.error} color={Palette.status.danger.fg}>
                  {(errorCode && CREATE_ERRORS[errorCode]) ?? "Couldn't create the test. Please try again."}
                </Text>
              ) : null}

              <FormButton
                label={create.isPending ? "Creating…" : "Start"}
                Icon={PlayIcon}
                color={colors.primary}
                loading={create.isPending}
                disabled={subject == null || max < 1}
                onPress={() => create.mutate()}
              />
              <Text style={styles.note} color={Palette.text.tertiary}>
                {minutes ? `The ${minutes}-minute timer starts as soon as you tap Start.` : "No timer: take your time."}
              </Text>
            </>
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={[styles.card, Shadow.card]}>
      <Text style={styles.cardTitle} color={Palette.text.primary}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function Step({
  children,
  label,
  disabled,
  onPress,
}: {
  children: React.ReactNode;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.step, disabled && styles.disabled]}
    >
      {children}
    </Pressable>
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
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 15, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: {
    borderWidth: 1.5,
    borderColor: Palette.border.default,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 1,
  },
  choiceText: { fontSize: 14, fontWeight: "600" },
  choiceMeta: { fontSize: 11.5 },
  disabled: { opacity: 0.4 },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24 },
  step: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: Palette.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  count: { fontSize: 28, fontWeight: "800", minWidth: 50, textAlign: "center" },
  note: { fontSize: 12.5, textAlign: "center" },
  error: { fontSize: 13.5, textAlign: "center" },
});
