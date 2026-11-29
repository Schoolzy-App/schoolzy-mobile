import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import type { AnswerDraft } from "@/types/questions";

/**
 * Answers kept on the phone while a homework, exam or self-test is being
 * answered, so closing the app (or it being killed) loses nothing. Removed
 * once the submit succeeds.
 *
 * SecureStore is the only key-value store in the app, and Android warns
 * above ~2 KB per value, so the JSON is split into small chunks (Arabic text
 * is 2 bytes a character). The browser preview uses localStorage.
 */

export interface StoredDraft {
  answers: Record<number, AnswerDraft>;
  /** Picked files (homework only): local URIs, re-read on submit. */
  files?: { uri: string; name: string; type: string; size?: number }[];
  savedAt: number;
}

const CHUNK = 900;
const safeKey = (key: string) => `draft_${key.replace(/[^A-Za-z0-9._-]/g, "_")}`;

const web = Platform.OS === "web";
const webStore = (): Storage | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

async function getRaw(key: string): Promise<string | null> {
  if (web) return webStore()?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}
async function setRaw(key: string, value: string): Promise<void> {
  if (web) {
    webStore()?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}
async function deleteRaw(key: string): Promise<void> {
  if (web) {
    webStore()?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function loadDraft(key: string): Promise<StoredDraft | null> {
  try {
    const base = safeKey(key);
    const count = Number(await getRaw(`${base}.n`));
    if (!count) return null;
    const parts: string[] = [];
    for (let i = 0; i < count; i++) parts.push((await getRaw(`${base}.${i}`)) ?? "");
    return JSON.parse(parts.join("")) as StoredDraft;
  } catch {
    return null;
  }
}

/** Saves and clears run one at a time, so chunks from two saves never mix. */
let queue: Promise<void> = Promise.resolve();
const enqueue = (task: () => Promise<void>) => (queue = queue.then(task, task));

export function saveDraft(key: string, draft: Omit<StoredDraft, "savedAt">): Promise<void> {
  return enqueue(() => writeDraft(key, draft));
}

export function clearDraft(key: string): Promise<void> {
  return enqueue(() => removeDraft(key));
}

async function writeDraft(key: string, draft: Omit<StoredDraft, "savedAt">): Promise<void> {
  try {
    const base = safeKey(key);
    const json = JSON.stringify({ ...draft, savedAt: Date.now() });
    const chunks = Math.max(1, Math.ceil(json.length / CHUNK));
    const old = Number(await getRaw(`${base}.n`)) || 0;
    for (let i = 0; i < chunks; i++) await setRaw(`${base}.${i}`, json.slice(i * CHUNK, (i + 1) * CHUNK));
    await setRaw(`${base}.n`, String(chunks));
    for (let i = chunks; i < old; i++) await deleteRaw(`${base}.${i}`);
  } catch {
    // A failed save keeps the answers on screen; there's nothing better to do here.
  }
}

async function removeDraft(key: string): Promise<void> {
  try {
    const base = safeKey(key);
    const n = Number(await getRaw(`${base}.n`)) || 0;
    for (let i = 0; i < n; i++) await deleteRaw(`${base}.${i}`);
    await deleteRaw(`${base}.n`);
  } catch {
    // ignore
  }
}
