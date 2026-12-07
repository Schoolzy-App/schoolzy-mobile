import { useNavigation } from "@react-navigation/native";
import { PaperPlaneTiltIcon, TimerIcon } from "phosphor-react-native";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";

import { QuestionView } from "@/components/questions/QuestionView";
import { Text } from "@/components/ui";
import { Palette } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { clearDraft, loadDraft, saveDraft } from "@/services/answerDrafts";
import { ApiError } from "@/types/api";
import type { AnswerDraft, AnswerItemPayload, Question } from "@/types/questions";
import { confirmAction } from "@/utils/confirm";
import { answeredCount, toAnswersBody } from "@/utils/questionAnswers";

/**
 * Answering against the server's clock — exams and self-tests (PR 276,
 * "Timer rules"):
 *
 * - The countdown uses the server's time: `offset = serverNow − phone time
 *   when the answer arrived`, `remaining = endsAt − (now + offset)`. A wrong
 *   phone clock doesn't matter.
 * - Answers are saved on the phone as they change, so a killed app or a
 *   restarted phone resumes with them (the server returns the same session).
 * - At zero it submits by itself with whatever is answered, retrying while
 *   offline until `endsAt + graceSeconds`. After that the server answers
 *   409 `timeUp` and nothing is saved.
 *
 * `useTimedAnswering` holds the state; the screen puts `TimedFooter` in its
 * sticky footer and `TimedQuestions` in the page.
 */
export interface TimedSession {
  questions: Question[];
  /** UTC; null = untimed. */
  endsAt: string | null;
  serverNow: string;
  graceSeconds: number;
  /** Phone time (ms) when the session arrived, for the clock offset. */
  receivedAt: number;
}

export function useTimedAnswering({
  session,
  draftKey,
  submit,
  onSubmitted,
  onTimeUp,
  submitLabel = "Submit",
}: {
  session: TimedSession;
  draftKey: string;
  /** Sends the answers; resolves when the server accepted them. */
  submit: (answers: AnswerItemPayload[]) => Promise<unknown>;
  onSubmitted: () => void;
  /** The server refused: deadline + grace passed. */
  onTimeUp: () => void;
  submitLabel?: string;
}) {
  const navigation = useNavigation();
  const { questions } = session;
  const [answers, setAnswers] = useState<Record<number, AnswerDraft>>({});
  const [ready, setReady] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const done = useRef(false);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const offset = Date.parse(session.serverNow) - session.receivedAt;
  const endsAt = session.endsAt ? Date.parse(session.endsAt) : null;
  const serverNow = useCallback(() => Date.now() + offset, [offset]);
  const [now, setNow] = useState(serverNow);

  // Tick every second, and straight away when the app comes back.
  useEffect(() => {
    const t = setInterval(() => setNow(serverNow()), 1000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setNow(serverNow());
    });
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [serverNow]);

  // Restore saved answers before anything can be sent.
  useEffect(() => {
    let alive = true;
    void loadDraft(draftKey).then((d) => {
      if (!alive) return;
      if (d?.answers) setAnswers(d.answers);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [draftKey]);

  useEffect(() => {
    if (!ready || done.current) return;
    void saveDraft(draftKey, { answers });
  }, [answers, ready, draftKey]);

  const sendingRef = useRef(false);
  const send = useCallback(
    async (auto: boolean) => {
      if (done.current || sendingRef.current) return;
      sendingRef.current = true;
      setSending(true);
      setError(null);
      try {
        await submit(toAnswersBody(questions, answersRef.current));
        done.current = true;
        void clearDraft(draftKey);
        onSubmitted();
      } catch (e) {
        const code = e instanceof ApiError ? e.errors[0] : undefined;
        if (code === "timeUp") {
          done.current = true;
          void clearDraft(draftKey);
          onTimeUp();
          return;
        }
        const offline = e instanceof ApiError && (e.isNetworkError || e.status === 0 || e.status >= 500);
        setError(
          offline
            ? auto
              ? "No connection. Trying again. Your answers are saved."
              : "No connection. Your answers are saved; try again."
            : "Couldn't send. Please try again.",
        );
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [submit, questions, draftKey, onSubmitted, onTimeUp],
  );

  const remaining = endsAt == null ? null : Math.max(0, endsAt - now);
  const expired = remaining === 0;
  const pastGrace = endsAt != null && now > endsAt + session.graceSeconds * 1000;

  // Auto-submit at zero; retry every few seconds until the grace ends, then
  // one last try (the server says timeUp if it's really over).
  const lastTry = useRef(0);
  useEffect(() => {
    if (!ready || !expired || done.current || sending) return;
    if (pastGrace) {
      if (lastTry.current === -1) return;
      lastTry.current = -1;
      void send(true);
      return;
    }
    if (now - lastTry.current < 5000) return;
    lastTry.current = now;
    void send(true);
  }, [ready, expired, pastGrace, sending, send, now]);

  // Leaving mid-way: the clock keeps running, answers stay saved.
  useEffect(
    () =>
      navigation.addListener("beforeRemove", (e) => {
        if (done.current) return;
        e.preventDefault();
        confirmAction(
          "Leave?",
          endsAt != null
            ? "The timer keeps running while you're away. Your answers are saved on this phone."
            : "Your answers are saved on this phone.",
          "Leave",
          () => navigation.dispatch(e.data.action),
        );
      }),
    [navigation, endsAt],
  );

  const total = questions.length;
  const count = answeredCount(questions, answers);

  const confirmSend = () => {
    const missing = total - count;
    confirmAction(
      `${submitLabel}?`,
      [
        missing === 1 ? "1 question isn't answered." : missing > 1 ? `${missing} questions aren't answered.` : null,
        "You can't change your answers after this.",
      ]
        .filter(Boolean)
        .join("\n"),
      submitLabel,
      () => void send(false),
    );
  };

  return {
    questions,
    answers,
    setAnswer: (id: number, a: AnswerDraft) => setAnswers((prev) => ({ ...prev, [id]: a })),
    ready,
    sending,
    error,
    remaining,
    expired,
    count,
    total,
    confirmSend,
    submitLabel,
  };
}

export type TimedState = ReturnType<typeof useTimedAnswering>;

/** The sticky footer: time left, progress and Submit. */
export function TimedFooter({ t }: { t: TimedState }) {
  const { colors } = useTheme();
  const low = t.remaining != null && t.remaining < 60_000;
  return (
    <View style={styles.footer}>
      <View style={styles.clockBox}>
        <TimerIcon size={20} weight="fill" color={low ? Palette.status.danger.fg : colors.primary} />
        <View>
          <Text
            style={styles.clock}
            color={low ? Palette.status.danger.fg : Palette.text.primary}
            accessibilityLabel={
              t.remaining == null
                ? "No time limit"
                : Math.ceil(t.remaining / 60000) === 1
                  ? "1 minute left"
                  : `${Math.ceil(t.remaining / 60000)} minutes left`
            }
          >
            {t.remaining == null ? "No limit" : formatClock(t.remaining)}
          </Text>
          <Text style={styles.count} color={Palette.text.secondary}>
            {`${t.count}/${t.total} answered`}
          </Text>
        </View>
      </View>
      <Pressable
        onPress={t.confirmSend}
        disabled={!t.ready || t.sending || t.expired}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.send,
          { backgroundColor: colors.primary },
          (!t.ready || t.sending || t.expired) && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        <PaperPlaneTiltIcon size={18} weight="fill" color={Palette.text.onBrand} />
        <Text style={styles.sendText} color={Palette.text.onBrand}>
          {t.sending ? "Sending…" : t.submitLabel}
        </Text>
      </Pressable>
    </View>
  );
}

/** The questions, plus the time-up / error notices. */
export function TimedQuestions({ t }: { t: TimedState }) {
  return (
    <>
      {t.expired ? (
        <View style={[styles.notice, { backgroundColor: Palette.status.warning.tint }]}>
          <Text style={styles.noticeText} color={Palette.status.warning.fg}>
            {t.sending || !t.error ? "Time is up. Sending your answers…" : t.error}
          </Text>
        </View>
      ) : t.error ? (
        <View style={[styles.notice, { backgroundColor: Palette.status.danger.tint }]}>
          <Text style={styles.noticeText} color={Palette.status.danger.fg}>
            {t.error}
          </Text>
        </View>
      ) : null}
      {t.questions.map((q: Question) => (
        <QuestionView
          key={q.id}
          question={q}
          answer={t.answers[q.id]}
          onChange={(a) => t.setAnswer(q.id, a)}
          readOnly={t.expired || t.sending || !t.ready}
        />
      ))}
    </>
  );
}

/** "12:05", or "1:02:05" over an hour. */
export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

const styles = StyleSheet.create({
  footer: { flexDirection: "row", alignItems: "center", gap: 12 },
  clockBox: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  clock: { fontSize: 22, fontWeight: "800", fontVariant: ["tabular-nums"], lineHeight: 26 },
  count: { fontSize: 12.5, fontWeight: "600" },
  send: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 25,
    paddingHorizontal: 22,
    paddingVertical: 13,
  },
  sendText: { fontSize: 16, fontWeight: "600" },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
  notice: { borderRadius: 14, padding: 13 },
  noticeText: { fontSize: 14, fontWeight: "600" },
});
