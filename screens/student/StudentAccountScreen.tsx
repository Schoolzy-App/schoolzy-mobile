import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  BellIcon,
  ExamIcon,
  FolderOpenIcon,
  NewspaperIcon,
  NotebookIcon,
  StarIcon,
  TargetIcon,
  ListNumbersIcon,
  LockKeyIcon,
  SignOutIcon,
  type Icon,
} from "phosphor-react-native";
import React, { useCallback } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { LinkRow } from "@/components/student/LinkRow";
import { Text } from "@/components/ui";
import { Palette, Radius, Shadow, Type } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentMe, useUnreadNotificationCount } from "@/hooks";
import { useStudentBehaviourEnabled } from "@/hooks/useStudentFeatures";
import type { StudentStackParamList } from "@/navigation/types";
import { DEMO_MODE } from "@/services/demo/demoMode";
import { confirmAction } from "@/utils/confirm";

import StudentPlaceholder from "./StudentPlaceholder";

/**
 * Who the student is (from `student/me`), links to the student screens,
 * password and sign-out.
 */
export default function StudentAccountScreen() {
  const { logout } = useAuth();
  const behaviour = useStudentBehaviourEnabled();
  const { data: unread } = useUnreadNotificationCount();
  const navigation =
    useNavigation<NativeStackNavigationProp<StudentStackParamList>>();

  const confirmLogout = useCallback(() => {
    confirmAction(
      "Log out",
      "Are you sure you want to log out?",
      "Log out",
      () => logout(),
      true,
    );
  }, [logout]);

  return (
    <StudentPlaceholder
      title="Account"
      top={
        <>
          <ProfileCard />
          <LinkRow
            title="Homework"
            description="Answer and turn in homework, and see your grades."
            Icon={NotebookIcon}
            onPress={() => navigation.navigate("StudentHomeworks")}
          />
          <LinkRow
            title="Exams"
            description="Take exams with a timer, and see your results."
            Icon={ExamIcon}
            onPress={() => navigation.navigate("StudentExams")}
          />
          <LinkRow
            title="Practice tests"
            description="Build a quick test from the question bank and check yourself."
            Icon={TargetIcon}
            onPress={() => navigation.navigate("StudentSelfTests")}
          />
          <LinkRow
            title="Materials"
            description="Notes, worksheets and videos from your teachers."
            Icon={FolderOpenIcon}
            onPress={() => navigation.navigate("StudentMaterials")}
          />
          <LinkRow
            title="Newsletters"
            description="Announcements and letters from the school."
            Icon={NewspaperIcon}
            onPress={() => navigation.navigate("Newsletter")}
          />
          <LinkRow
            title="Notifications"
            description="New homework, exams, meetings and timetable changes."
            Icon={BellIcon}
            badge={unread ? (unread > 9 ? "9+" : String(unread)) : null}
            onPress={() => navigation.navigate("Notification")}
          />
          {behaviour ? (
            <LinkRow
              title="Behaviour points"
              description="Your points, house and certificates."
              Icon={StarIcon}
              onPress={() => navigation.navigate("StudentBehaviour")}
            />
          ) : null}
        </>
      }
      sections={[]}
    >
      <Row
        label="Change password"
        Icon={LockKeyIcon}
        onPress={() => navigation.navigate("ChangePassword")}
      />
      {DEMO_MODE ? (
        <Row
          label="Question types (demo)"
          Icon={ListNumbersIcon}
          onPress={() => navigation.navigate("QuestionsPreview")}
        />
      ) : null}
      <Row label="Log out" Icon={SignOutIcon} onPress={confirmLogout} danger />
    </StudentPlaceholder>
  );
}

function ProfileCard() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const me = useStudentMe();

  // Until `student/me` answers, the name from the login response stands in.
  const name = me.data?.name ?? user?.name ?? "Student";
  const initial = name.trim().charAt(0).toUpperCase() || "S";
  const classLine = [me.data?.className, me.data?.academicYear]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={[styles.profile, Shadow.card]}>
      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
        <Text style={styles.avatarText} color={Palette.text.onBrand}>
          {initial}
        </Text>
      </View>
      <View style={styles.profileText}>
        <Text style={Type.cardHeading} color={Palette.text.primary} numberOfLines={2}>
          {name}
        </Text>
        {me.isLoading ? (
          <ActivityIndicator size="small" color={Palette.text.tertiary} style={styles.loading} />
        ) : me.error ? (
          <Pressable onPress={() => me.refetch()} accessibilityRole="button">
            <Text style={Type.caption} color={Palette.text.secondary}>
              Couldn&apos;t load your class. Tap to try again.
            </Text>
          </Pressable>
        ) : (
          <>
            {classLine ? (
              <Text style={Type.meta} color={Palette.text.secondary}>
                {classLine}
              </Text>
            ) : null}
            {me.data?.code ? (
              <Text style={Type.caption} color={Palette.text.tertiary}>
                Student code: {me.data.code}
              </Text>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

function Row({
  label,
  Icon,
  onPress,
  danger,
}: {
  label: string;
  Icon: Icon;
  onPress: () => void;
  danger?: boolean;
}) {
  const color = danger ? Palette.status.danger.fg : Palette.text.primary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, Shadow.card, pressed && styles.pressed]}
    >
      <View style={styles.rowInner}>
        <Icon size={20} color={color} />
        <Text style={styles.rowLabel} color={color}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 22, fontWeight: "700" },
  profileText: { flex: 1, gap: 3 },
  loading: { alignSelf: "flex-start", marginTop: 4 },
  row: {
    padding: 16,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  rowInner: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowLabel: { fontSize: 15, fontWeight: "500" },
  pressed: { opacity: 0.7 },
});
