import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  EyeSlashIcon,
  ImageIcon,
  PaperPlaneTiltIcon,
  UserCircleIcon,
} from "phosphor-react-native";
import React, { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import {
  formatCaseDate,
  StatusPill,
  UrgentPill,
} from "@/components/safeSpace/SafeSpaceParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing, Type } from "@/constants/tokens";
import { useSafeSpaceCase, useSendSafeSpaceMessage } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import { SAFE_SPACE_MAX_TEXT_LENGTH, safeSpaceApi } from "@/services/api";

type Props = NativeStackScreenProps<StudentStackParamList, "SafeSpaceCase">;

/** One case: what the student sent, its status, and the thread with the school. */
export default function SafeSpaceCaseScreen({ navigation, route }: Props) {
  const { caseId } = route.params;
  const detail = useSafeSpaceCase(caseId);
  const [text, setText] = useState("");
  const { submit, isPending, error } = useSendSafeSpaceMessage(() => setText(""));

  const data = detail.data;
  // `canReply` is the server's word; the status check covers an older server.
  const closed = data ? data.canReply === false || data.status === 4 : false;
  const canSend = text.trim().length > 0 && !isPending && !closed;

  return (
    <ScreenTemplate
      variant="form"
      title={data?.categoryName ?? "Case"}
      onBack={() => navigation.goBack()}
      bottomContent={
        data ? (
          closed ? (
            <View style={styles.footer}>
              <Text style={styles.closedText} color={Palette.text.secondary}>
                This case is closed. Start a new one from Safe Space if you need to.
              </Text>
            </View>
          ) : (
            <View style={styles.footer}>
              {error ? (
                <Text style={styles.sendError} color={Palette.status.danger.fg}>
                  {error.message || "Couldn't send. Please try again."}
                </Text>
              ) : null}
              <View style={styles.composer}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Write a message"
                placeholderTextColor={Palette.text.tertiary}
                maxLength={SAFE_SPACE_MAX_TEXT_LENGTH}
                multiline
                style={styles.input}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send message"
                disabled={!canSend}
                onPress={() => submit({ caseId, text: text.trim() })}
                style={[styles.send, !canSend && styles.sendDisabled]}
              >
                <PaperPlaneTiltIcon size={20} weight="fill" color={Palette.text.onBrand} />
              </Pressable>
              </View>
            </View>
          )
        ) : undefined
      }
    >
      <QueryState isLoading={detail.isLoading} error={detail.error} onRetry={detail.refetch}>
        {data ? (
          <View style={styles.body}>
            <View style={[styles.card, Shadow.card]}>
              <View style={styles.pills}>
                <StatusPill status={data.status} />
                {data.isUrgent ? <UrgentPill /> : null}
                <View style={styles.identity}>
                  {data.shareIdentity ? (
                    <UserCircleIcon size={15} color={Palette.text.secondary} />
                  ) : (
                    <EyeSlashIcon size={15} color={Palette.text.secondary} />
                  )}
                  <Text style={Type.caption} color={Palette.text.secondary}>
                    {data.shareIdentity ? "Name shared" : "Name hidden"}
                  </Text>
                </View>
              </View>
              <Text style={Type.body} color={Palette.text.body}>
                {data.description}
              </Text>
              {data.attachments.map((file) => (
                <Pressable
                  key={file.id}
                  onPress={async () =>
                    navigation.navigate("Pdf", {
                      title: "Photo",
                      uri: safeSpaceApi.attachmentUrl(caseId, file.id),
                      headers: await safeSpaceApi.attachmentHeaders(),
                      kind: file.contentType.startsWith("image/") ? "image" : "pdf",
                    })
                  }
                  style={styles.attachment}
                >
                  <ImageIcon size={18} color={Palette.action.primary} />
                  <Text style={Type.meta} color={Palette.action.primary}>
                    {file.fileName}
                  </Text>
                </Pressable>
              ))}
              <Text style={Type.caption} color={Palette.text.tertiary}>
                Sent {formatCaseDate(data.createdAt)}
              </Text>
            </View>

            {data.messages.length ? (
              <View style={styles.thread}>
                {data.messages.map((message) => (
                  <View
                    key={message.id}
                    style={[
                      styles.bubble,
                      message.fromStudent ? styles.mine : styles.theirs,
                    ]}
                  >
                    {!message.fromStudent ? (
                      <Text style={styles.sender} color={Palette.action.primary}>
                        {message.senderLabel ?? "School"}
                      </Text>
                    ) : null}
                    <Text
                      style={styles.bubbleText}
                      color={message.fromStudent ? Palette.text.onBrand : Palette.text.primary}
                    >
                      {message.text}
                    </Text>
                    <Text
                      style={styles.time}
                      color={message.fromStudent ? Palette.text.onBrand : Palette.text.tertiary}
                    >
                      {formatCaseDate(message.sentAt)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.waiting} color={Palette.text.secondary}>
                No reply yet. You&apos;ll get a notification when the school answers.
              </Text>
            )}
          </View>
        ) : null}
      </QueryState>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 16,
  },
  card: {
    gap: 10,
    padding: 16,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  pills: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  identity: { flexDirection: "row", alignItems: "center", gap: 4 },
  attachment: { flexDirection: "row", alignItems: "center", gap: 6 },
  thread: { gap: 8 },
  bubble: { maxWidth: "85%", padding: 12, borderRadius: 16, gap: 4 },
  mine: { alignSelf: "flex-end", backgroundColor: Palette.action.primary },
  theirs: { alignSelf: "flex-start", backgroundColor: Palette.surface.card },
  sender: { fontSize: 12, fontWeight: "600" },
  bubbleText: { fontSize: 15, lineHeight: 21 },
  time: { fontSize: 11, opacity: 0.8, alignSelf: "flex-end" },
  waiting: { textAlign: "center", fontSize: 14, lineHeight: 20 },
  footer: { paddingHorizontal: Spacing.screenX, paddingVertical: 10 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border.default,
    backgroundColor: Palette.surface.card,
    fontSize: 15,
    color: Palette.text.primary,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.action.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendDisabled: { opacity: 0.4 },
  sendError: { fontSize: 13, lineHeight: 18, marginBottom: 6 },
  closedText: { textAlign: "center", fontSize: 13, lineHeight: 19 },
});
