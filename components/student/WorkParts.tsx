import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CaretRightIcon, FileIcon, FileImageIcon, FilePdfIcon } from "phosphor-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette, Radius, Shadow } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import type { StudentStackParamList } from "@/navigation/types";
import { API_BASE_URL } from "@/services/api/config";
import { fileAuthHeaders } from "@/services/api/fileAuth";
import { ApiError, type TeacherAttachmentDto } from "@/types/api";

/** Shared by the homework, exam and self-test screens. */

type Nav = NativeStackNavigationProp<StudentStackParamList>;

const isPdf = (type: string, name: string) => type === "application/pdf" || /\.pdf$/i.test(name);
const isImage = (type: string) => type.startsWith("image/");

function FileRow({
  name,
  contentType,
  meta,
  note,
  onPress,
}: {
  name: string;
  contentType: string;
  meta?: string;
  note?: string;
  onPress?: () => void;
}) {
  const Icon = isPdf(contentType, name) ? FilePdfIcon : isImage(contentType) ? FileImageIcon : FileIcon;
  const color = isPdf(contentType, name) ? "#C62828" : isImage(contentType) ? "#2E8B3A" : Palette.text.secondary;
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={name}
      style={({ pressed }) => [styles.file, pressed && styles.pressed]}
    >
      <View style={[styles.fileIcon, { backgroundColor: `${color}1A` }]}>
        <Icon size={20} weight="fill" color={color} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.fileName} color={Palette.text.primary} numberOfLines={1}>
          {name}
        </Text>
        {meta ? (
          <Text style={styles.meta} color={Palette.text.tertiary}>
            {meta}
          </Text>
        ) : null}
        {note ? (
          <Text style={styles.meta} color={Palette.text.secondary}>
            {note}
          </Text>
        ) : null}
      </View>
      {onPress ? <CaretRightIcon size={14} color={Palette.text.chevron} /> : null}
    </Pressable>
  );
}

/** An attachment `url` is an API path: resolve it against the API host. */
export const apiFileUrl = (url: string) =>
  /^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;

/**
 * The teacher's files (homework detail, exam start). Like the student's own
 * files they're API paths sent with the bearer token; PDFs and images open
 * in the app's viewer.
 */
export function TeacherFiles({ files }: { files: TeacherAttachmentDto[] }) {
  const navigation = useNavigation<Nav>();
  if (!files.length) return null;
  return (
    <View style={[styles.card, Shadow.card]}>
      <Text style={styles.cardTitle} color={Palette.text.primary}>
        From your teacher
      </Text>
      {files.map((f) => {
        const viewable = isPdf(f.contentType, f.fileName) || isImage(f.contentType);
        return (
          <FileRow
            key={f.id}
            name={f.fileName}
            contentType={f.contentType}
            note={viewable ? undefined : "Open it on the web portal for now."}
            onPress={
              viewable
                ? async () =>
                    navigation.navigate("Pdf", {
                      title: f.fileName,
                      uri: apiFileUrl(f.url),
                      headers: await fileAuthHeaders(),
                      kind: isImage(f.contentType) ? "image" : "pdf",
                    })
                : undefined
            }
          />
        );
      })}
    </View>
  );
}

/** The student's own uploaded files (API paths, bearer token). */
export function MyFiles({
  files,
}: {
  files: { id: number; fileName: string; contentType: string; sizeBytes: number | null; url: string }[];
}) {
  const navigation = useNavigation<Nav>();
  if (!files.length) return null;
  return (
    <View style={[styles.card, Shadow.card]}>
      <Text style={styles.cardTitle} color={Palette.text.primary}>
        Your files
      </Text>
      {files.map((f) => (
        <FileRow
          key={f.id}
          name={f.fileName}
          contentType={f.contentType}
          onPress={async () =>
            navigation.navigate("Pdf", {
              title: f.fileName,
              uri: apiFileUrl(f.url),
              headers: await fileAuthHeaders(),
              kind: isImage(f.contentType) ? "image" : "pdf",
            })
          }
        />
      ))}
    </View>
  );
}

/** Text for a failed submit, by the server's stable `errors[0]` code. */
export function submitErrorText(error: unknown): string {
  if (!(error instanceof ApiError)) return "Couldn't send. Check your connection and try again.";
  if (error.isNetworkError || error.status === 0) return "No connection. Your answers are saved; try again.";
  if (error.status === 413) return "The files are too big together. Remove one or use smaller photos.";
  switch (error.errors[0]) {
    case "tooManyFiles":
      return "Too many files. You can attach up to 5.";
    case "fileTooLarge":
      return "A file is bigger than 10 MB.";
    case "fileTypeNotAllowed":
      return "Only photos (JPEG, PNG, WebP) and PDFs can be attached.";
    case "timeUp":
      return "Time is up. The answers couldn't be sent.";
    case "examClosed":
      return "Your teacher closed this exam.";
    case "examNotStarted":
      return "This exam wasn't started.";
    case "notFound":
      return "This isn't available any more.";
    default:
      return "Couldn't send. Please try again.";
  }
}

/** Score + feedback at the top of a result. */
export function ScoreCard({
  graded,
  score,
  total,
  feedback,
  submittedAt,
  label = "Score",
}: {
  graded: boolean;
  score: number | null;
  total: number | null;
  feedback: string | null;
  submittedAt: string | null;
  label?: string;
}) {
  const { colors } = useTheme();
  const pct = graded && score != null && total ? Math.round((score / total) * 100) : null;
  const when = submittedAt
    ? new Date(submittedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;
  return (
    <View style={[styles.card, Shadow.card]}>
      <Text style={styles.label} color={Palette.text.tertiary}>
        {label}
      </Text>
      {graded && score != null ? (
        <View style={styles.scoreRow}>
          <Text style={styles.score} color={colors.primary}>
            {Number(score.toFixed(2))}
            {total != null ? (
              <Text style={styles.total} color={Palette.text.tertiary}>
                {` / ${Number(total.toFixed(2))}`}
              </Text>
            ) : null}
          </Text>
          {pct != null ? (
            <View style={[styles.pill, { backgroundColor: `${colors.primary}14` }]}>
              <Text style={styles.pillText} color={colors.primary}>
                {`${pct}%`}
              </Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Text style={styles.waiting} color={Palette.text.primary}>
          Not graded yet
        </Text>
      )}
      {when ? (
        <Text style={styles.meta} color={Palette.text.tertiary}>
          {`Turned in ${when}`}
        </Text>
      ) : null}
      {feedback?.trim() ? (
        <View style={styles.feedback}>
          <Text style={styles.label} color={Palette.text.tertiary}>
            Teacher&apos;s feedback
          </Text>
          <Text style={styles.feedbackText} color={Palette.text.body}>
            {feedback.trim()}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0, gap: 1 },
  pressed: { opacity: 0.7 },
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 15, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  file: { flexDirection: "row", alignItems: "center", gap: 11 },
  fileIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  fileName: { fontSize: 14, fontWeight: "600" },
  meta: { fontSize: 12.5 },
  label: { fontSize: 12.5, fontWeight: "600" },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  score: { fontSize: 32, fontWeight: "800" },
  total: { fontSize: 18, fontWeight: "600" },
  pill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 13, fontWeight: "700" },
  waiting: { fontSize: 20, fontWeight: "700" },
  feedback: { gap: 3, borderTopWidth: 1, borderTopColor: Palette.border.divider, paddingTop: 10 },
  feedbackText: { fontSize: 14.5, lineHeight: 21 },
});
