import { PillIcon } from "phosphor-react-native";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

import type { ColorPalette } from "@/apps";
import { Text } from "@/components/ui";
import { Palette, Radius, Type } from "@/constants/tokens";
import { useStyles } from "@/hooks";
import { medicationStrings } from "@/i18n/medication";
import type { MedicationDoseState, StudentMedicationDto } from "@/types/api";
import { appLanguage } from "@/utils/language";

/** Chip colours per dose state. */
const STATE_COLOR: Record<MedicationDoseState, { fg: string; tint: string }> = {
  given: Palette.status.success,
  refused: Palette.status.danger,
  notAvailable: Palette.status.warning,
  absent: Palette.status.neutral,
  givenAtHome: Palette.status.info,
};

const LATEST = 5;

function shortDay(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(appLanguage() === "ar" ? "ar-EG" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "numeric",
  });
}

interface Props {
  data: StudentMedicationDto;
}

/**
 * Medication given at school (#351): under the health report on the Wellness
 * screen. Each school medication with today's state and this month's count,
 * then the last few recorded days. Read only; hidden when there is nothing.
 */
function SchoolMedicationCard({ data }: Props) {
  const styles = useStyles(createStyles);
  const s = medicationStrings();
  if (!data.medications.length && !data.doses.length) return null;
  // The school's date, not the phone's: a parent abroad still sees "Today" for the school day.
  const today = data.today;

  const chip = (state: MedicationDoseState, extra?: string | null) => {
    const c = STATE_COLOR[state] ?? Palette.status.neutral;
    return (
      <View style={[styles.chip, { backgroundColor: c.tint }]}>
        <Text style={Type.chipSmall} color={c.fg}>
          {s.state[state] ?? state}
          {extra ? ` ${extra}` : ""}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <PillIcon size={20} color={Palette.status.success.fg} weight="duotone" />
        <Text style={Type.cardHeading}>{s.title}</Text>
      </View>

      {data.medications.map((m) => {
        const last = m.last;
        const isToday = last?.date === today;
        return (
          <View key={m.regularMedicationId} style={styles.med}>
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text style={Type.itemTitle} numberOfLines={1}>
                  {m.name}
                </Text>
                {m.dose || m.time ? (
                  <Text style={Type.caption} color={Palette.text.secondary}>
                    {[m.dose, m.time].filter(Boolean).join(" · ")}
                  </Text>
                ) : null}
              </View>
              {last && isToday ? chip(last.state, last.state === "given" ? last.time : null) : null}
            </View>
            {m.monthDays > 0 ? (
              <Text style={Type.caption} color={Palette.text.secondary}>
                {s.month(m.monthGiven, m.monthDays)}
              </Text>
            ) : null}
          </View>
        );
      })}

      {data.doses.length ? (
        <View style={styles.latest}>
          <Text style={Type.meta} color={Palette.text.tertiary}>
            {s.latest}
          </Text>
          {data.doses.slice(0, LATEST).map((d) => (
            <View key={d.id} style={styles.dose}>
              <Text style={[Type.caption, styles.flex]} numberOfLines={2}>
                {d.date === today ? s.today : shortDay(d.date)}
                {d.time ? ` · ${d.time}` : ""}
                {data.medications.length > 1 ? ` · ${d.medicationName}` : ""}
                {d.givenBy ? ` ${s.by(d.givenBy)}` : ""}
              </Text>
              {chip(d.state)}
            </View>
          ))}
        </View>
      ) : (
        <Text style={Type.caption} color={Palette.text.secondary}>
          {s.noDoses}
        </Text>
      )}
    </View>
  );
}

export default memo(SchoolMedicationCard);

const createStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: Radius.card,
      padding: 14,
      gap: 10,
    },
    head: { flexDirection: "row", alignItems: "center", gap: 8 },
    med: {
      gap: 4,
      paddingBottom: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: Palette.form.inputBorder,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 8 },
    flex: { flex: 1 },
    chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    latest: { gap: 6 },
    dose: { flexDirection: "row", alignItems: "center", gap: 8 },
  });
