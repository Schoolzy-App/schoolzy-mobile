import {
  CaretLeftIcon,
  CaretRightIcon,
  ChatsCircleIcon,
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
import { useTherapy } from "@/hooks/queries/useTherapy";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import { daysText, formatDay, formatMonth, statusLabel, therapyStrings } from "@/i18n/therapy";
import type { RootStackScreenProps } from "@/navigation/types";
import { therapyApi } from "@/services/api/therapy";
import { TherapySessionStatus, type TherapyPlanDto, type TherapySessionRowDto } from "@/types/api";

type Props = RootStackScreenProps<"Therapy">;

/** Server text keeps its own direction in an LTR layout (Arabic names). */
const serverAlign = (text?: string | null) =>
  I18nManager.isRTL || !text ? null : directionalAlign(text);

/**
 * One child's therapy sessions: the next session, the weekly times, and the
 * past sessions a month at a time (newest first). A dot marks a summary the
 * parent hasn't opened.
 */
export default function TherapyScreen({ navigation, route }: Props) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = therapyStrings();
  const { studentSeasonId } = route.params;

  // null = the newest month with sessions (the server picks it).
  const [month, setMonth] = useState<string | null>(null);
  const { data, isLoading, error, refetch, isRefetching } = useTherapy(studentSeasonId, month);
  useRefetchOnRefocus(refetch);

  const months = data?.months ?? [];
  const shown = data?.month ?? null;
  const index = shown ? months.indexOf(shown) : -1;
  const older = index >= 0 && index < months.length - 1 ? months[index + 1] : null;
  const newer = index > 0 ? months[index - 1] : null;

  const open = useCallback(
    (row: TherapySessionRowDto) =>
      navigation.navigate("TherapySession", { studentSeasonId, sessionId: row.id }),
    [navigation, studentSeasonId],
  );

  const openPdf = useCallback(async () => {
    if (!shown) return;
    navigation.navigate("Pdf", {
      title: `${s.title} · ${formatMonth(shown)}`,
      uri: therapyApi.getPdfUrl(studentSeasonId, shown),
      headers: await therapyApi.getPdfHeaders(),
      kind: "pdf",
    });
  }, [navigation, s.title, shown, studentSeasonId]);

  // In RTL the "older" arrow points the other way.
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
              <ScheduleEmpty Icon={ChatsCircleIcon} title={s.emptyTitle} hint={s.emptyBody} />
            ) : (
              <>
                {error ? <InfoHint text={s.refreshFailed} /> : null}

                <View style={[styles.card, styles.next]}>
                  <Text style={Type.caption} color={Palette.module.inclusion.solid}>
                    {s.next}
                  </Text>
                  {data.next ? (
                    <>
                      <Text style={Type.cardHeading}>
                        {formatDay(data.next.date)} · {data.next.startTime}
                      </Text>
                      <Text style={[Type.meta, serverAlign(data.next.typeName)]} color={Palette.text.secondary}>
                        {data.next.typeName}
                      </Text>
                    </>
                  ) : (
                    <Text style={Type.meta} color={Palette.text.tertiary}>
                      {s.noNext}
                    </Text>
                  )}
                </View>

                {data.plans.length ? (
                  <View style={[styles.card, styles.list]}>
                    <Text style={[Type.cardHeading, styles.listTitle]}>{s.schedule}</Text>
                    {data.plans.map((plan, i) => (
                      <PlanRow key={`${plan.typeName}-${plan.startTime}-${i}`} plan={plan} />
                    ))}
                  </View>
                ) : null}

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
                        {data.unreadCount > 0 ? (
                          <Text style={Type.caption} color={Palette.status.danger.fg}>
                            {s.unreadCount(data.unreadCount)}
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
                        <Text style={[Type.cardHeading, styles.flex]}>{s.past}</Text>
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
                      {data.sessions.length ? (
                        data.sessions.map((row) => <SessionRow key={row.id} row={row} onPress={open} />)
                      ) : (
                        <Text style={[Type.meta, styles.empty]} color={Palette.text.tertiary}>
                          {s.noPastMonth}
                        </Text>
                      )}
                    </View>
                  </>
                ) : null}

                <Text style={Type.caption} color={Palette.text.tertiary}>
                  {s.noReply}
                </Text>
              </>
            )
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function PlanRow({ plan }: { plan: TherapyPlanDto }) {
  const styles = useStyles(createStyles);
  const s = therapyStrings();
  return (
    <View style={[styles.row, styles.divided]}>
      <View style={styles.icon}>
        <ClockIcon size={18} color={Palette.module.inclusion.solid} />
      </View>
      <View style={styles.rowText}>
        <Text style={[Type.cardHeading, serverAlign(plan.typeName)]}>{plan.typeName}</Text>
        <Text style={Type.meta} color={Palette.text.secondary}>
          {daysText(plan.days)} · {plan.startTime} · {s.minutes(plan.durationMinutes)}
        </Text>
        <Text style={[Type.caption, serverAlign(plan.therapistName)]} color={Palette.text.tertiary}>
          {[plan.therapistName, plan.place].filter(Boolean).join(" · ")}
        </Text>
      </View>
    </View>
  );
}

/** Chip colours per status. */
export function statusTone(status: number): { fg: string; tint: string } {
  switch (status) {
    case TherapySessionStatus.Attended:
      return Palette.status.success;
    case TherapySessionStatus.StudentAbsent:
      return Palette.status.warning;
    case TherapySessionStatus.TherapistAbsent:
      return Palette.status.info;
    default:
      return Palette.status.neutral;
  }
}

function SessionRow({
  row,
  onPress,
}: {
  row: TherapySessionRowDto;
  onPress: (row: TherapySessionRowDto) => void;
}) {
  const styles = useStyles(createStyles);
  const s = therapyStrings();
  const tone = statusTone(row.status);
  const label = statusLabel(row.status);

  return (
    <Pressable
      onPress={() => onPress(row)}
      accessibilityRole="button"
      accessibilityLabel={[formatDay(row.date), row.typeName, label, row.isUnread ? s.unread : ""]
        .filter(Boolean)
        .join(", ")}
      style={({ pressed }) => [styles.row, styles.divided, pressed && styles.pressed]}
    >
      <View style={styles.rowText}>
        <View style={styles.rowTop}>
          <Text style={[Type.cardHeading, styles.flex]} numberOfLines={1}>
            {formatDay(row.date)} · {row.startTime}
          </Text>
          {row.isUnread ? <View style={styles.dot} accessibilityLabel={s.unread} /> : null}
        </View>
        <View style={styles.rowTop}>
          <Text style={[Type.meta, styles.flex, serverAlign(row.typeName)]} color={Palette.text.secondary} numberOfLines={1}>
            {row.typeName}
            {row.hasSummary ? " · 📝" : ""}
          </Text>
          <View style={[styles.chip, { backgroundColor: tone.tint }]}>
            <Text style={Type.chipSmall} color={tone.fg}>
              {label}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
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
    next: {
      padding: 14,
      gap: 3,
      borderWidth: 1,
      borderColor: Palette.module.inclusion.tint,
    },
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
    listTitle: { paddingBottom: 6 },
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
    rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
    chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    dot: {
      width: 9,
      height: 9,
      borderRadius: 4.5,
      backgroundColor: Palette.nav.badge,
    },
  });
