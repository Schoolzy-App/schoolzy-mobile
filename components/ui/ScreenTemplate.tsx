import { BottomTabBarHeightContext } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import React, { FC, useContext } from "react";
import {
  Pressable,
  type RefreshControlProps,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ArrowLeftIcon } from "phosphor-react-native";

import { ColorPalette } from "@/apps";
import { Icons } from "@/constants";
import { Palette, Type } from "@/constants/tokens";
import { useTheme } from "@/contexts/ThemeContext";
import { useStyles } from "@/hooks";
import { TAB_BAR_HEIGHT } from "@/constants/layout";

import IconContainer from "./IconContainer";
import Text from "./Text";

type ScreenTemplateProps = {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  headerContent?: React.ReactElement;
  /** Overrides on the brand header, e.g. the 40 radius of dashboard screens. */
  headerStyle?: StyleProp<ViewStyle>;
  /**
   * Scroll the header with the page instead of pinning it — the dashboard
   * screens scroll as one piece; form screens keep a fixed header.
   */
  scrollHeader?: boolean;
  /**
   * "form" is the design's form-screen shell (Complaints, Update
   * Information, Relatives): an arrow-left back button, a 17/600 title and
   * a white sticky footer with a top border.
   */
  variant?: "module" | "form";
  Top?: React.ReactElement;
  showHeader?: boolean;
  title?: string | React.ReactElement;
  onBack?: () => void;
  /** Tab roots have nowhere to go back to: show no back button. */
  hideBack?: boolean;
  /** A 40-wide action on the right of the title row, e.g. Download. */
  headerRight?: React.ReactElement;
  bottomContent?: React.ReactNode;
  /** Pull to refresh on the body; also turns bouncing back on. */
  refreshControl?: React.ReactElement<RefreshControlProps>;
};

const ScreenTemplate: FC<ScreenTemplateProps> = ({
  children,
  style,
  headerContent,
  headerStyle,
  scrollHeader = false,
  variant = "module",
  Top,
  contentStyle,
  showHeader = true,
  title,
  onBack,
  hideBack = false,
  headerRight,
  bottomContent,
  refreshControl,
}) => {
  const insets = useSafeAreaInsets();
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const navigation = useNavigation();

  /**
   * The tab bar floats above the content (absolutely positioned), so a screen
   * inside the tabs has to end above it or its last row is unreachable.
   * Stack screens aren't under a tab bar and only need the safe area.
   *
   * The context is present only inside a tab navigator, which is what makes
   * it a reliable test — its value isn't used, since the bar is custom and
   * React Navigation measures the default one.
   */
  const insideTabs = useContext(BottomTabBarHeightContext) !== undefined;
  const bottomClearance = insideTabs
    ? TAB_BAR_HEIGHT + insets.bottom
    : insets.bottom;

  const handleBack = onBack ?? (() => navigation.goBack());
  const isForm = variant === "form";

  const titleContent = title ? (
    <View style={styles.titleRow}>
      {hideBack ? (
        <View style={{ width: 40 }} />
      ) : (
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <IconContainer size={40} color={colors.surface}>
            {isForm ? (
              <ArrowLeftIcon weight="bold" size={18} color={colors.textPrimary} />
            ) : (
              <Icons.BackIcon width={20} height={20} color={colors.textPrimary} />
            )}
          </IconContainer>
        </Pressable>
      )}
      <View style={styles.titleCenter}>
        {typeof title === "string" ? (
          isForm ? (
            <Text style={Type.headerTitle} color={colors.buttonText} numberOfLines={1}>
              {title}
            </Text>
          ) : (
            <Text variant="label1" weight="medium" color={colors.buttonText}>
              {title}
            </Text>
          )
        ) : (
          title
        )}
      </View>
      {/* An action, or a spacer of the same width to keep the title centred */}
      {headerRight ?? <View style={{ width: 40 }} />}
    </View>
  ) : null;

  const header = showHeader ? (
    <View
      style={[
        styles.header,
        {
          paddingTop: insets.top + 12,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
        headerStyle,
      ]}
    >
      {Top}
      {titleContent}
      {headerContent}
    </View>
  ) : null;

  return (
    <View style={[styles.screen, style]}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      {scrollHeader ? null : header}

      {/* ── Body ───────────────────────────────────────────────────────── */}
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: bottomClearance },
          contentStyle,
        ]}
        bounces={!!refreshControl}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
      >
        {scrollHeader ? header : null}
        {children}
      </ScrollView>

      {/* ── Sticky Bottom ──────────────────────────────────────────────── */}
      {bottomContent ? (
        <View
          style={[
            styles.bottom,
            isForm && styles.formFooter,
            // A sticky footer inside the tabs sits above the bar too.
            {
              paddingBottom: insideTabs
                ? bottomClearance
                : Math.max(insets.bottom, 16),
            },
          ]}
        >
          {bottomContent}
        </View>
      ) : null}
    </View>
  );
};

export default ScreenTemplate;

const createStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      width: "100%",
      minHeight: 104,
      backgroundColor: colors.primary,
      borderBottomLeftRadius: 32,
      borderBottomRightRadius: 32,
      paddingHorizontal: 16,
      paddingBottom: 16,
      justifyContent: "flex-end",
    },
    content: {
      flexGrow: 1,
      alignItems: "center",
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      // marginBottom: 8,
    },
    titleCenter: {
      flex: 1,
      alignItems: "center",
    },
    bottom: {
      paddingHorizontal: 16,
      paddingTop: 12,
      backgroundColor: colors.background,
    },
    formFooter: {
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: Palette.form.footerBorder,
    },
  });
