import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";

import { B } from "@/components/busTracking/strings";
import { FeatureOffState } from "@/components/FeatureOffState";
import { ScreenTemplate, Text } from "@/components/ui";
import { Palette, Spacing, Type } from "@/constants/tokens";
import { useAuth } from "@/contexts/AuthContext";
import { BUS_TRACKING_OFF_MESSAGE } from "@/hooks/useBusTrackingFeature";
import { stopTracking } from "@/services/busTrip/tracker";

/**
 * A signed-in bus phone whose school switched bus tracking off. The session
 * stays valid, but every bus-trip endpoint now refuses, so the tracking mode
 * is replaced by this until the switch is back on. Any running trip stops
 * sending its location.
 */
export default function BusTrackingOffScreen() {
  const { logout } = useAuth();

  useEffect(() => {
    void stopTracking("featureOff");
  }, []);

  return (
    <ScreenTemplate
      variant="form"
      headerContent={
        <View style={styles.header}>
          <Text style={Type.headerTitle} color={Palette.text.onBrand} numberOfLines={1}>
            {B.title}
          </Text>
        </View>
      }
    >
      <Text style={styles.message} color={Palette.text.primary}>
        {BUS_TRACKING_OFF_MESSAGE}
      </Text>
      <FeatureOffState onClose={() => void logout()} closeLabel="Log out" />
    </ScreenTemplate>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", paddingVertical: 12 },
  message: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 32,
    paddingHorizontal: Spacing.screenX,
  },
});
