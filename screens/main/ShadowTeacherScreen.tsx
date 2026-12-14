import {
  CaretLeftIcon,
  CaretRightIcon,
  ChalkboardTeacherIcon,
  ClockIcon,
  FilePdfIcon,
} from "phosphor-react-native";
import React, { useCallback, useState } from "react";
import { I18nManager, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import type { ColorPalette } from "@/apps";
import { InfoHint } from "@/components/form/FormParts";
import { directionalAlign } from "@/components/report/ReportCard";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Opacity, Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStyles } from "@/hooks";
import { useShadow } from "@/hooks/queries/useShadow";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import { roleLabel, shadowStrings, stateLabel } from "@/i18n/shadow";
import { daysText, formatDay, formatMonth } from "@/i18n/therapy";
import type { RootStackScreenProps } from "@/navigation/types";
import { shadowApi } from "@/services/api/shadow";
import { ShadowAttendance, type ParentShadowDayDto, type ParentShadowDto } from "@/types/api";

type Props = RootStackScreenProps<"ShadowTeacher">;

/** Server text keeps its own direction in an LTR layout (Arabic names). */
const serverAlign = (text?: string | null) =>
  I18nManager.isRTL || !text ? null : directionalAlign(text);

/**
 * One child's shadow teacher or learning support assistant: who and when,
 * today's Reception sign-in, and the days of the month (newest first). The
 * school's daily notes about the child never reach the app.
 */
export default function ShadowTeacherScreen({ navigation, route }: Props) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = shadowStrings();
  const { studentSeasonId } = route.params;

  // null = the newest month (the server picks it).
  const [month, setMonth] = useState<string | null>(null);
  const { data, isLoading, error, refetch, isRefetching } = useShadow(studentSeasonId, month);
  useRefetchOnRefocus(refetch);

  const months = data?.months ?? [];
  const shown = data?.month ?? null;
  const index = shown ? months.indexOf(shown) : -1;
  const older = index >= 0 && index < months.length - 1 ? months[index + 1] : null;
  const newer = index > 0 ? months[index - 1] : null;

  const openPdf = useCallback(async () => {
    if (!shown) return;
    navigation.navigate("Pdf", {
      title: `${s.title} · ${formatMonth(shown)}`,
      uri: shadowApi.getPdfUrl(studentSeasonId, shown),
      headers: await shadowApi.getPdfHeaders(),
      kind: "pdf",
    });
  }, [navigation, s.title, shown, studentSeasonId]);

  const OlderIcon = I18nManager.isRTL ? CaretRightIcon : CaretLeftIcon;
  const NewerIcon = I18nManager.isRTL ? CaretLeftIcon : CaretRightIcon;

  return (
    <ScreenTemplate
      scrollHeader
      headerStyle={styles.header}
      title={
        <Text style={Type.headerTitleModule} color={Palette.text.onBrand} numberOfLines={1}>
          {s.title}
        </Text>
      }
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetch}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.body}>
        <QueryState isLoading={isLoading} error={data ? null : error} onRetry={refetch}>
          {data ? (
            !data.enabled ? (
              <ScheduleEmpty Icon={ChalkboardTeacherIcon} title={s.emptyTitle} hint={s.emptyBody} />
            ) : (
              <>
                {error ? <InfoHint text={s.refreshFailed} /> : null}

                {data.shadows.map((shadow, i) => (
                  <ShadowCard key={`${shadow.name}-${i}`} shadow={shadow} />
                ))}

                {months.length ? (
                  <>
                    <View style={[styles.card, styles.monthBar]}>
                      <Pressable
                        onPress={() => older && setMonth(older)}
                        disabled={!older}
                        accessibilityRole="button"
                        accessibilityLabel={s.older}
                        hitSlop={8}
                        style={({ pressed }) => [styles.arrow, !older && styles.disabled, pressed && styles.pressed]}
                      >
                        <OlderIcon size={18} weight="bold" color={colors.primary} />
                      </Pressable>
                      <View style={styles.monthText}>
                        <Text style={Type.cardHeading}>{formatMonth(shown)}</Text>
                        {data.scheduled > 0 ? (
                          <Text style={Type.caption} color={Palette.text.secondary}>
                            {s.presentOf(data.present, data.scheduled)}
                          </Text>
                        ) : null}
                      </View>
                      <Pressable
                        onPress={() => newer && setMonth(newer)}
                        disabled={!newer}
                        accessibilityRole="button"
                        accessibilityLabel={s.newer}
                        hitSlop={8}
                        style={({ pressed }) => [styles.arrow, !newer && styles.disabled, pressed && styles.pressed]}
                      >
                        <NewerIcon size={18} weight="bold" color={colors.primary} />
                      </Pressable>
                    </View>

                    <View style={[styles.card, styles.list]}>
                      <View style={styles.listHead}>
                        <Text style={[Type.cardHeading, styles.flex]}>{s.attendance}</Text>
                        <Pressable
                          onPress={openPdf}
                          accessibilityRole="button"
                          accessibilityLabel={s.pdf}
                          hitSlop={6}
                          style={({ pressed }) => [styles.pdf, pressed && styles.pressed]}
                        >
                          <FilePdfIcon weight="fill" size={16} color={Palette.status.pdf.fg} />
                          <Text style={Type.chipSmall} color={Palette.status.pdf.fg}>
                            {s.pdf}
                          </Text>
                        </Pressable>
                      </View>
                      {data.days.length ? (
                        data.days.map((day) => (
                          <DayRow key={`${day.date}-${day.shadowName}`} day={day} showName={data.shadows.length > 1} />
                        ))
                      ) : (
                        <Text style={[Type.meta, styles.empty]} color={Palette.text.tertiary}>
                          {s.noDays}
                        </Text>
                      )}
                    </View>
                  </>
                ) : null}

                <Text style={Type.caption} color={Palette.text.tertiary}>
                  {s.source}
                </Text>
              </>
            )
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

/** Chip colours per attendance state. */
export function stateTone(state: number): { fg: string; tint: string } {
  switch (state) {
    case ShadowAttendance.Present:
    case ShadowAttendance.Staff:
      return Palette.status.success;
    case ShadowAttendance.Late:
      return Palette.status.warning;
    case ShadowAttendance.Absent:
      return Palette.status.danger;
    default:
      return Palette.status.neutral;
  }
}

function Chip({ state }: { state: number }) {
  const styles = useStyles(createStyles);
  const tone = stateTone(state);
  return (
    <View style={[styles.chip, { backgroundColor: tone.tint }]}>
      <Text style={Type.chipSmall} color={tone.fg}>
        {stateLabel(state)}
      </Text>
    </View>
  );
}

/** "Arrived 08:05 · left 13:00". */
function times(s: ReturnType<typeof shadowStrings>, inAt?: string | null, outAt?: string | null): string {
  return [inAt ? s.arrived(inAt) : null, outAt ? s.left(outAt) : null].filter(Boolean).join(" · ");
}

function ShadowCard({ shadow }: { shadow: ParentShadowDto }) {
  const styles = useStyles(createStyles);
  const s = shadowStrings();
  const today = shadow.today;
  const todayTimes = times(s, today.inAt, today.outAt);

  return (
    <View style={[styles.card, styles.shadowCard]}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <ChalkboardTeacherIcon size={18} color={Palette.module.inclusion.solid} />
        </View>
        <View style={styles.rowText}>
          <Text style={[Type.cardHeading, serverAlign(shadow.name)]}>{shadow.name}</Text>
          <Text style={Type.caption} color={Palette.module.inclusion.solid}>
            {roleLabel(shadow.role)}
          </Text>
          <View style={styles.inline}>
            <ClockIcon size={14} color={Palette.text.secondary} />
            <Text style={[Type.meta, styles.flex]} color={Palette.text.secondary}>
              {daysText(shadow.days)} · {shadow.startTime}–{shadow.endTime}
            </Text>
          </View>
        </View>
      </View>
      <View style={[styles.today, styles.divided]}>
        <Text style={[Type.meta, styles.flex]}>
          {s.today}
          {today.scheduled ? (todayTimes ? ` · ${todayTimes}` : "") : ` · ${s.notToday}`}
        </Text>
        {today.scheduled ? <Chip state={today.state} /> : null}
      </View>
    </View>
  );
}

function DayRow({ day, showName }: { day: ParentShadowDayDto; showName: boolean }) {
  const styles = useStyles(createStyles);
  const s = shadowStrings();
  const dayTimes = times(s, day.inAt, day.outAt);
  const sub = [showName ? day.shadowName : null, dayTimes || null].filter(Boolean).join(" · ");

  return (
    <View
      accessible
      accessibilityLabel={[formatDay(day.date), stateLabel(day.state), sub].filter(Boolean).join(", ")}
      style={[styles.row, styles.divided, styles.dayRow]}
    >
      <View style={styles.rowText}>
        <Text style={Type.cardHeading} numberOfLines={1}>
          {formatDay(day.date)}
        </Text>
        {sub ? (
          <Text style={[Type.meta, serverAlign(sub)]} color={Palette.text.secondary} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
      <Chip state={day.state} />
    </View>
  );
}

const createStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    header: {
      borderBottomLeftRadius: Radius.header,
      borderBottomRightRadius: Radius.header,
    },
    body: {
      width: "100%",
      paddingHorizontal: Spacing.screenX,
      paddingTop: Spacing.contentTop.modules,
      paddingBottom: Spacing.bottomInset.modulesScroll,
      gap: 12,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.card,
    },
    shadowCard: {
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: Palette.module.inclusion.tint,
    },
    today: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 10,
    },
    inline: { flexDirection: "row", alignItems: "center", gap: 5 },
    monthBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      paddingVertical: 8,
    },
    monthText: { flex: 1, alignItems: "center", gap: 2 },
    arrow: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: Palette.surface.subtle,
    },
    disabled: { opacity: 0.35 },
    pressed: { opacity: Opacity.pressed },
    list: { paddingHorizontal: 14, paddingTop: 12 },
    listHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 6 },
    pdf: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: Palette.status.pdf.tint,
    },
    empty: { paddingVertical: 12 },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingVertical: 12,
    },
    dayRow: { alignItems: "center" },
    divided: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: Palette.border.default,
    },
    icon: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: Palette.module.inclusion.tint,
    },
    rowText: { flex: 1, gap: 3 },
    chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  });
