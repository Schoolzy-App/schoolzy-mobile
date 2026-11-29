import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import {
  CameraIcon,
  CheckCircleIcon,
  FilePdfIcon,
  ImageIcon,
  PaperPlaneTiltIcon,
  XIcon,
} from "phosphor-react-native";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import FormButton from "@/components/FormButton";
import { QuestionView } from "@/components/questions/QuestionView";
import { formatSchoolDate } from "@/components/student/ClassroomParts";
import { submitErrorText, TeacherFiles } from "@/components/student/WorkParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { queryKeys, useIdempotentMutation, useStudentHomework } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import { clearDraft, loadDraft, saveDraft } from "@/services/answerDrafts";
import { studentSelfApi } from "@/services/api";
import type { HomeworkDetailDto, SubmitResultDto } from "@/types/api";
import { type AnswerDraft, fromQuestionDto } from "@/types/questions";
import { confirmAction } from "@/utils/confirm";
import { formatBytes, type PickedFile, pickPdfs, pickPhotos } from "@/utils/pickFiles";
import { answeredCount, toAnswersBody } from "@/utils/questionAnswers";

type Nav = NativeStackNavigationProp<StudentStackParamList>;

/** Keep the whole request under ~28 MB until the servers' upload limit is raised (doc). */
const MAX_REQUEST_BYTES = 28 * 1024 * 1024;

/**
 * One homework (`student/homeworks/{id}`): instructions, the teacher's files,
 * the questions and the student's own files. Answers and picked files are
 * kept on the phone until the homework is turned in. Turned-in homework
 * shows a link to the student's answers and grade instead.
 */
export default function StudentHomeworkScreen() {
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentHomework">>();
  const query = useStudentHomework(params.id);
  const hw = query.data;

  return (
    <ScreenTemplate title="Homework" scrollHeader>
      <View style={styles.content}>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {hw ? <HomeworkBody hw={hw} /> : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function HomeworkBody({ hw }: { hw: HomeworkDetailDto }) {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const questions = useMemo(() => hw.questions.map(fromQuestionDto), [hw.questions]);
  const draftKey = `hw-${hw.id}`;

  const [answers, setAnswers] = useState<Record<number, AnswerDraft>>({});
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const loaded = useRef(false);

  // Restore what was answered before (app closed, phone restarted).
  useEffect(() => {
    if (!hw.canSubmit) return;
    let alive = true;
    void loadDraft(draftKey).then((d) => {
      if (!alive) return;
      if (d) {
        setAnswers(d.answers ?? {});
        setFiles(d.files ?? []);
        setRestored(Object.keys(d.answers ?? {}).length > 0 || (d.files ?? []).length > 0);
      }
      loaded.current = true;
    });
    return () => {
      alive = false;
    };
  }, [draftKey, hw.canSubmit]);

  // Save while answering, a moment after the last change.
  useEffect(() => {
    if (!loaded.current || !hw.canSubmit) return;
    const t = setTimeout(() => void saveDraft(draftKey, { answers, files }), 600);
    return () => clearTimeout(t);
  }, [answers, files, draftKey, hw.canSubmit]);

  const submit = useIdempotentMutation<void, SubmitResultDto>({
    operation: "StudentHomework.Submit",
    // A 409 here is never "still processing": the server answers repeats with 200.
    isInFlightConflict: () => false,
    mutationFn: (_v, key) => studentSelfApi.submitHomework(hw.id, toAnswersBody(questions, answers), files, key),
    onSuccess: (result) => {
      void clearDraft(draftKey);
      void queryClient.invalidateQueries({ queryKey: queryKeys.student.all });
      navigation.replace("StudentHomeworkGrade", { submissionId: result.submissionId, title: hw.title });
    },
  });

  const rules = hw.upload;
  const room = Math.max(0, rules.maxFiles - files.length);
  const allowed = (name: string) => rules.extensions.some((e) => name.toLowerCase().endsWith(e.toLowerCase()));

  const addFiles = (picked: PickedFile[]) => {
    setFileError(null);
    const ok: PickedFile[] = [];
    for (const f of picked) {
      if (!allowed(f.name)) setFileError("Only photos and PDFs can be attached.");
      else if (f.size && f.size > rules.maxFileBytes) setFileError(`${f.name} is bigger than ${formatBytes(rules.maxFileBytes)}.`);
      else ok.push(f);
    }
    setFiles((prev) => [...prev, ...ok].slice(0, rules.maxFiles));
  };

  const pick = async (kind: "camera" | "library" | "pdf") => {
    if (!room) return;
    const result = kind === "pdf" ? await pickPdfs(room) : await pickPhotos(kind, room);
    if ("denied" in result) setFileError(kind === "camera" ? "Allow the camera in Settings to take a photo." : "Allow photo access in Settings.");
    else if ("files" in result) addFiles(result.files);
  };

  const total = questions.length;
  const done = answeredCount(questions, answers);
  const totalBytes = files.reduce((n, f) => n + (f.size ?? 0), 0);
  const nothing = done === 0 && files.length === 0;

  const confirmSubmit = () => {
    if (totalBytes > MAX_REQUEST_BYTES) {
      setFileError("The files are too big together. Remove one or use smaller photos.");
      return;
    }
    const missing = total - done;
    const lines = [
      missing === 1
        ? "1 question isn't answered."
        : missing > 1
          ? `${missing} of ${total} questions aren't answered.`
          : null,
      files.length ? `${files.length} ${files.length === 1 ? "file" : "files"} attached.` : null,
      "You can only turn it in once.",
    ].filter(Boolean);
    confirmAction("Turn in homework?", lines.join("\n"), "Turn in", () => submit.submit(undefined));
  };

  const due = hw.endDate ? formatSchoolDate(hw.endDate) : null;

  return (
    <>
      <View style={[styles.card, Shadow.card]}>
        <Text style={styles.subject} color={Palette.text.tertiary}>
          {hw.subjectName}
        </Text>
        <Text style={styles.title} color={Palette.text.primary}>
          {hw.title}
        </Text>
        <Text style={styles.meta} color={hw.status === "missing" ? Palette.status.danger.fg : Palette.text.secondary}>
          {[
            due ? `Due ${due}` : "No due date",
            hw.status === "missing" ? "Missing" : null,
            hw.totalPoints != null ? `${hw.totalPoints} points` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        {hw.instructions?.trim() ? (
          <Text style={styles.body} color={Palette.text.body} selectable>
            {hw.instructions.trim()}
          </Text>
        ) : null}
      </View>

      <TeacherFiles files={hw.attachments} />

      {!hw.canSubmit ? (
        <View style={[styles.card, styles.turnedIn, Shadow.card]}>
          <CheckCircleIcon size={26} weight="fill" color={Palette.status.success.fg} />
          <View style={styles.flex}>
            <Text style={styles.turnedInTitle} color={Palette.text.primary}>
              {hw.status === "graded" ? "Graded" : "Turned in"}
            </Text>
            <Text style={styles.meta} color={Palette.text.secondary}>
              {hw.status === "graded" && hw.score != null
                ? `You got ${hw.score}${hw.totalPoints != null ? ` of ${hw.totalPoints}` : ""}.`
                : "Your teacher hasn't graded it yet."}
            </Text>
          </View>
          {hw.submissionId ? (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate("StudentHomeworkGrade", { submissionId: hw.submissionId as number, title: hw.title })
              }
            >
              <Text style={styles.link} color={colors.primary}>
                My answers
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <>
          {restored ? (
            <Text style={styles.restored} color={Palette.text.secondary}>
              Your saved answers are back.
            </Text>
          ) : null}

          {total ? (
            <>
              <View style={styles.progressRow}>
                <Text style={styles.progressText} color={Palette.text.secondary}>
                  {`${done} of ${total} answered`}
                </Text>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(done / total) * 100}%`, backgroundColor: colors.primary }]} />
                </View>
              </View>
              {questions.map((q) => (
                <QuestionView
                  key={q.id}
                  question={q}
                  answer={answers[q.id]}
                  onChange={(a) => setAnswers((prev) => ({ ...prev, [q.id]: a }))}
                  readOnly={submit.isPending}
                />
              ))}
            </>
          ) : (
            <Text style={styles.restored} color={Palette.text.secondary}>
              This homework has no questions. Attach your work as photos or PDFs.
            </Text>
          )}

          <View style={[styles.card, Shadow.card]}>
            <Text style={styles.cardTitle} color={Palette.text.primary}>
              Your files
            </Text>
            <Text style={styles.meta} color={Palette.text.tertiary}>
              {`Up to ${rules.maxFiles} photos or PDFs, ${formatBytes(rules.maxFileBytes)} each.`}
            </Text>
            {files.map((f, i) => (
              <View key={`${f.uri}-${i}`} style={styles.picked}>
                {f.type.startsWith("image/") ? (
                  <Image source={{ uri: f.uri }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.pdfThumb]}>
                    <FilePdfIcon size={22} weight="fill" color="#C62828" />
                  </View>
                )}
                <View style={styles.flex}>
                  <Text style={styles.fileName} numberOfLines={1} color={Palette.text.primary}>
                    {f.name}
                  </Text>
                  <Text style={styles.meta} color={Palette.text.tertiary}>
                    {formatBytes(f.size)}
                  </Text>
                </View>
                <Pressable
                  hitSlop={10}
                  disabled={submit.isPending}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${f.name}`}
                  onPress={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                >
                  <XIcon size={18} color={Palette.text.tertiary} />
                </Pressable>
              </View>
            ))}
            {room > 0 ? (
              <View style={styles.addRow}>
                <AddButton label="Camera" Icon={CameraIcon} onPress={() => void pick("camera")} />
                <AddButton label="Photos" Icon={ImageIcon} onPress={() => void pick("library")} />
                <AddButton label="PDF" Icon={FilePdfIcon} onPress={() => void pick("pdf")} />
              </View>
            ) : null}
            {fileError ? (
              <Text style={styles.meta} color={Palette.status.danger.fg}>
                {fileError}
              </Text>
            ) : null}
          </View>

          {submit.error ? (
            <Text style={styles.error} color={Palette.status.danger.fg}>
              {submitErrorText(submit.error)}
            </Text>
          ) : null}

          <FormButton
            label={submit.isPending ? "Turning in…" : submit.canRetry ? "Try again" : "Turn in"}
            Icon={PaperPlaneTiltIcon}
            color={colors.primary}
            loading={submit.isPending}
            disabled={nothing}
            onPress={submit.canRetry ? submit.retry : confirmSubmit}
          />
          {nothing ? (
            <Text style={styles.hint} color={Palette.text.tertiary}>
              Answer a question or attach a file to turn it in.
            </Text>
          ) : null}
        </>
      )}
    </>
  );
}

function AddButton({ label, Icon, onPress }: { label: string; Icon: typeof CameraIcon; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Add from ${label}`}
      style={({ pressed }) => [styles.add, { borderColor: `${colors.primary}55` }, pressed && { opacity: 0.6 }]}
    >
      <Icon size={20} color={colors.primary} />
      <Text style={styles.addText} color={colors.primary}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 32,
    gap: 12,
  },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 15, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  subject: { fontSize: 12.5, fontWeight: "600" },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 26 },
  meta: { fontSize: 12.5 },
  body: { fontSize: 15, lineHeight: 22, marginTop: 4 },
  turnedIn: { flexDirection: "row", alignItems: "center", gap: 12 },
  turnedInTitle: { fontSize: 16, fontWeight: "700" },
  link: { fontSize: 14, fontWeight: "600" },
  restored: { fontSize: 13 },
  progressRow: { gap: 6 },
  progressText: { fontSize: 13, fontWeight: "600" },
  track: { height: 6, borderRadius: 3, backgroundColor: Palette.status.neutral.tint, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  picked: { flexDirection: "row", alignItems: "center", gap: 10 },
  thumb: { width: 44, height: 44, borderRadius: 8, backgroundColor: Palette.surface.subtle },
  pdfThumb: { alignItems: "center", justifyContent: "center", backgroundColor: "#E0313114" },
  fileName: { fontSize: 14, fontWeight: "600" },
  addRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  add: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 10,
  },
  addText: { fontSize: 12.5, fontWeight: "600" },
  error: { fontSize: 13.5, textAlign: "center" },
  hint: { fontSize: 12.5, textAlign: "center" },
});
