import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CaretRightIcon, VideoCameraIcon } from "phosphor-react-native";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import FilterChips from "@/components/FilterChips";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { parseSchoolDate } from "@/components/student/ClassroomParts";
import { MEETING_TYPE, placeLine, timeRange } from "@/components/student/MeetingParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useStudentClassMeetings } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";
import type { ClassMeetingListItemDto } from "@/types/api";

type Tab = "upcoming" | "past";

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * The class's published meetings (`student/class-meetings`): upcoming from
 * today, oldest first; past ones newest first. The server leaves cancelled
 * meetings out of the list.
 */
export default function StudentClassMeetingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<StudentStackParamList>>();
  const [tab, setTab] = useState<Tab>("upcoming");
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const query = useStudentClassMeetings(
    tab === "upcoming" ? ymd(today) : undefined,
    tab === "past" ? ymd(yesterday) : undefined,
  );
  const items = tab === "past" ? [...(query.data ?? [])].reverse() : (query.data ?? []);

  return (
    <ScreenTemplate title="Class meetings" scrollHeader>
      <View style={styles.content}>
        <FilterChips<Tab>
          size="sm"
          value={tab}
          onChange={setTab}
          options={[
            { value: "upcoming", label: "Upcoming" },
            { value: "past", label: "Past" },
          ]}
        />
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {items.length ? (
            items.map((m) => (
              <MeetingRow
                key={m.id}
                meeting={m}
                onPress={() => navigation.navigate("StudentClassMeeting", { id: m.id, title: m.title })}
              />
            ))
          ) : (
            <ScheduleEmpty
              Icon={VideoCameraIcon}
              title={tab === "upcoming" ? "No meetings coming up" : "No past meetings"}
              hint="Meetings your class is invited to show here."
            />
          )}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function MeetingRow({ meeting, onPress }: { meeting: ClassMeetingListItemDto; onPress: () => void }) {
  const d = parseSchoolDate(meeting.start);
  const type = MEETING_TYPE[meeting.meetingType] ?? MEETING_TYPE.inPerson;
  const place = meeting.meetingType === "online" ? "Online" : placeLine(meeting.location, meeting.room);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${meeting.title}, ${d?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) ?? ""}, ${timeRange(meeting.start, meeting.end)}, ${type.label}`}
      style={({ pressed }) => [styles.row, Shadow.card, pressed && styles.pressed]}
    >
      <View style={[styles.date, { backgroundColor: `${meeting.colorHex}1F` }]}>
        <Text style={styles.dateMonth} color={meeting.colorHex}>
          {d?.toLocaleDateString("en-GB", { month: "short" }).toUpperCase() ?? ""}
        </Text>
        <Text style={styles.dateDay} color={Palette.text.primary}>
          {d?.getDate() ?? ""}
        </Text>
      </View>
      <View style={styles.flex}>
        <Text style={styles.title} color={Palette.text.primary} numberOfLines={2}>
          {meeting.title}
        </Text>
        <Text style={styles.meta} color={Palette.text.secondary} numberOfLines={1}>
          {[d?.toLocaleDateString("en-GB", { weekday: "short" }), timeRange(meeting.start, meeting.end)].filter(Boolean).join(" · ")}
        </Text>
        <View style={styles.typeRow}>
          <type.Icon size={13} color={Palette.text.tertiary} />
          <Text style={styles.meta} color={Palette.text.tertiary} numberOfLines={1}>
            {place ?? type.label}
          </Text>
        </View>
      </View>
      {meeting.status === "completed" ? (
        <View style={styles.pill}>
          <Text style={styles.pillText} color={Palette.status.neutral.fg}>
            Done
          </Text>
        </View>
      ) : null}
      <CaretRightIcon size={14} color={Palette.text.chevron} />
    </Pressable>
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
  date: { width: 48, alignItems: "center", borderRadius: 12, paddingVertical: 6 },
  dateMonth: { fontSize: 10, fontWeight: "700" },
  dateDay: { fontSize: 19, fontWeight: "800", lineHeight: 22 },
  title: { fontSize: 15, fontWeight: "600" },
  meta: { fontSize: 12.5 },
  typeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  pill: {
    backgroundColor: Palette.status.neutral.tint,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pillText: { fontSize: 11, fontWeight: "700" },
});
