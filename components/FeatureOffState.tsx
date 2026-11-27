import { ProhibitIcon } from "phosphor-react-native";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import FormButton from "@/components/FormButton";
import { ScreenTemplate, Text } from "@/components/ui";
import { Palette, Spacing, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useFeatures } from "@/hooks/queries/useFeatures";
import type { ServerFeatureKey } from "@/types/api";

/** The body shown when the school has switched a module off. */
export function FeatureOffState({
  onClose,
  closeLabel = "Back",
}: {
  onClose?: () => void;
  closeLabel?: string;
}) {
  return (
    <View style={styles.center}>
      <View style={styles.icon}>
        <ProhibitIcon size={32} color={Palette.text.secondary} />
      </View>
      <Text style={Type.emptyTitle} color={Palette.text.primary}>
        Turned off by your school
      </Text>
      <Text style={styles.body} color={Palette.text.secondary}>
        Your school has switched this off in the app for now. Contact the school
        if you need it.
      </Text>
      {onClose ? <FormButton label={closeLabel} variant="secondary" onPress={onClose} /> : null}
    </View>
  );
}

/**
 * Wraps a screen of a module the school can switch off. Screens registered
 * without a check (so an old link or notification can still reach them) show
 * the "turned off" state instead of their content when the switch is off.
 * While the switches aren't known yet it shows a spinner, never the content.
 */
export function FeatureGate({
  feature,
  title,
  onBack,
  children,
}: {
  feature: ServerFeatureKey;
  title: string;
  onBack: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { data, isLoading } = useFeatures();

  if (data?.[feature]) return <>{children}</>;

  return (
    <ScreenTemplate title={title} onBack={onBack}>
      {!data && isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FeatureOffState onClose={onBack} />
      )}
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: Spacing.screenX,
    paddingVertical: 48,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Palette.status.neutral.tint,
  },
  body: { fontSize: 14, lineHeight: 20, textAlign: "center", marginBottom: 8 },
});
