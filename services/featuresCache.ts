import * as SecureStore from "expo-secure-store";

import { parseServerFeatures, type ServerFeatures } from "@/types/api";

/**
 * The last feature switches the server sent, kept on the device so the app
 * still knows what's on when it starts offline. Not secret, but SecureStore
 * is what the app already uses for small values on every platform.
 */
const KEY = "server_features_v1";

export async function readCachedFeatures(): Promise<ServerFeatures | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return raw ? parseServerFeatures(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export async function writeCachedFeatures(features: ServerFeatures): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, JSON.stringify(features));
  } catch {
    // A cache that can't be written just means a fresh fetch next start.
  }
}
