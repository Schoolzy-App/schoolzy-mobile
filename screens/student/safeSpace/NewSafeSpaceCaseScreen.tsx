import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import {
  CameraIcon,
  CheckIcon,
  LifebuoyIcon,
  PaperPlaneTiltIcon,
  WarningIcon,
  XIcon,
} from "phosphor-react-native";
import React, { useCallback, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, View } from "react-native";

import {
  ErrorBanner,
  Field,
  InfoHint,
  LockNote,
  OptionTile,
  RadioCard,
  TextField,
} from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import { categoryIcon } from "@/components/safeSpace/SafeSpaceParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Size, Spacing, Type } from "@/constants/tokens";
import { useCreateSafeSpaceCase, useSafeSpaceCategories } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import {
  SAFE_SPACE_MAX_ATTACHMENTS,
  SAFE_SPACE_MAX_PHOTO_BYTES,
  SAFE_SPACE_MAX_TEXT_LENGTH,
} from "@/services/api";
import type { UploadFile } from "@/services/api/multipart";
import { ApiError } from "@/types/api";
import { confirmAction } from "@/utils/confirm";

type Props = NativeStackScreenProps<StudentStackParamList, "NewSafeSpaceCase">;

const DESCRIPTION_MAX_LENGTH = SAFE_SPACE_MAX_TEXT_LENGTH;

/** Egypt's national child helpline (NCCM), free and open around the clock. */
const CHILD_HELPLINE = "16000";

type Identity = "share" | "hide" | null;

/**
 * New Safe Space case, on one page so a student in a hard moment has as few
 * steps as possible. The identity choice has no default: the student has to
 * pick "share my name" or "hide my name" themselves.
 */
export default function NewSafeSpaceCaseScreen({ navigation }: Props) {
  const categories = useSafeSpaceCategories();

  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [description, setDescription] = useState("");
  const [identity, setIdentity] = useState<Identity>(null);
  const [isUrgent, setIsUrgent] = useState(false);
  const [photos, setPhotos] = useState<UploadFile[]>([]);
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState<{ urgent: boolean } | null>(null);

  const { submit, retry, canRetry, isPending, error } = useCreateSafeSpaceCase(
    () => setSent({ urgent: isUrgent }),
  );

  const errors = {
    category: categoryId === null ? "Choose what this is about." : null,
    description:
      description.trim().length < 10
        ? "Tell us a little more (at least 10 characters)."
        : null,
    identity:
      identity === null ? "Choose whether the school can know it's you." : null,
  };
  const show = (key: keyof typeof errors) => (tried ? errors[key] : null);

  const pickPhoto = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission needed", "Please allow photo access to add a photo.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      // Below 1 makes the picker re-encode to JPEG, so an iPhone's HEIC photo
      // arrives in a format the server accepts (JPEG or PNG only).
      quality: 0.8,
      // No location or camera details from the app's side. The server strips
      // metadata again, since the library can still pass the original file.
      exif: false,
    });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    const extension = asset.uri.split(".").pop()?.toLowerCase();
    const mime =
      asset.mimeType ?? (extension === "png" ? "image/png" : "image/jpeg");
    if (mime !== "image/jpeg" && mime !== "image/png") {
      Alert.alert("Can't add this photo", "Please choose a JPEG or PNG photo.");
      return;
    }
    if (asset.fileSize && asset.fileSize > SAFE_SPACE_MAX_PHOTO_BYTES) {
      Alert.alert("Photo too large", "Please choose a photo under 8 MB.");
      return;
    }
    setPhotos((current) =>
      [
        ...current,
        {
          uri: asset.uri,
          // A generic name: the original file name can carry a date or name.
          name: `photo-${current.length + 1}.${extension === "png" ? "png" : "jpg"}`,
          type: mime,
        },
      ].slice(0, SAFE_SPACE_MAX_ATTACHMENTS),
    );
  }, []);

  const send = () => {
    setTried(true);
    if (errors.category || errors.description || errors.identity) return;
    if (canRetry) {
      retry();
      return;
    }

    const who =
      identity === "share"
        ? "The school will see your name and class."
        : "The school will not see your name. You can still follow up here.";

    confirmAction(
      "Send to the school?",
      `${who}
You can't change this later.`,
      "Send",
      () =>
        submit({
          categoryId: categoryId as number,
          description: description.trim(),
          shareIdentity: identity === "share",
          isUrgent,
          attachments: photos,
        }),
    );
  };

  // ── Sent ─────────────────────────────────────────────────────────────────
  if (sent) {
    return (
      <ScreenTemplate variant="form" title="Sent" onBack={() => navigation.popTo("SafeSpace")}>
        <View style={styles.success}>
          <View style={styles.successCircle}>
            <CheckIcon weight="bold" size={40} color={Palette.feedback.success} />
          </View>
          <Text style={Type.cardHeading}>Thank you for telling us</Text>
          <Text style={styles.successBody} color={Palette.text.secondary}>
            The school&apos;s wellbeing team will read it. You&apos;ll see
            their reply in Safe Space.
          </Text>

          {sent.urgent ? (
            <View style={styles.helpCard}>
              <View style={styles.helpTitle}>
                <LifebuoyIcon size={20} weight="fill" color={Palette.status.danger.fg} />
                <Text style={Type.cardHeading} color={Palette.status.danger.fg}>
                  If you need help right now
                </Text>
              </View>
              <Text style={styles.helpText} color={Palette.text.body}>
                Talk to a teacher or adult you trust at school, or call the child
                helpline {CHILD_HELPLINE}. It&apos;s free and open all day and
                night.
              </Text>
            </View>
          ) : null}

          <View style={styles.successButtons}>
            <FormButton label="Back to Safe Space" onPress={() => navigation.popTo("SafeSpace")} />
          </View>
        </View>
      </ScreenTemplate>
    );
  }

  const submitMessage =
    error instanceof ApiError
      ? error.message
      : error
        ? "Could not send. Please try again."
        : null;

  return (
    <ScreenTemplate
      variant="form"
      title="Tell us something"
      onBack={() => navigation.goBack()}
      bottomContent={
        <View style={styles.footer}>
          <FormButton
            label={isPending ? "Sending…" : canRetry ? "Retry" : "Send"}
            Icon={PaperPlaneTiltIcon}
            loading={isPending}
            onPress={send}
          />
        </View>
      }
    >
      <QueryState
        isLoading={categories.isLoading}
        error={categories.error}
        onRetry={categories.refetch}
      >
        <View style={styles.body}>
          {submitMessage ? (
            <ErrorBanner title="Not sent" message={submitMessage} />
          ) : null}

          <Field label="What is this about?" error={show("category")}>
            <View style={styles.grid}>
              {(categories.data ?? []).map((category) => (
                <View key={category.id} style={styles.half}>
                  <OptionTile
                    label={category.name}
                    Icon={categoryIcon(category.name, category.id)}
                    selected={categoryId === category.id}
                    onPress={() => setCategoryId(category.id)}
                    invalid={!!show("category")}
                  />
                </View>
              ))}
            </View>
          </Field>

          <Field
            label="What happened?"
            hint={`${description.length}/${DESCRIPTION_MAX_LENGTH}`}
            error={show("description")}
          >
            <TextField
              value={description}
              onChangeText={setDescription}
              placeholder="Write as much or as little as you want. When, where and who helps the school act."
              maxLength={DESCRIPTION_MAX_LENGTH}
              multilineArea
              invalid={!!show("description")}
            />
          </Field>

          <Field
            label="Photos"
            hint={`Optional · up to ${SAFE_SPACE_MAX_ATTACHMENTS}`}
          >
            <View style={styles.photos}>
              {photos.map((photo, index) => (
                <View key={photo.uri} style={styles.photo}>
                  <Image source={{ uri: photo.uri }} style={styles.photoImage} />
                  <Pressable
                    accessibilityLabel="Remove photo"
                    onPress={() => setPhotos((p) => p.filter((_, i) => i !== index))}
                    style={styles.photoRemove}
                    hitSlop={6}
                  >
                    <XIcon size={12} weight="bold" color={Palette.text.onBrand} />
                  </Pressable>
                </View>
              ))}
              {photos.length < SAFE_SPACE_MAX_ATTACHMENTS ? (
                <Pressable
                  onPress={pickPhoto}
                  style={styles.addPhoto}
                  accessibilityRole="button"
                  accessibilityLabel="Add photo"
                >
                  <CameraIcon size={22} color={Palette.action.primary} />
                </Pressable>
              ) : null}
            </View>
          </Field>

          <Field
            label="Can the school know it's you?"
            error={show("identity")}
          >
            <View style={styles.stack}>
              <RadioCard
                title="Share my name"
                description="The school sees your name and class, so they can talk to you in person."
                selected={identity === "share"}
                onPress={() => setIdentity("share")}
                invalid={!!show("identity")}
              />
              <RadioCard
                title="Hide my name"
                description="The school sees what you wrote but not who you are. You can still chat with them here."
                selected={identity === "hide"}
                onPress={() => setIdentity("hide")}
                invalid={!!show("identity")}
              />
            </View>
          </Field>

          <OptionTile
            label="I need help today"
            Icon={WarningIcon}
            iconWeight="fill"
            iconColor={Palette.status.danger.fg}
            accent={Palette.status.danger.fg}
            labelStyle="semibold"
            height={Size.methodOption + 8}
            selected={isUrgent}
            onPress={() => setIsUrgent((v) => !v)}
          />
          <InfoHint text="Urgent cases go to the top of the list for the people who handle them." />

          <LockNote text="Only the school's named wellbeing team reads this. If you hide your name, nobody at school can see who sent it." />
        </View>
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
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  half: { width: "48%", flexGrow: 1 },
  stack: { gap: 8 },
  photos: { flexDirection: "row", gap: 10 },
  photo: { width: 72, height: 72 },
  photoImage: { width: 72, height: 72, borderRadius: 12 },
  photoRemove: {
    position: "absolute",
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Palette.surface.toast,
    alignItems: "center",
    justifyContent: "center",
  },
  addPhoto: {
    width: 72,
    height: 72,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: Palette.form.dashedUpload,
    backgroundColor: Palette.surface.card,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: { paddingHorizontal: Spacing.screenX, paddingVertical: 12 },
  success: {
    alignItems: "center",
    gap: 14,
    paddingTop: 48,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  successCircle: {
    width: Size.successCircle,
    height: Size.successCircle,
    borderRadius: Size.successCircle / 2,
    backgroundColor: Palette.feedback.successTint,
    alignItems: "center",
    justifyContent: "center",
  },
  successBody: { maxWidth: 300, fontSize: 15, lineHeight: 22, textAlign: "center" },
  helpCard: {
    alignSelf: "stretch",
    gap: 8,
    padding: 16,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.status.danger.tint,
  },
  helpTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
  helpText: { fontSize: 14, lineHeight: 21 },
  successButtons: { alignSelf: "stretch", marginTop: 8 },
});
