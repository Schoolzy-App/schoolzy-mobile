import type { Icon } from "phosphor-react-native";
import React from "react";
import { StyleSheet, View } from "react-native";

import { ScreenTemplate, Text } from "@/components/ui";
import { Palette, Radius, Shadow, Spacing } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";

export interface PlaceholderSection {
  title: string;
  description: string;
  Icon: Icon;
}

/**
 * Temporary body for student screens whose API isn't built yet. It lists what
 * the screen will hold (taken from the web student portal), so a student who
 * signs in to a preview build sees the plan instead of a blank page.
 * See docs/student-app-plan.md.
 */
export default function StudentPlaceholder({
  title,
  subtitle,
  sections,
  top,
  children,
}: {
  title: string;
  subtitle?: string;
  sections: PlaceholderSection[];
  /** Rendered above the sections — live entries such as Safe Space. */
  top?: React.ReactNode;
  /** Rendered below the sections. */
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();

  return (
    <ScreenTemplate title={title} scrollHeader hideBack>
      <View style={styles.content}>
        {subtitle ? (
          <Text style={styles.subtitle} color={Palette.text.secondary}>
            {subtitle}
          </Text>
        ) : null}

        {top}

        {sections.map(({ title: sectionTitle, description, Icon }) => (
          <View key={sectionTitle} style={[styles.card, Shadow.card]}>
            <View style={[styles.icon, { backgroundColor: colors.primary }]}>
              <Icon size={20} weight="fill" color={Palette.text.onBrand} />
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardTitle} color={Palette.text.primary}>
                {sectionTitle}
              </Text>
              <Text style={styles.cardBody} color={Palette.text.secondary}>
                {description}
              </Text>
            </View>
            <Text style={styles.soon} color={Palette.text.tertiary}>
              Soon
            </Text>
          </View>
        ))}

        {children}
      </View>
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.screenX,
    paddingTop: Spacing.contentTop.modules,
    gap: 10,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 15,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 15, fontWeight: "600" },
  cardBody: { fontSize: 13, lineHeight: 18 },
  soon: { fontSize: 12, fontWeight: "500" },
});
