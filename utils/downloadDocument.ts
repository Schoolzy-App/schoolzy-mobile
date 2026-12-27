import { Alert, Platform } from "react-native";
import ReactNativeBlobUtil from "react-native-blob-util";

import { createLogger } from "@/utils/logger";

const log = createLogger("download");

/** Android 10 (API 29): the first version that saves to Downloads without a storage permission. */
const ANDROID_Q = 29;

const EXTENSION_BY_MIME: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/heic": "heic",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "text/plain": "txt",
  "text/csv": "csv",
  "application/zip": "zip",
};

export type DownloadInput = {
  /** Absolute URL of the file endpoint. */
  uri: string;
  /** Auth headers, the same ones the viewer uses. */
  headers?: Record<string, string>;
  /** Used for the file name when the server sends none. */
  title: string;
};

/** A downloaded copy in the app's cache, ready to save or share. */
type LocalFile = { path: string; name: string; mime: string };

/** Header names arrive in whatever case the platform keeps them. */
function header(headers: Record<string, unknown> | undefined, name: string): string | undefined {
  if (!headers) return undefined;
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name);
  const value = key ? headers[key] : undefined;
  return typeof value === "string" ? value : undefined;
}

/**
 * The real file name from `Content-Disposition`. The API sends it as
 * `filename*=UTF-8''<encoded>` (see the Mobile API's file endpoints), and
 * sometimes a plain `filename=` too.
 */
function fileNameFromDisposition(disposition: string | undefined): string | undefined {
  if (!disposition) return undefined;

  const star = /filename\*\s*=\s*(?:[\w-]+'[^']*')?([^;]+)/i.exec(disposition);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {
      // Fall through to the plain parameter.
    }
  }

  const plain = /filename\s*=\s*("([^"]*)"|[^;]+)/i.exec(disposition);
  return plain ? (plain[2] ?? plain[1]).trim() : undefined;
}

/** Strips characters that no file system accepts in a name. */
function safeName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_").trim();
  return cleaned || "document";
}

function withExtension(name: string, mime: string): string {
  if (/\.[a-z0-9]{2,5}$/i.test(name)) return name;
  const ext = EXTENSION_BY_MIME[mime];
  return ext ? `${name}.${ext}` : name;
}

/** Downloads the file into the app's cache under its real name. */
async function fetchToCache({ uri, headers, title }: DownloadInput): Promise<LocalFile> {
  const { fs } = ReactNativeBlobUtil;
  const tempPath = `${fs.dirs.CacheDir}/download-${Date.now()}`;

  const response = await ReactNativeBlobUtil.config({ path: tempPath }).fetch(
    "GET",
    uri,
    headers ?? {},
  );

  const info = response.info();
  if (info.status < 200 || info.status >= 300) {
    await fs.unlink(tempPath).catch(() => undefined);
    throw new Error(`Server returned ${info.status}`);
  }

  const mime =
    (header(info.headers, "content-type") ?? "application/octet-stream")
      .split(";")[0]
      .trim()
      .toLowerCase();
  const name = safeName(
    withExtension(fileNameFromDisposition(header(info.headers, "content-disposition")) ?? title, mime),
  );

  // Every download gets its own folder, so two files with one name never clash.
  const folder = `${fs.dirs.CacheDir}/documents/${Date.now()}`;
  await fs.mkdir(folder);
  const path = `${folder}/${name}`;
  await fs.mv(tempPath, path);

  return { path, name, mime };
}

/** Android 10+: copies the file into the phone's Downloads folder. */
async function saveToDownloads(file: LocalFile): Promise<void> {
  // The native side reads `name`/`parentFolder`/`mimeType`; the typings name
  // a `path` field instead, hence the cast.
  const descriptor = { name: file.name, parentFolder: "", mimeType: file.mime };
  await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
    descriptor as unknown as Parameters<typeof ReactNativeBlobUtil.MediaCollection.copyToMediaStore>[0],
    "Download",
    file.path,
  );
}

/** Hands the file to another app (a viewer, Drive, WhatsApp…). */
async function openWith(file: LocalFile): Promise<void> {
  await ReactNativeBlobUtil.android.actionViewIntent(file.path, file.mime, "Open with");
}

/**
 * Download a document the app shows, so the user keeps a copy.
 *
 * - iPhone: the share sheet, with Save to Files, AirDrop, WhatsApp, Mail…
 * - Android 10+: saved straight to Downloads, with an offer to open it.
 * - Older Android: the "Open with" chooser, since saving there needs a
 *   storage permission the app doesn't ask for.
 *
 * Shows its own alert on failure, so callers only need to track "busy".
 */
export async function downloadDocument(input: DownloadInput): Promise<void> {
  let file: LocalFile;
  try {
    file = await fetchToCache(input);
  } catch (error) {
    log.warn(`download failed for ${input.uri}`, {
      message: error instanceof Error ? error.message : String(error),
    });
    Alert.alert("Download failed", "We couldn't download this file. Please try again.");
    return;
  }

  try {
    if (Platform.OS === "ios") {
      ReactNativeBlobUtil.ios.presentOptionsMenu(file.path);
      return;
    }

    if (Platform.OS === "android" && Number(Platform.Version) >= ANDROID_Q) {
      await saveToDownloads(file);
      Alert.alert("Downloaded", `${file.name} was saved to your Downloads folder.`, [
        { text: "OK", style: "cancel" },
        { text: "Open", onPress: () => void openWith(file).catch(() => undefined) },
      ]);
      return;
    }

    await openWith(file);
  } catch (error) {
    log.warn(`saving ${file.name} failed`, {
      message: error instanceof Error ? error.message : String(error),
    });
    Alert.alert("Download failed", "We couldn't save this file on your phone.");
  }
}
