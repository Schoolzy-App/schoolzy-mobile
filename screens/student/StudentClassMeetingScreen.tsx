import type { RouteProp } from "@react-navigation/native";
import { useRoute } from "@react-navigation/native";
import {
  CalendarBlankIcon,
  ClockIcon,
  type Icon,
  MapPinIcon,
  UserIcon,
  UsersIcon,
  VideoCameraIcon,
  WarningCircleIcon,
} from "phosphor-react-native";
import React from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { parseSchoolDate } from "@/components/student/ClassroomParts";
import { MEETING_TYPE, placeLine, timeRange } from "@/components/student/MeetingParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStudentClassMeeting } from "@/hooks";
import type { StudentStackParamList } from "@/navigation/types";

/**
 * One class meeting (`student/class-meetings/{id}`): when and where, the
 * online link, agenda, description and notes. A meeting opened from a
 * notification can be cancelled; that shows as a banner and no join button.
 */
export default function StudentClassMeetingScreen() {
  const { colors } = useTheme();
  const { params } = useRoute<RouteProp<StudentStackParamList, "StudentClassMeeting">>();
  const query = useStudentClassMeeting(params.id);
  const m = query.data;
  const d = m ? parseSchoolDate(m.start) : null;
  const type = m ? (MEETING_TYPE[m.meetingType] ?? MEETING_TYPE.inPerson) : null;
  const cancelled = m?.status === "cancelled";
  const place = m ? placeLine(m.location, m.room) : null;

  return (
    <ScreenTemplate title="Class meeting" scrollHeader>
      <View style={styles.content}>
        <QueryState isLoading={query.isLoading} error={query.error} onRetry={query.refetch}>
          {m && type ? (
            <>
              {cancelled ? (
                <View style={[styles.banner, { backgroundColor: Palette.status.danger.tint }]}>
                  <WarningCircleIcon size={20} weight="fill" color={Palette.status.danger.fg} />
                  <Text style={styles.bannerText} color={Palette.status.danger.fg}>
                    This meeting was cancelled.
                  </Text>
                </View>
              ) : null}

              <View style={[styles.card, Shadow.card]}>
                <View style={[styles.stripe, { backgroundColor: m.colorHex }]} />
                <Text style={styles.title} color={Palette.text.primary}>
                  {m.title}
                </Text>
                <Line Icon={CalendarBlankIcon}>
                  {d?.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) ?? ""}
                </Line>
                <Line Icon={ClockIcon}>{timeRange(m.start, m.end)}</Line>
                <Line Icon={type.Icon}>{type.label}</Line>
                {place ? <Line Icon={MapPinIcon}>{place}</Line> : null}
                {m.organizedBy ? <Line Icon={UserIcon}>{`Organised by ${m.organizedBy}`}</Line> : null}
                {m.className ? <Line Icon={UsersIcon}>{`Class ${m.className}`}</Line> : null}
                {m.status === "completed" ? (
                  <Text style={styles.done} color={Palette.status.neutral.fg}>
                    This meeting has finished.
                  </Text>
                ) : null}
              </View>

              {m.onlineLink && !cancelled && m.status !== "completed" ? (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => void Linking.openURL(m.onlineLink as string)}
                  style={({ pressed }) => [styles.join, { backgroundColor: colors.primary }, pressed && styles.pressed]}
                >
                  <VideoCameraIcon size={18} weight="fill" color={Palette.text.onBrand} />
                  <Text style={styles.joinText} color={Palette.text.onBrand}>
                    Join online
                  </Text>
                </Pressable>
              ) : null}

              <Block title="Agenda" text={m.agenda} />
              <Block title="About" text={m.description} />
              <Block title="Notes" text={m.notes} />
            </>
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function Line({ Icon, children }: { Icon: Icon; children: string }) {
  return (
    <View style={styles.line}>
      <Icon size={16} color={Palette.text.tertiary} />
      <Text style={styles.lineText} color={Palette.text.secondary}>
        {children}
      </Text>
    </View>
  );
}

function Block({ title, text }: { title: string; text: string | null }) {
  if (!text?.trim()) return null;
  return (
    <View style={[styles.card, Shadow.card]}>
      <Text style={styles.blockTitle} color={Palette.text.primary}>
        {title}
      </Text>
      <Text style={styles.body} color={Palette.text.body} selectable>
        {text.trim()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    paddingBottom: 24,
    gap: 12,
  },
  pressed: { opacity: 0.7 },
  banner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 13, borderRadius: 14 },
  bannerText: { fontSize: 14, fontWeight: "600", flex: 1 },
  card: {
    backgroundColor: Palette.surface.card,
    borderRadius: Radius.moduleTile,
    padding: 16,
    gap: 8,
    overflow: "hidden",
  },
  stripe: { position: "absolute", left: 0, top: 0, bottom: 0, width: 5 },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 26, marginBottom: 4 },
  line: { flexDirection: "row", alignItems: "center", gap: 9 },
  lineText: { fontSize: 14, flex: 1 },
  done: { fontSize: 13, marginTop: 4 },
  join: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 25,
    paddingVertical: 14,
  },
  joinText: { fontSize: 16, fontWeight: "600" },
  blockTitle: { fontSize: 15, fontWeight: "700" },
  body: { fontSize: 15, lineHeight: 22 },
});
