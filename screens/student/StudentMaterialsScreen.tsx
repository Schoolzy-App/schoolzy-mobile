import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CaretRightIcon, FolderOpenIcon } from "phosphor-react-native";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import FilterChips from "@/components/FilterChips";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { formatSchoolDate } from "@/components/student/ClassroomParts";
import { ATTACHMENT_KIND, kindOfMime } from "@/components/student/MaterialParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useStudentMaterials } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";

/**
 * Every published material of the student's class this year, newest first
 * (`student/materials`), with a chip per subject. A subject's own materials
 * are also on its Subject page.
 */
export default function StudentMaterialsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const query = useStudentMaterials();
  const [subject, setSubject] = useState<string>("all");
  const all = query.data ?? [];

  const subjects = [...new Map(all.map((m) => [String(m.subjectId), m.subjectName])).entries()];
  const items = subject === "all" ? all : all.filter((m) => String(m.subjectId) === subject);

  return (
    <ScreenTemplate title="Materials" scrollHeader>
      <View style={styles.content}>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={query.refetch}
          isEmpty={!all.length}
          emptyMessage="Your teachers haven't posted any materials yet."
        >
          {subjects.length > 1 ? (
            <FilterChips<string>
              size="sm"
              value={subject}
              onChange={setSubject}
              options={[
                { value: "all", label: "All", count: all.length },
                ...subjects.map(([id, name]) => ({
                  value: id,
                  label: name,
                  count: all.filter((m) => String(m.subjectId) === id).length,
                })),
              ]}
            />
          ) : null}

          {items.length ? (
            items.map((m) => {
              const kinds = [...new Set(m.attachmentTypes.map(kindOfMime))];
              const main = ATTACHMENT_KIND[kinds[0] ?? "file"];
              return (
                <Pressable
                  key={m.id}
                  onPress={() => navigation.navigate("StudentMaterial", { id: m.id, title: m.title })}
                  accessibilityRole="button"
                  accessibilityLabel={`${m.title}, ${m.subjectName}, ${m.attachmentsCount} files`}
                  style={({ pressed }) => [styles.row, Shadow.card, pressed && styles.pressed]}
                >
                  <View style={[styles.icon, { backgroundColor: `${main.color}1A` }]}>
                    <main.Icon size={22} weight="fill" color={main.color} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.title} color={Palette.text.primary} numberOfLines={2}>
                      {m.title}
                    </Text>
                    <Text style={styles.meta} color={Palette.text.secondary} numberOfLines={1}>
                      {`${m.subjectName} · ${formatSchoolDate(m.postedAt, false)}`}
                    </Text>
                    {m.attachmentsCount ? (
                      <Text style={styles.meta} color={Palette.text.tertiary} numberOfLines={1}>
                        {`${m.attachmentsCount} ${m.attachmentsCount === 1 ? "file" : "files"} · ${kinds.map((k) => ATTACHMENT_KIND[k].label).join(", ")}`}
                      </Text>
                    ) : null}
                  </View>
                  <CaretRightIcon size={14} color={Palette.text.chevron} />
                </Pressable>
              );
            })
          ) : (
            <ScheduleEmpty Icon={FolderOpenIcon} title="No materials" hint="Nothing posted for this subject yet." />
          )}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 10,
  },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  pressed: { opacity: 0.7 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 15, fontWeight: "600" },
  meta: { fontSize: 12.5 },
});
