import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CaretRightIcon } from "phosphor-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ATTACHMENT_KIND, fileSize } from "@/components/student/MaterialParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useStudentMaterial } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import { API_BASE_URL } from "@/services/api/config";
import { fileAuthHeaders } from "@/services/api/fileAuth";
import type { MaterialAttachmentDto } from "@/types/api";

/** The server sends absolute URLs; accept a path too (demo mode). */
const absolute = (url: string) => (/^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url}`);

/**
 * One material (`student/materials/{id}`): its text and files. PDFs and
 * images open in the app's viewer with the bearer token. Videos, audio and
 * other files need a download/player module that isn't in the app yet
 * (`expo-file-system` + `expo-sharing`, or `expo-video`): a new store build.
 */
export default function StudentMaterialScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentMaterial">>();
  const query = useStudentMaterial(params.id);
  const m = query.data;

  const open = async (a: MaterialAttachmentDto) => {
    navigation.navigate("Pdf", {
      title: a.fileName,
      uri: absolute(a.url),
      headers: await fileAuthHeaders(),
      kind: a.kind === "image" ? "image" : "pdf",
    });
  };

  return (
    <ScreenTemplate title="Material" scrollHeader>
      <View style={styles.content}>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {m ? (
            <>
              <View style={[styles.card, Shadow.card]}>
                <Text style={styles.subject} color={Palette.text.tertiary}>
                  {m.subjectName}
                </Text>
                <Text style={styles.title} color={Palette.text.primary}>
                  {m.title}
                </Text>
                {m.descriptionText?.trim() ? (
                  <Text style={styles.body} color={Palette.text.body} selectable>
                    {m.descriptionText.trim()}
                  </Text>
                ) : null}
              </View>

              {m.attachments.length ? (
                <Text style={styles.section} color={Palette.text.secondary}>
                  {m.attachments.length === 1 ? "1 file" : `${m.attachments.length} files`}
                </Text>
              ) : null}

              {m.attachments.map((a) => {
                const k = ATTACHMENT_KIND[a.kind] ?? ATTACHMENT_KIND.file;
                const viewable = (a.kind === "pdf" || a.kind === "image") && a.size !== null;
                const meta = [k.label, fileSize(a.size)].filter(Boolean).join(" · ");
                return (
                  <Pressable
                    key={a.id}
                    disabled={!viewable}
                    onPress={() => void open(a)}
                    accessibilityRole={viewable ? "button" : undefined}
                    accessibilityLabel={`${a.fileName}, ${meta}`}
                    style={({ pressed }) => [styles.file, Shadow.card, pressed && styles.pressed]}
                  >
                    <View style={[styles.icon, { backgroundColor: `${k.color}1A` }]}>
                      <k.Icon size={22} weight="fill" color={k.color} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.fileName} color={Palette.text.primary} numberOfLines={2}>
                        {a.fileName}
                      </Text>
                      <Text style={styles.meta} color={Palette.text.tertiary}>
                        {meta}
                      </Text>
                      {a.size === null ? (
                        <Text style={styles.meta} color={Palette.status.danger.fg}>
                          This file is missing. Tell your teacher.
                        </Text>
                      ) : !viewable ? (
                        <Text style={styles.meta} color={Palette.text.secondary}>
                          Open it on the web portal for now. It will play in the app in a later update.
                        </Text>
                      ) : null}
                    </View>
                    {viewable ? <CaretRightIcon size={14} color={Palette.text.chevron} /> : null}
                  </Pressable>
                );
              })}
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
    gap: 10,
  },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  pressed: { opacity: 0.7 },
  card: { backgroundColor: Palette.surface.card, borderRadius: Radius.moduleTile, padding: 16, gap: 6 },
  subject: { fontSize: 12.5, fontWeight: "600" },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 26 },
  body: { fontSize: 15, lineHeight: 22, marginTop: 4 },
  section: { fontSize: 13, fontWeight: "600", marginTop: 6 },
  file: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  fileName: { fontSize: 14.5, fontWeight: "600" },
  meta: { fontSize: 12.5 },
});
