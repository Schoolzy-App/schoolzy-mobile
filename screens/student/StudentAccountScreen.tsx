import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  BellIcon,
  IdentificationCardIcon,
  LockKeyIcon,
  SignOutIcon,
  type Icon,
} from "phosphor-react-native";
import React, { useCallback } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette, Radius, Shadow } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import type { StudentStackParamList } from "@/navigation/types";

import StudentPlaceholder from "./StudentPlaceholder";

/** Profile, notifications, password and sign-out. Phase 5 of the plan. */
export default function StudentAccountScreen() {
  const { logout, user } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<StudentStackParamList>>();

  const confirmLogout = useCallback(() => {
    Alert.alert("Log out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => logout() },
    ]);
  }, [logout]);

  return (
    <StudentPlaceholder
      title="Account"
      subtitle={user?.name ?? undefined}
      sections={[
        {
          title: "My profile",
          description: "Your details, class, grade and parents.",
          Icon: IdentificationCardIcon,
        },
        {
          title: "Notifications",
          description: "New homework, exams and grades.",
          Icon: BellIcon,
        },
      ]}
    >
      <Row
        label="Change password"
        Icon={LockKeyIcon}
        onPress={() => navigation.navigate("ChangePassword")}
      />
      <Row label="Log out" Icon={SignOutIcon} onPress={confirmLogout} danger />
    </StudentPlaceholder>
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
  row: {
    padding: 16,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  rowInner: { flexDirection: "row", alignItems: "center", gap: 12 },
  rowLabel: { fontSize: 15, fontWeight: "500" },
  pressed: { opacity: 0.7 },
});
