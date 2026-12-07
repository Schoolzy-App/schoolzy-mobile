import { CommonActions, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  ChalkboardTeacherIcon,
  ChatCircleTextIcon,
  ClipboardTextIcon,
  GearSixIcon,
  HandHeartIcon,
  DoorIcon,
  DotsThreeOutlineIcon,
  HouseIcon,
  NewspaperIcon,
  SignatureIcon,
  UsersThreeIcon,
  type Icon,
  type IconWeight,
} from "phosphor-react-native";
import React, { useState } from "react";
import { Animated, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui";
import { FeatureFlags } from "@/constants";
import { consentStrings } from "@/constants/consentFormStrings";
import { IconSize, Palette, Radius, Shadow, Size, Spacing } from "@/constants/tokens";
import { useServerFeature } from "@/hooks/queries/useFeatures";
import { useCounsellorAppointmentsEnabled } from "@/hooks/queries/useCounsellorAppointments";
import { useConsentPendingCount } from "@/hooks/queries/useConsentForms";
import { useGateEligibility } from "@/hooks/queries/useGateRequests";
import { useConsentFormsEnabled } from "@/hooks/useConsentFormsEnabled";

import type { MainTabParamList, RootStackParamList } from "./types";

/**
 * The floating bottom bar (Parent Dashboard spec §9), as a plain view.
 *
 * It lives outside `TabNavigator` so stack screens that sit "under" a tab —
 * Student Profile under Home — can show the same bar. Importing it from the
 * navigator would pull every tab screen in and make an import cycle.
 */

/** Root routes whose params are optional — the only ones a tab may push. */
type ParamlessRootRoute = {
  [K in keyof RootStackParamList]: undefined extends RootStackParamList[K]
    ? K
    : never;
}[keyof RootStackParamList];

export type TabName = Exclude<keyof MainTabParamList, "Add">;

export type TabEntry = {
  /**
   * A tab route, or a key for entries that only push a root screen. Typed as
   * a string so the student app can pass its own tab names.
   */
  name: string;
  label: string;
  Icon: Icon;
  /** Inactive weight; the active pill always uses fill. */
  weight: IconWeight;
  /**
   * Root screen to push instead of switching tabs. Tabs with this set are never
   * highlighted, since the app navigates away from the tab stack.
   */
  pushesRoute?: ParamlessRootRoute;
  /** Listed under the bar's "More" button instead of on the bar itself. */
  more?: boolean;
};

/**
 * Bottom-bar entries, filtered by feature flag. `Home` and `Account` are always
 * present; Chat, Requests and Gate are opt-in — see `constants/featureFlags.ts`.
 */
export const TABS: TabEntry[] = [
  { name: "Home", label: "Home", Icon: HouseIcon, weight: "fill" },
  {
    name: "Newsletters",
    label: "Newsletters",
    Icon: NewspaperIcon,
    weight: "fill",
    pushesRoute: "Newsletter",
  },
  ...(FeatureFlags.chatTab
    ? [
        {
          name: "Chatting" as const,
          label: "Chat",
          Icon: ChatCircleTextIcon,
          weight: "fill" as const,
          pushesRoute: "ChatWithSchool" as const,
          more: true,
        },
      ]
    : []),
  ...(FeatureFlags.requestsTab
    ? [
        {
          name: "Requests" as const,
          label: "Requests",
          Icon: ClipboardTextIcon,
          weight: "fill" as const,
          pushesRoute: "Request" as const,
          more: true,
        },
      ]
    : []),
  ...(FeatureFlags.gateRequestsTab
    ? [
        {
          name: "GateTab" as const,
          label: "Gate",
          Icon: DoorIcon,
          weight: "fill" as const,
          pushesRoute: "GateRequests" as const,
          more: true,
        },
      ]
    : []),
  ...(FeatureFlags.parentsEvening
    ? [
        {
          name: "ParentsEvenings" as const,
          label: "Parents' Evening",
          Icon: ChalkboardTeacherIcon,
          weight: "fill" as const,
          pushesRoute: "ParentsEvenings" as const,
          more: true,
        },
      ]
    : []),
  ...(FeatureFlags.counsellorAppointments
    ? [
        {
          name: "CounsellorAppointments" as const,
          label: "Counsellor",
          Icon: HandHeartIcon,
          weight: "fill" as const,
          pushesRoute: "CounsellorAppointments" as const,
          more: true,
        },
      ]
    : []),
  {
    name: "Relatives",
    label: "Relatives",
    Icon: UsersThreeIcon,
    weight: "fill",
    pushesRoute: "Relatives",
    more: true,
  },
  {
    name: "Complaints",
    label: "Complaints",
    Icon: ChatCircleTextIcon,
    weight: "fill",
    pushesRoute: "Complaints",
    more: true,
  },
  {
    name: "ConsentForms",
    label: consentStrings().title,
    Icon: SignatureIcon,
    weight: "fill",
    pushesRoute: "ConsentForms",
    more: true,
  },
  { name: "Account", label: "Account", Icon: GearSixIcon, weight: "regular" },
];

export interface FloatingTabBarProps<Name extends string = TabName> {
  /** The highlighted tab. */
  active: Name;
  /** Called for tabs that switch rather than push. */
  onSelect: (name: Name) => void;
  /**
   * Entries to show instead of the parent app's `TABS` — the student app
   * passes its own. Custom entries skip the parent-only Gate eligibility call.
   */
  tabs?: TabEntry[];
}

export function FloatingTabBar<Name extends string = TabName>({
  active,
  onSelect,
  tabs: customTabs,
}: FloatingTabBarProps<Name>) {
  const insets = useSafeAreaInsets();
  const rootNavigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // The flag only offers the Gate tab: parents /eligibility rejects never see
  // it. No request at all while the flag is off, or in the student app.
  const { data: gateEligibility } = useGateEligibility({
    enabled: FeatureFlags.gateRequestsTab && !customTabs,
  });
  // Parents' Evening also needs the school's switch (TABS only has the build flag).
  const parentsEveningOn = useServerFeature("parentsEvening");
  // Counsellor also needs the school's Wellbeing switch (TABS only has the
  // build flag).
  const counsellorOn = useCounsellorAppointmentsEnabled();
  // Consent forms: build flag AND the school's switch.
  const consentForms = useConsentFormsEnabled();
  const tabs =
    customTabs ??
    TABS.filter(
      (tab) =>
        (tab.name !== "GateTab" || gateEligibility?.canUse) &&
        (tab.name !== "ParentsEvenings" || parentsEveningOn) &&
        (tab.name !== "CounsellorAppointments" || counsellorOn) &&
        (tab.name !== "ConsentForms" || consentForms),
    );
  // Home, Newsletters and Account stay on the bar; the rest sit under "More".
  const barTabs = tabs.filter((tab) => !tab.more);
  const moreTabs = tabs.filter((tab) => tab.more);
  const [moreOpen, setMoreOpen] = useState(false);
  // Forms waiting for an answer: a count next to the menu entry.
  // No request while Consent forms is off.
  const { data: consentPending = 0 } = useConsentPendingCount({ enabled: consentForms });
  const bottom = Spacing.bottomInset.navFromBottom + (insets.bottom || 0);

  const openTab = (tab: TabEntry) => {
    setMoreOpen(false);
    if (tab.pushesRoute) {
      rootNavigation.navigate(tab.pushesRoute);
      return;
    }
    onSelect(tab.name as Name);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outer,
        { bottom },
      ]}
    >
      <View style={[styles.bar, Shadow.bottomNav]}>
        {barTabs.map((tab) => {
          const isActive = !tab.pushesRoute && tab.name === active;
          const onPress = () => openTab(tab);

          return (
            <TabButton
              key={tab.name}
              label={tab.label}
              isActive={isActive}
              onPress={onPress}
            >
              {isActive ? (
                <View style={styles.activePill}>
                  <tab.Icon
                    weight="fill"
                    size={IconSize.navActive}
                    color={Palette.text.onBrand}
                  />
                  <Text style={styles.activeLabel} color={Palette.text.onBrand}>
                    {tab.label}
                  </Text>
                </View>
              ) : (
                <View style={styles.inactive}>
                  <tab.Icon
                    weight={tab.weight}
                    size={IconSize.nav}
                    color={Palette.text.onBrand}
                  />
                </View>
              )}
            </TabButton>
          );
        })}
        {moreTabs.length ? (
          <TabButton isActive={false} onPress={() => setMoreOpen(true)}>
            <View
              style={styles.inactive}
              accessible
              accessibilityRole="button"
              accessibilityLabel="More"
            >
              <DotsThreeOutlineIcon
                weight="fill"
                size={IconSize.nav}
                color={Palette.text.onBrand}
              />
            </View>
          </TabButton>
        ) : null}
      </View>

      <Modal
        visible={moreOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMoreOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setMoreOpen(false)}>
          <View
            style={[
              styles.moreMenu,
              Shadow.bottomNav,
              { bottom: bottom + Size.navItem.height + 26 },
            ]}
          >
            {moreTabs.map((tab, index) => (
              <Pressable
                key={tab.name}
                onPress={() => openTab(tab)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.moreItem,
                  index > 0 && styles.moreDivider,
                  pressed && styles.morePressed,
                ]}
              >
                <tab.Icon weight="fill" size={IconSize.nav} color={Palette.text.onBrand} />
                <Text style={styles.moreLabel} color={Palette.text.onBrand}>
                  {tab.label === "Gate" ? "Gate Requests" : tab.label}
                </Text>
                {tab.name === "ConsentForms" && consentPending > 0 ? (
                  <View style={styles.moreBadge}>
                    <Text style={styles.moreBadgeText} color={Palette.text.onBrand}>
                      {consentPending > 99 ? "99+" : consentPending}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

/**
 * The bar for a root stack screen. Home goes back to the tabs; other tabs
 * open on the tab navigator, which the stack already holds.
 */
export function StackTabBar({ active = "Home" }: { active?: TabName }) {
  const navigation = useNavigation();
  return (
    <FloatingTabBar
      active={active}
      onSelect={(name) =>
        // `Main` is typed without params, so the nested-screen target goes
        // through a plain action rather than the typed navigate().
        navigation.dispatch(
          CommonActions.navigate({ name: "Main", params: { screen: name } }),
        )
      }
    />
  );
}

function TabButton({
  children,
  label,
  isActive,
  onPress,
}: {
  children: React.ReactNode;
  /** Read by screen readers — inactive tabs show only an icon. */
  label?: string;
  isActive: boolean;
  onPress: () => void;
}) {
  const [scale] = React.useState(() => new Animated.Value(isActive ? 1 : 0.96));

  React.useEffect(() => {
    Animated.spring(scale, {
      toValue: isActive ? 1 : 0.96,
      useNativeDriver: true,
      friction: 7,
      tension: 90,
    }).start();
  }, [isActive, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: isActive }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 22,
    padding: 7,
    borderRadius: Radius.bottomNav,
    backgroundColor: Palette.surface.bottomNav,
  },
  activePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: Size.navItem.height,
    paddingHorizontal: Size.navItem.paddingX,
    borderRadius: Radius.navItem,
    backgroundColor: Palette.nav.active,
  },
  activeLabel: {
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 18,
  },
  inactive: {
    height: Size.navItem.height,
    justifyContent: "center",
    paddingRight: 16,
  },
  backdrop: {
    flex: 1,
  },
  moreMenu: {
    position: "absolute",
    right: Spacing.screenX,
    minWidth: 200,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Palette.surface.bottomNav,
  },
  moreItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  moreDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.15)",
  },
  morePressed: {
    opacity: 0.6,
  },
  moreLabel: {
    fontSize: 15,
    fontWeight: "500",
  },
  moreBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: Palette.nav.badge,
    alignItems: "center",
    justifyContent: "center",
  },
  moreBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    lineHeight: 14,
  },
});
