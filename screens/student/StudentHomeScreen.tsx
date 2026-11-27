import {
  BooksIcon,
  ChartBarIcon,
  ExamIcon,
  FolderOpenIcon,
  LightningIcon,
  NotebookIcon,
  CaretRightIcon,
  HeartIcon,
} from "phosphor-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { FeatureFlags } from "@/constants";
import { Palette, Radius, Shadow } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import type { StudentStackParamList } from "@/navigation/types";

import StudentPlaceholder from "./StudentPlaceholder";

/** Classroom home: subject cards like the web Dashboard. Phase 1 of the plan. */
export default function StudentHomeScreen() {
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0];
  const { colors } = useTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<StudentStackParamList>>();

  return (
    <StudentPlaceholder
      title={firstName ? `Hi, ${firstName}` : "My Classes"}
      subtitle="Your classroom is coming to the app. Here's what you'll find here."
      sections={[
        {
          title: "My subjects",
          description:
            "A card per subject with your teacher and what's due soon.",
          Icon: BooksIcon,
        },
        {
          title: "Homework",
          description:
            "Read instructions, open attachments and submit your answers.",
          Icon: NotebookIcon,
        },
        {
          title: "Exams",
          description:
            "Take exams on time with a countdown, then see your result.",
          Icon: ExamIcon,
        },
        {
          title: "Practice tests",
          description: "Build your own practice test from the question bank.",
          Icon: LightningIcon,
        },
        {
          title: "Materials",
          description: "Files and notes your teachers publish.",
          Icon: FolderOpenIcon,
        },
        {
          title: "Grades",
          description: "Your scores and teacher feedback per subject.",
          Icon: ChartBarIcon,
        },
      ]}
      top={
        FeatureFlags.safeSpace ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate("SafeSpace")}
            style={({ pressed }) => [
              styles.safeSpace,
              Shadow.card,
              { borderColor: colors.primary },
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[styles.safeIcon, { backgroundColor: colors.primary }]}
            >
              <HeartIcon size={20} weight="fill" color={Palette.text.onBrand} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.safeTitle} color={Palette.text.primary}>
                Safe Space
              </Text>
              <Text style={styles.safeBody} color={Palette.text.secondary}>
                Something bothering you? Tell the school privately. You can hide
                your name.
              </Text>
            </View>
            <CaretRightIcon size={16} color={Palette.text.chevron} />
          </Pressable>
        ) : null
      }
    />
  );
}

const styles = StyleSheet.create({
  safeSpace: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 15,
    borderRadius: Radius.moduleTile,
    borderWidth: 1.5,
    backgroundColor: Palette.surface.card,
  },
  pressed: { opacity: 0.7 },
  safeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: { flex: 1, gap: 2 },
  safeTitle: { fontSize: 15, fontWeight: "600" },
  safeBody: { fontSize: 13, lineHeight: 18 },
});
