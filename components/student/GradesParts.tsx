import React from "react";
import { StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette, Type } from "@/constants/tokens";
import type { ClassworkItemDto } from "@/types/api";

import { formatSchoolDate, percentText, scoreText } from "./ClassroomParts";

/** The subject average ("—" before anything is graded). */
export function AverageBadge({ value, color }: { value: number | null; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: `${color}1F` }]}>
      <Text style={styles.badgeText} color={value == null ? Palette.text.tertiary : color}>
        {percentText(value)}
      </Text>
    </View>
  );
}

const STATE_LABEL: Record<ClassworkItemDto["status"], string> = {
  none: "",
  assigned: "Not handed in",
  missing: "Missing",
  turnedIn: "Waiting for a grade",
  graded: "",
};

/** Homework and exams of one subject with their score or state. */
export function GradedList({ items }: { items: ClassworkItemDto[] }) {
  const work = items.filter((i) => i.kind !== "material");
  if (!work.length) {
    return (
      <Text style={Type.caption} color={Palette.text.tertiary}>
        No homework or exams yet.
      </Text>
    );
  }

  return (
    <View style={styles.list}>
      {work.map((item) => {
        const score = scoreText(item);
        const missing = item.status === "missing";
        return (
          <View key={`${item.kind}-${item.id}`} style={styles.row}>
            <View style={styles.flex}>
              <Text style={Type.meta} color={Palette.text.primary} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={Type.caption} color={Palette.text.tertiary}>
                {item.kind === "exam" ? "Exam" : "Homework"}
                {item.endDate ? ` · ${formatSchoolDate(item.endDate, false)}` : ""}
              </Text>
            </View>
            <Text
              style={item.status === "graded" ? styles.score : Type.caption}
              color={
                item.status === "graded"
                  ? Palette.text.primary
                  : missing
                    ? Palette.status.danger.fg
                    : Palette.text.secondary
              }
            >
              {item.status === "graded" ? (score ?? "Graded") : STATE_LABEL[item.status]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 13, fontWeight: "700" },
  list: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  flex: { flex: 1, gap: 1 },
  score: { fontSize: 14, fontWeight: "700" },
});
