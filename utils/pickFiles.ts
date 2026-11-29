import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";

import type { UploadFile } from "@/services/api/multipart";

/**
 * Picking homework answer files: photos (camera or gallery, re-encoded to
 * JPEG at quality 0.7, so 1–2 MB and never HEIC, which the server refuses)
 * and PDFs (`expo-document-picker`, a native module: needs a store build).
 */

export interface PickedFile extends UploadFile {
  size?: number;
}

export type PickResult = { files: PickedFile[] } | { denied: true } | { cancelled: true };

const photoName = (uri: string, i: number) => {
  const tail = uri.split("/").pop()?.split("?")[0] ?? "";
  const base = tail.replace(/\.[^.]+$/, "") || `photo-${Date.now()}-${i}`;
  return `${base}.jpg`;
};

export async function pickPhotos(source: "camera" | "library", max: number): Promise<PickResult> {
  const perm =
    source === "camera"
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return { denied: true };

  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 0.7,
    exif: false,
    allowsMultipleSelection: source === "library" && max > 1,
    selectionLimit: max,
  };
  const result =
    source === "camera"
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return { cancelled: true };
  return {
    files: result.assets.slice(0, max).map((a, i) => ({
      uri: a.uri,
      name: photoName(a.fileName ?? a.uri, i),
      type: "image/jpeg",
      size: a.fileSize ?? undefined,
    })),
  };
}

export async function pickPdfs(max: number): Promise<PickResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/pdf",
    multiple: max > 1,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return { cancelled: true };
  return {
    files: result.assets.slice(0, max).map((a) => ({
      uri: a.uri,
      name: a.name.toLowerCase().endsWith(".pdf") ? a.name : `${a.name}.pdf`,
      type: "application/pdf",
      size: a.size ?? undefined,
    })),
  };
}

export function formatBytes(bytes?: number | null): string {
  if (bytes == null) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
