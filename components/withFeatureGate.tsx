import React from "react";

import { FeatureGate } from "@/components/FeatureOffState";
import type { ServerFeatureKey } from "@/types/api";

interface GateableNavigation {
  canGoBack: () => boolean;
  goBack: () => void;
  navigate: (...args: never[]) => void;
}

/**
 * Wraps a stack screen in `FeatureGate`, for screens registered without a
 * server check (so an old link or notification still lands somewhere). When
 * the school has the module off, the screen shows the "turned off" state and
 * Back leaves it (to Home when there is nothing to go back to).
 */
export function withFeatureGate<P extends { navigation: GateableNavigation }>(
  Screen: React.ComponentType<P>,
  feature: ServerFeatureKey,
  title: string,
): React.ComponentType<P> {
  function Gated(props: P) {
    const { navigation } = props;
    const onBack = () => {
      if (navigation.canGoBack()) navigation.goBack();
      else (navigation.navigate as (screen: string) => void)("Main");
    };
    return (
      <FeatureGate feature={feature} title={title} onBack={onBack}>
        <Screen {...props} />
      </FeatureGate>
    );
  }
  Gated.displayName = `FeatureGate(${Screen.displayName ?? Screen.name ?? "Screen"})`;
  return Gated;
}
