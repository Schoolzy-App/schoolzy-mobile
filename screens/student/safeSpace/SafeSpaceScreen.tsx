import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CaretRightIcon, EyeSlashIcon, PlusIcon } from "phosphor-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { LockNote } from "@/components/form/FormParts";
import FormButton from "@/components/FormButton";
import {
  categoryIcon,
  formatCaseDate,
  StatusPill,
  UrgentPill,
} from "@/components/safeSpace/SafeSpaceParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing, Type } from "@/constants/tokens";
import { useSafeSpaceCases } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import type { StudentStackParamList } from "@/navigation/types";

type Props = NativeStackScreenProps<StudentStackParamList, "SafeSpace">;

/**
 * Safe Space home: the student's own wellbeing cases and the way to start a
 * new one. See "Safe Space module" in docs/student-app-plan.md.
 */
export default function SafeSpaceScreen({ navigation }: Props) {
  const cases = useSafeSpaceCases();
  useRefetchOnRefocus(cases.refetch);

  return (
    <ScreenTemplate
      variant="form"
      title="Safe Space"
      onBack={() => navigation.goBack()}
      bottomContent={
        <View style={styles.footer}>
          <FormButton
            label="Tell us something"
            Icon={PlusIcon}
            onPress={() => navigation.navigate("NewSafeSpaceCase")}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <Text style={styles.intro} color={Palette.text.body}>
          If something is bothering you, like bullying, harassment, or feeling
          unsafe or down, you can tell the school here. You choose whether
          they know it&apos;s you.
        </Text>
        <LockNote text="Only the school's named wellbeing team reads these. If you hide your name, nobody at school can see who sent it." />

        <Text style={[Type.sectionTitle, styles.sectionTitle]}>My cases</Text>

        <QueryState
          isLoading={cases.isLoading}
          error={cases.error}
          onRetry={cases.refetch}
          isEmpty={!cases.data?.length}
          emptyMessage="You haven't sent anything yet."
        >
          <View style={styles.list}>
            {(cases.data ?? []).map((item) => {
              const Icon = categoryIcon(item.categoryName, item.categoryId);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate("SafeSpaceCase", { caseId: item.id })
                  }
                  style={({ pressed }) => [
                    styles.row,
                    Shadow.card,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.iconTile}>
                    <Icon size={20} color={Palette.action.primary} />
                  </View>
                  <View style={styles.rowText}>
                    <View style={styles.rowTop}>
                      <Text style={[Type.cardHeading, styles.flex]} numberOfLines={1}>
                        {item.categoryName}
                      </Text>
                      {item.unreadCount > 0 ? (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText} color={Palette.text.onBrand}>
                            {item.unreadCount}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={Type.meta} color={Palette.text.secondary} numberOfLines={2}>
                      {item.preview}
                    </Text>
                    <View style={styles.pills}>
                      <StatusPill status={item.status} />
                      {item.isUrgent ? <UrgentPill /> : null}
                      {!item.shareIdentity ? (
                        <EyeSlashIcon size={15} color={Palette.text.tertiary} />
                      ) : null}
                      <Text style={Type.caption} color={Palette.text.tertiary}>
                        {formatCaseDate(item.lastActivityAt ?? item.createdAt)}
                      </Text>
                    </View>
                  </View>
                  <CaretRightIcon size={16} color={Palette.text.chevron} />
                </Pressable>
              );
            })}
          </View>
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 12,
  },
  intro: { fontSize: 15, lineHeight: 22 },
  sectionTitle: { marginTop: 8 },
  list: { gap: 10 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  pressed: { opacity: 0.7 },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Palette.action.tint8,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: { flex: 1, gap: 4 },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  pills: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  badge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: Palette.status.danger.solid,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 11, fontWeight: "700" },
  footer: { paddingHorizontal: Spacing.screenX, paddingVertical: 12 },
});
