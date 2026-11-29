import {
  ExamIcon,
  FolderOpenIcon,
  NotebookIcon,
  PaperclipIcon,
  type Icon,
} from "phosphor-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette, Radius, Shadow, Type } from "@/constants/tokens";
import type { ClassworkItemDto, ClassworkKind, ClassworkStatus } from "@/types/api";

/** Shared pieces of the student classroom screens (Home, Subject, To-do, Grades). */

export const KIND_ICON: Record<ClassworkKind, Icon> = {
  homework: NotebookIcon,
  exam: ExamIcon,
  material: FolderOpenIcon,
};

const KIND_LABEL: Record<ClassworkKind, string> = {
  homework: "Homework",
  exam: "Exam",
  material: "Material",
};

/**
 * Homework/exam dates come school-local with no zone ("2026-11-30T23:59:00").
 * Read the parts as written instead of letting `Date` shift them to the
 * phone's zone.
 */
export function parseSchoolDate(value: string): Date | null {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  const [, y, mo, d, h = "0", mi = "0"] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi));
}

export function formatSchoolDate(value: string | null, withTime = true): string {
  if (!value) return "";
  const date = parseSchoolDate(value);
  if (!date) return "";
  const day = date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  if (!withTime || (date.getHours() === 0 && date.getMinutes() === 0)) return day;
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${day}, ${time}`;
}

/** "Due Mon 30 Nov, 23:59", or "No due date". Materials have no line. */
export function dueLine(item: ClassworkItemDto): string {
  if (item.kind === "material") return `Posted ${formatSchoolDate(item.postedAt, false)}`;
  if (!item.endDate) return "No due date";
  return `Due ${formatSchoolDate(item.endDate)}`;
}

/** "8/10", or "8" when the teacher set no maximum. */
export function scoreText(item: ClassworkItemDto): string | null {
  if (item.score == null) return null;
  const score = Number(item.score.toFixed(2));
  return item.points != null ? `${score}/${Number(item.points.toFixed(2))}` : `${score}`;
}

export function percentText(value: number | null): string {
  return value == null ? "—" : `${Math.round(value)}%`;
}

const STATUS: Record<
  Exclude<ClassworkStatus, "none">,
  { label: string; fg: string; bg: string }
> = {
  assigned: { label: "Assigned", fg: Palette.status.info.fg, bg: Palette.status.info.tint },
  missing: { label: "Missing", fg: Palette.status.danger.fg, bg: Palette.status.danger.tint },
  turnedIn: {
    label: "Turned in",
    fg: Palette.status.neutral.fg,
    bg: Palette.status.neutral.tint,
  },
  graded: { label: "Graded", fg: Palette.status.success.fg, bg: Palette.status.success.tint },
};

export function WorkStatusPill({ item }: { item: ClassworkItemDto }) {
  if (item.status === "none") return null;
  const style = STATUS[item.status];
  const label =
    item.status === "graded" ? (scoreText(item) ?? style.label) : style.label;
  return (
    <View style={[styles.pill, { backgroundColor: style.bg }]}>
      <Text style={styles.pillText} color={style.fg}>
        {label}
      </Text>
    </View>
  );
}

/**
 * One homework, exam or material. `subjectName` is shown on lists that mix
 * subjects (To-do); the colour stripe is the subject's.
 */
export function ClassworkRow({
  item,
  colorHex,
  subjectName,
  onPress,
}: {
  item: ClassworkItemDto;
  colorHex: string;
  subjectName?: string;
  /** Rows that open something (materials today; homework and exams later). */
  onPress?: () => void;
}) {
  const KindIcon = KIND_ICON[item.kind];
  const meta = [subjectName, KIND_LABEL[item.kind]].filter(Boolean).join(" · ");

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [styles.row, Shadow.card, pressed && { opacity: 0.7 }]}
      accessible
      accessibilityLabel={`${item.title}. ${meta}. ${dueLine(item)}`}
    >
      <View style={[styles.stripe, { backgroundColor: colorHex }]} />
      <View style={[styles.kindIcon, { backgroundColor: `${colorHex}1F` }]}>
        <KindIcon size={18} weight="fill" color={colorHex} />
      </View>
      <View style={styles.rowText}>
        <Text style={Type.itemTitle} color={Palette.text.primary} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={Type.caption} color={Palette.text.secondary} numberOfLines={1}>
          {meta}
        </Text>
        <View style={styles.rowFoot}>
          <Text
            style={Type.caption}
            color={item.status === "missing" ? Palette.status.danger.fg : Palette.text.tertiary}
          >
            {dueLine(item)}
          </Text>
          {item.attachmentsCount > 0 ? (
            <View style={styles.attach}>
              <PaperclipIcon size={12} color={Palette.text.tertiary} />
              <Text style={Type.caption} color={Palette.text.tertiary}>
                {item.attachmentsCount}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <WorkStatusPill item={item} />
    </Pressable>
  );
}

/** Initials in a coloured circle (teachers, classmates). */
export function InitialsAvatar({
  initials,
  color,
  size = 36,
}: {
  initials: string;
  color: string;
  size?: number;
}) {
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]} color={Palette.text.onBrand}>
        {initials || "?"}
      </Text>
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return (
    <Text style={[Type.sectionTitle, styles.section]} color={Palette.text.primary}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, alignSelf: "center" },
  pillText: { fontSize: 12, fontWeight: "600" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingRight: 12,
    paddingLeft: 16,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
    overflow: "hidden",
  },
  stripe: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4 },
  kindIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: { flex: 1, gap: 2 },
  rowFoot: { flexDirection: "row", alignItems: "center", gap: 10 },
  attach: { flexDirection: "row", alignItems: "center", gap: 2 },
  avatar: { alignItems: "center", justifyContent: "center" },
  avatarText: { fontWeight: "700" },
  section: { marginTop: 8 },
});
