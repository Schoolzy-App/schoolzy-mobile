import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  CaretRightIcon,
  ChartBarIcon,
  HeartIcon,
  type Icon,
} from "phosphor-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  dueLine,
  InitialsAvatar,
  KIND_ICON,
  SectionLabel,
} from "@/components/student/ClassroomParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing, Type } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentHome } from "@/hooks";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import { useSafeSpaceEnabled } from "@/hooks/useStudentFeatures";
import type { StudentStackParamList } from "@/navigation/types";
import type { SubjectCardDto } from "@/types/api";

type Nav = NativeStackNavigationProp<StudentStackParamList>;

/** Classroom home, like the web student Dashboard: counters and a card per subject. */
export default function StudentHomeScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<Nav>();
  const home = useStudentHome();
  const safeSpace = useSafeSpaceEnabled();
  useRefetchOnRefocus(home.refetch);

  const name = home.data?.studentName || user?.name || "";
  const firstName = name.trim().split(/\s+/)[0];
  const classLine = [home.data?.className, home.data?.yearName].filter(Boolean).join(" · ");

  const openTodo = (tab: "assigned" | "missing") =>
    navigation.navigate("StudentMain", { screen: "StudentTodo", params: { tab } });

  return (
    <ScreenTemplate title={firstName ? `Hi, ${firstName}` : "My classes"} scrollHeader hideBack>
      <View style={styles.content}>
        {classLine ? (
          <Text style={Type.meta} color={Palette.text.secondary}>
            {classLine}
          </Text>
        ) : null}

        {home.data ? (
          <View style={styles.counters}>
            <Counter
              label="Due this week"
              value={home.data.dueThisWeek}
              onPress={() => openTodo("assigned")}
            />
            <Counter
              label="Missing"
              value={home.data.missing}
              danger={home.data.missing > 0}
              onPress={() => openTodo("missing")}
            />
            <Counter label="Periods today" value={home.data.periodsToday} />
          </View>
        ) : null}

        {safeSpace ? (
          <LinkCard
            title="Safe Space"
            body="Something bothering you? Tell the school privately. You can hide your name."
            Icon={HeartIcon}
            outlined
            onPress={() => navigation.navigate("SafeSpace")}
          />
        ) : null}

        <LinkCard
          title="My grades"
          body="Scores and averages for every subject."
          Icon={ChartBarIcon}
          onPress={() => navigation.navigate("StudentGrades")}
        />

        <SectionLabel>My subjects</SectionLabel>

        <QueryState
          isLoading={home.isLoading}
          error={home.error}
          onRetry={home.refetch}
          isEmpty={!home.data?.subjects.length}
          emptyMessage="No subjects yet. They appear here once your class has them."
        >
          <View style={styles.subjects}>
            {home.data?.subjects.map((subject) => (
              <SubjectCard
                key={subject.subjectId}
                subject={subject}
                onPress={() =>
                  navigation.navigate("StudentSubject", {
                    subjectId: subject.subjectId,
                    name: subject.name,
                    colorHex: subject.colorHex,
                  })
                }
              />
            ))}
          </View>
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function Counter({
  label,
  value,
  danger,
  onPress,
}: {
  label: string;
  value: number;
  danger?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed }) => [styles.counter, Shadow.card, pressed && styles.pressed]}
    >
      <Text style={styles.counterValue} color={danger ? Palette.status.danger.fg : Palette.text.primary}>
        {value}
      </Text>
      <Text style={Type.caption} color={Palette.text.secondary} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function LinkCard({
  title,
  body,
  Icon,
  outlined,
  onPress,
}: {
  title: string;
  body: string;
  Icon: Icon;
  outlined?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.link,
        Shadow.card,
        outlined && { borderWidth: 1.5, borderColor: colors.primary },
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.linkIcon, { backgroundColor: colors.primary }]}>
        <Icon size={20} weight="fill" color={Palette.text.onBrand} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.linkTitle} color={Palette.text.primary}>
          {title}
        </Text>
        <Text style={styles.linkBody} color={Palette.text.secondary}>
          {body}
        </Text>
      </View>
      <CaretRightIcon size={16} color={Palette.text.chevron} />
    </Pressable>
  );
}

function SubjectCard({ subject, onPress }: { subject: SubjectCardDto; onPress: () => void }) {
  const progress = subject.totalCount ? subject.doneCount / subject.totalCount : 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${subject.name}${subject.teacherName ? `, ${subject.teacherName}` : ""}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, Shadow.card, pressed && styles.pressed]}
    >
      <View style={[styles.cardHead, { backgroundColor: subject.colorHex }]}>
        <View style={styles.flex}>
          <Text style={styles.cardTitle} color={Palette.text.onBrand} numberOfLines={1}>
            {subject.name}
          </Text>
          {subject.teacherName ? (
            <Text style={Type.caption} color={Palette.text.onBrand} numberOfLines={1}>
              {subject.teacherName}
            </Text>
          ) : null}
        </View>
        {subject.teacherInitials ? (
          <InitialsAvatar initials={subject.teacherInitials} color="#FFFFFF33" size={34} />
        ) : null}
      </View>

      <View style={styles.cardBody}>
        {subject.dueSoon.length ? (
          subject.dueSoon.map((item) => {
            const KindIcon = KIND_ICON[item.kind];
            const missing = item.status === "missing";
            return (
              <View key={`${item.kind}-${item.id}`} style={styles.due}>
                <KindIcon size={16} color={missing ? Palette.status.danger.fg : subject.colorHex} />
                <View style={styles.flex}>
                  <Text style={Type.meta} color={Palette.text.primary} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text
                    style={Type.caption}
                    color={missing ? Palette.status.danger.fg : Palette.text.tertiary}
                  >
                    {missing ? "Missing" : dueLine(item)}
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <Text style={Type.caption} color={Palette.text.tertiary}>
            Nothing due. You&apos;re all caught up.
          </Text>
        )}

        {subject.totalCount ? (
          <View style={styles.progressRow}>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  { width: `${Math.round(progress * 100)}%`, backgroundColor: subject.colorHex },
                ]}
              />
            </View>
            <Text style={Type.caption} color={Palette.text.secondary}>
              {subject.doneCount}/{subject.totalCount} done
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 12,
  },
  counters: { flexDirection: "row", gap: 10 },
  counter: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
    gap: 2,
  },
  counterValue: { fontSize: 22, fontWeight: "700" },
  link: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 15,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  linkIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  linkTitle: { fontSize: 15, fontWeight: "600" },
  linkBody: { fontSize: 13, lineHeight: 18 },
  flex: { flex: 1, gap: 2 },
  pressed: { opacity: 0.7 },
  subjects: { gap: 12 },
  card: {
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
    overflow: "hidden",
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardTitle: { fontSize: 17, fontWeight: "700" },
  cardBody: { padding: 14, gap: 10 },
  due: { flexDirection: "row", alignItems: "center", gap: 10 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.status.neutral.tint,
    overflow: "hidden",
  },
  fill: { height: 6, borderRadius: 3 },
});
