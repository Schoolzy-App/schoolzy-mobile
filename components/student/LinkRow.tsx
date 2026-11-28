import { CaretRightIcon, type Icon } from "phosphor-react-native";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui";
import { Palette, Radius, Shadow } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";

/**
 * A card that opens a student screen: icon, title, one line, chevron.
 * Without `onPress` it shows "Soon" (the screen's API isn't there yet).
 */
export function LinkRow({
  title,
  description,
  Icon,
  onPress,
  badge,
}: {
  title: string;
  description: string;
  Icon: Icon;
  onPress?: () => void;
  /** e.g. an unread count. */
  badge?: string | null;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${title}. ${description}${onPress ? "" : ". Coming soon"}`}
      style={({ pressed }) => [styles.card, Shadow.card, pressed && styles.pressed]}
    >
      <View style={[styles.icon, { backgroundColor: colors.primary }]}>
        <Icon size={20} weight="fill" color={Palette.text.onBrand} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title} color={Palette.text.primary}>
          {title}
        </Text>
        <Text style={styles.body} color={Palette.text.secondary}>
          {description}
        </Text>
      </View>
      {badge ? (
        <View style={[styles.badge, { backgroundColor: colors.primary }]}>
          <Text style={styles.badgeText} color={Palette.text.onBrand}>
            {badge}
          </Text>
        </View>
      ) : null}
      {onPress ? (
        <CaretRightIcon size={16} color={Palette.text.chevron} />
      ) : (
        <Text style={styles.soon} color={Palette.text.tertiary}>
          Soon
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 15,
    borderRadius: Radius.moduleTile,
    backgroundColor: Palette.surface.card,
  },
  pressed: { opacity: 0.7 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: "600" },
  body: { fontSize: 13, lineHeight: 18 },
  soon: { fontSize: 12, fontWeight: "500" },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
  badgeText: { fontSize: 11, fontWeight: "700" },
});
