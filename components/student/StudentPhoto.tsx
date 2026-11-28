import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette } from "@/constants/tokens";
import { API_BASE_URL } from "@/services/api/config";
import { fileAuthHeaders } from "@/services/api/fileAuth";

/**
 * The signed-in student's photo (`GET student/me/photo`, bearer token), with
 * their initials until it loads and whenever there is none (null path, 404,
 * offline). Students can't change it; the school sets it on the web.
 */
export function StudentPhoto({
  photoUrl,
  initials,
  size = 58,
  fallbackColor,
}: {
  photoUrl: string | null;
  initials: string;
  size?: number;
  fallbackColor: string;
}) {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  /** The photo path that failed to load; a new path gets a fresh try. */
  const [failedFor, setFailedFor] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (photoUrl) {
      void fileAuthHeaders().then((h) => {
        if (alive) setHeaders(h);
      });
    }
    return () => {
      alive = false;
    };
  }, [photoUrl]);

  const uri = photoUrl
    ? /^https?:\/\//i.test(photoUrl)
      ? photoUrl
      : `${API_BASE_URL}${photoUrl.startsWith("/") ? "" : "/"}${photoUrl}`
    : null;
  const ring = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View
      style={[styles.ring, ring, { backgroundColor: fallbackColor }]}
      accessibilityRole="image"
      accessibilityLabel="Your photo"
    >
      <Text style={[styles.initials, { fontSize: size * 0.34 }]} color={Palette.text.onBrand}>
        {initials}
      </Text>
      {uri && headers && failedFor !== photoUrl ? (
        <Image
          source={{ uri, headers }}
          style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
          onError={() => setFailedFor(photoUrl)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.85)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  initials: { fontWeight: "800" },
});
