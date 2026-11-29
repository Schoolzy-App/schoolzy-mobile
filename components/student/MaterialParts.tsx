import {
  FileAudioIcon,
  FileIcon,
  FileImageIcon,
  FilePdfIcon,
  FileVideoIcon,
  type Icon,
} from "phosphor-react-native";

import type { MaterialAttachmentKind } from "@/types/api";

/** Shared by the materials list and the material page. */

export const ATTACHMENT_KIND: Record<MaterialAttachmentKind, { label: string; Icon: Icon; color: string }> = {
  pdf: { label: "PDF", Icon: FilePdfIcon, color: "#C62828" },
  image: { label: "Image", Icon: FileImageIcon, color: "#2E8B3A" },
  video: { label: "Video", Icon: FileVideoIcon, color: "#4E7FD0" },
  audio: { label: "Audio", Icon: FileAudioIcon, color: "#9437F0" },
  file: { label: "File", Icon: FileIcon, color: "#6C6C70" },
};

/** The list sends MIME types; the detail sends a kind. Same rule as the server. */
export function kindOfMime(mime: string): MaterialAttachmentKind {
  const m = mime.toLowerCase();
  if (m === "application/pdf") return "pdf";
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("audio/")) return "audio";
  return "file";
}

export function fileSize(bytes: number | null): string | null {
  if (bytes == null) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
