import {
  CheckCircleIcon,
  CompassIcon,
  FilePdfIcon,
  HouseIcon,
  LightningIcon,
  PlantIcon,
  StarIcon,
  TargetIcon,
  type Icon,
} from "phosphor-react-native";
import React, { useCallback } from "react";
import { Alert, I18nManager, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import type { ColorPalette } from "@/apps";
import FormButton from "@/components/FormButton";
import { InfoHint } from "@/components/form/FormParts";
import { directionalAlign } from "@/components/report/ReportCard";
import { ScheduleEmpty } from "@/components/schedule/ScheduleParts";
import { QueryState, ScreenTemplate, Text } from "@/components/ui";
import { Opacity, Palette, Radius, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStyles } from "@/hooks";
import { useBehaviourPlan, useBehaviourPlanRead } from "@/hooks/queries/useBehaviourPlan";
import { useRefetchOnRefocus } from "@/hooks/useRefetchOnRefocus";
import { behaviourPlanStrings } from "@/i18n/behaviourPlan";
import { formatDay } from "@/i18n/therapy";
import type { RootStackScreenProps } from "@/navigation/types";
import { behaviourPlanApi } from "@/services/api/behaviourPlan";

type Props = RootStackScreenProps<"BehaviourPlan">;

/** Server text keeps its own direction in an LTR layout (Arabic text). */
const serverAlign = (text?: string | null) =>
  I18nManager.isRTL || !text ? null : directionalAlign(text);

/**
 * One child's behaviour support plan, the parent part: what we work on, what
 * upsets them, what helps, rewards and help at home, this week's points, the
 * PDF and "I've read it". Crisis steps and the team's notes never reach the app.
 */
export default function BehaviourPlanScreen({ navigation, route }: Props) {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const s = behaviourPlanStrings();
  const { studentSeasonId, studentName } = route.params;

  const { data, isLoading, error, refetch, isRefetching } = useBehaviourPlan(studentSeasonId);
  const read = useBehaviourPlanRead(studentSeasonId);
  useRefetchOnRefocus(refetch);

  const openPdf = useCallback(async () => {
    navigation.navigate("Pdf", {
      title: studentName ? `${s.title} · ${studentName}` : s.title,
      uri: behaviourPlanApi.getPdfUrl(studentSeasonId),
      headers: await behaviourPlanApi.getPdfHeaders(),
      kind: "pdf",
    });
  }, [navigation, s.title, studentName, studentSeasonId]);

  const markRead = useCallback(() => {
    read.mutate(undefined, { onError: () => Alert.alert(s.title, s.readFailed) });
  }, [read, s.readFailed, s.title]);

  const canRead = !!data?.enabled && data.needsRead;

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
              <ScheduleEmpty Icon={CompassIcon} title={s.emptyTitle} hint={s.emptyBody} />
            ) : (
              <>
                {error ? <InfoHint text={s.refreshFailed} /> : null}

                <View style={[styles.card, styles.headCard]}>
                  <View style={styles.headRow}>
                    <View style={styles.flex}>
                      <Text style={Type.meta} color={Palette.text.secondary}>
                        {s.intro}
                      </Text>
                      <Text style={Type.caption} color={Palette.text.tertiary}>
                        {[
                          data.updatedAtUtc ? s.updated(formatDay(data.updatedAtUtc)) : null,
                          data.nextReviewDate ? s.nextReview(formatDay(data.nextReviewDate)) : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </Text>
                    </View>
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
                  {data.needsRead ? (
                    <View style={[styles.chip, { backgroundColor: Palette.status.danger.tint }]}>
                      <Text style={Type.chipSmall} color={Palette.status.danger.fg}>
                        {s.needsRead}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Section Icon={TargetIcon} title={s.workingOn} items={data.workingOn} tone={Palette.module.inclusion} />
                <Section Icon={LightningIcon} title={s.triggers} items={data.triggers} tone={Palette.status.warning} />
                <Section Icon={PlantIcon} title={s.helps} items={data.strategies} tone={Palette.status.success} />
                <Section Icon={StarIcon} title={s.rewards} text={data.rewards} tone={Palette.module.inclusion} />
                <Section Icon={HouseIcon} title={s.home} text={data.homeSupport} tone={Palette.status.info} />

                <View style={[styles.card, styles.weekRow]}>
                  <Text style={[Type.cardHeading, styles.flex]}>{s.thisWeek}</Text>
                  <Text style={Type.cardHeading} color={Palette.status.success.fg}>
                    +{data.weekMerits} {s.merits}
                  </Text>
                  <Text style={Type.cardHeading} color={Palette.status.danger.fg}>
                    −{data.weekDemerits} {s.demerits}
                  </Text>
                </View>

                {canRead ? (
                  <FormButton
                    label={read.isPending ? s.reading : s.read}
                    Icon={CheckCircleIcon}
                    loading={read.isPending}
                    onPress={markRead}
                  />
                ) : data.readAtUtc ? (
                  <View style={[styles.chip, styles.readDone, { backgroundColor: Palette.status.success.tint }]}>
                    <Text style={Type.meta} color={Palette.status.success.fg}>
                      ✓ {s.readDone(formatDay(data.readAtUtc))}
                    </Text>
                  </View>
                ) : null}

                <Text style={[Type.caption, styles.center]} color={Palette.text.tertiary}>
                  {s.question}
                </Text>
              </>
            )
          ) : null}
        </QueryState>
      </View>
    </ScreenTemplate>
  );
}

function Section({
  Icon,
  title,
  items,
  text,
  tone,
}: {
  Icon: Icon;
  title: string;
  items?: string[];
  text?: string | null;
  tone: { fg?: string; solid?: string; tint: string };
}) {
  const styles = useStyles(createStyles);
  const lines = items ?? (text ? [text] : []);
  if (!lines.length) return null;
  const color = tone.fg ?? tone.solid ?? Palette.text.primary;
  return (
    <View style={[styles.card, styles.section, { borderColor: tone.tint }]}>
      <View style={styles.sectionHead}>
        <View style={[styles.icon, { backgroundColor: tone.tint }]}>
          <Icon size={16} weight="bold" color={color} />
        </View>
        <Text style={Type.cardHeading}>{title}</Text>
      </View>
      {lines.map((line, i) => (
        <View key={`${i}-${line}`} style={styles.bullet}>
          {items ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
          <Text style={[Type.body, styles.flex, serverAlign(line)]}>{line}</Text>
        </View>
      ))}
    </View>
  );
}

const createStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { textAlign: "center" },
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
    headCard: { padding: 14, gap: 8 },
    headRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
    pdf: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 8,
      backgroundColor: Palette.status.pdf.tint,
    },
    pressed: { opacity: Opacity.pressed },
    chip: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    readDone: { alignSelf: "stretch", alignItems: "center", paddingVertical: 10, borderRadius: 12 },
    section: { padding: 14, gap: 6, borderWidth: 1 },
    sectionHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 },
    icon: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    bullet: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
    weekRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  });
