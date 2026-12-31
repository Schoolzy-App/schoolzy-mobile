import {
  CheckCircleIcon,
  CheckSquareIcon,
  NotePencilIcon,
  PaperPlaneTiltIcon,
  SquareIcon,
} from "phosphor-react-native";
import React, { useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { ErrorBanner, Field, InfoHint, LockNote, OptionTile, TextField } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Size, Spacing, Type } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import { useLearningPlan, useLearningPlanDecision } from "@/hooks/queries/useLearningPlan";
import { learningPlanStrings } from "@/i18n/learningPlan";
import type { RootStackScreenProps } from "@/navigation/types";
import { ApiError, LearningPlanErrorCode } from "@/types/api";
import { describeDevice } from "@/utils/deviceInfo";

type Props = RootStackScreenProps<"LearningPlanDecision">;
type Decision = "approve" | "changes";

const NAME_MIN = 3;
const COMMENT_MAX = 2000;

/**
 * Approve the plan, or ask for changes. Approving needs the parent's name and
 * "I have read the plan and agree"; asking for changes needs what to change.
 * The school keeps the decision as evidence that can't be edited.
 */
export default function LearningPlanDecisionScreen({ navigation, route }: Props) {
  const s = learningPlanStrings();
  const { studentSeasonId } = route.params;
  const { data, isLoading, error, refetch } = useLearningPlan(studentSeasonId);
  const { user } = useAuth();

  const [decision, setDecision] = useState<Decision | null>(null);
  const [signerName, setSignerName] = useState(user?.name?.trim() ?? "");
  const [agreed, setAgreed] = useState(false);
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);

  const decide = useLearningPlanDecision(studentSeasonId);

  const approving = decision === "approve";
  const errors: Record<string, string | null> = {
    decision: decision ? null : s.errDecision,
    name: signerName.trim().length < NAME_MIN ? s.errName : null,
    agree: approving && !agreed ? s.errAgree : null,
    comment: decision === "changes" && !comment.trim() ? s.errComment : null,
  };
  const show = (key: string) => (tried ? errors[key] ?? null : null);
  const hasErrors = Object.values(errors).some(Boolean);

  const dialogOpen = useRef(false);
  const handleSubmit = () => {
    if (!data || decide.isPending) return;
    setTried(true);
    if (hasErrors || !decision) return;
    if (dialogOpen.current) return;
    dialogOpen.current = true;
    const close = () => {
      dialogOpen.current = false;
    };

    Alert.alert(
      s.confirmTitle,
      approving ? s.confirmApprove(data.studentName) : s.confirmChanges(data.studentName),
      [
        { text: s.cancel, style: "cancel", onPress: close },
        {
          text: s.send,
          onPress: () => {
            close();
            decide.mutate(
              {
                iepId: data.iepId,
                input: {
                  decision: approving ? "Approved" : "ChangesRequested",
                  version: data.version,
                  signerName: signerName.trim(),
                  agreed: approving && agreed,
                  comment: approving ? undefined : comment.trim(),
                  deviceInfo: describeDevice(),
                },
              },
              {
                onSuccess: () =>
                  Alert.alert(s.sent, undefined, [{ text: "OK", onPress: () => navigation.goBack() }], {
                    cancelable: true,
                    onDismiss: () => navigation.goBack(),
                  }),
              },
            );
          },
        },
      ],
      { cancelable: true, onDismiss: close },
    );
  };

  const planChanged =
    decide.error instanceof ApiError &&
    (decide.error.status === 409 || decide.error.errors?.[0] === LearningPlanErrorCode.PlanChanged);
  const submitMessage = planChanged
    ? s.planChanged
    : decide.error instanceof ApiError && !decide.error.isNetworkError
      ? decide.error.message || s.errorGeneric
      : decide.error
        ? s.errorGeneric
        : null;

  // Opened from a notification after the decision was already made, or the
  // school took the plan back: nothing to decide.
  const canDecide = !!data?.awaitingDecision;

  return (
    <ScreenTemplate
      variant="form"
      title={s.decisionTitle}
      headerStyle={styles.header}
      bottomContent={
        canDecide ? (
          <FormButton
            label={decide.isPending ? s.sending : s.send}
            Icon={PaperPlaneTiltIcon}
            loading={decide.isPending}
            onPress={handleSubmit}
          />
        ) : undefined
      }
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {data && canDecide ? (
            <>
              <View style={styles.card}>
                <Text style={Type.meta} color={Palette.text.secondary}>
                  {s.decisionSummary(
                    data.studentName,
                    data.version,
                    data.goals?.length ?? 0,
                    data.accommodations?.length ?? 0,
                  )}
                </Text>
              </View>

              <Field label={s.decision} error={show("decision")}>
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <OptionTile
                      label={s.approve}
                      Icon={CheckCircleIcon}
                      iconWeight="fill"
                      accent={Palette.status.success.solid}
                      selected={decision === "approve"}
                      onPress={() => setDecision("approve")}
                      invalid={!!show("decision")}
                      height={56}
                      centered
                      labelStyle="semibold"
                    />
                  </View>
                  <View style={styles.flex}>
                    <OptionTile
                      label={s.askChanges}
                      Icon={NotePencilIcon}
                      iconWeight="fill"
                      accent={Palette.status.danger.solid}
                      selected={decision === "changes"}
                      onPress={() => setDecision("changes")}
                      invalid={!!show("decision")}
                      height={56}
                      centered
                      labelStyle="semibold"
                    />
                  </View>
                </View>
              </Field>

              {decision === "changes" ? (
                <Field label={s.comment} error={show("comment")}>
                  <TextField
                    value={comment}
                    onChangeText={setComment}
                    placeholder={s.commentPlaceholder}
                    maxLength={COMMENT_MAX}
                    multilineArea
                    invalid={!!show("comment")}
                  />
                </Field>
              ) : null}

              <Field label={s.signerName} error={show("name")}>
                <TextField
                  value={signerName}
                  onChangeText={setSignerName}
                  placeholder={s.signerPlaceholder}
                  autoCapitalize="words"
                  autoComplete="name"
                  maxLength={150}
                  invalid={!!show("name")}
                />
              </Field>

              {approving ? (
                <View style={styles.stack}>
                  <Pressable
                    onPress={() => setAgreed((v) => !v)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: agreed }}
                    style={[
                      styles.checkRow,
                      agreed && { borderColor: Palette.action.primary },
                      !!show("agree") && { borderColor: Palette.form.optionErrorBorder },
                    ]}
                  >
                    {agreed ? (
                      <CheckSquareIcon weight="fill" size={22} color={Palette.action.primary} />
                    ) : (
                      <SquareIcon size={22} color={Palette.text.chevron} />
                    )}
                    <Text style={[styles.checkText, styles.flex]}>{s.agree(data.version)}</Text>
                  </Pressable>
                  {show("agree") ? (
                    <Text style={Type.fieldError} color={Palette.form.inputError}>
                      {show("agree")}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              <LockNote text={s.evidenceNote} />

              {tried && hasErrors ? <InfoHint text={s.fixBelow} /> : null}

              {submitMessage ? (
                <ErrorBanner
                  title={s.errorTitle}
                  message={submitMessage}
                  onRetry={planChanged ? () => navigation.goBack() : undefined}
                />
              ) : null}
            </>
          ) : data !== undefined ? (
            <InfoHint text={s.notWaiting} />
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    paddingBottom: Spacing.form.headerPaddingBottom,
  },
  body: {
    width: "100%",
    paddingTop: Spacing.form.bodyPadding,
    paddingHorizontal: Spacing.form.bodyPadding,
    paddingBottom: 32,
    gap: Spacing.form.bodyGap.form,
  },
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.card,
    padding: 14,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  stack: { gap: 8 },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: Radius.input,
    borderWidth: Size.inputBorderWidth,
    borderColor: Palette.form.inputBorder,
    backgroundColor: Palette.surface.card,
  },
  checkText: {
    fontSize: 15,
    lineHeight: 22,
  },
});
