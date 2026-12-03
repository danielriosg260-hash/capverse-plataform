import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { BottomTabBarProps } from "expo-router/tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, motion, radii, shadow, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Glass } from "@/components/ui/Glass";
import { useCommerceStore } from "@/store/commerce-store";
import { haptics } from "@/lib/haptics";

const TABS = [
  { name: "index", label: "Inicio", icon: "home-outline", activeIcon: "home" },
  { name: "catalogo", label: "Catálogo", icon: "grid-outline", activeIcon: "grid" },
  { name: "lab", label: "Lab", icon: "color-wand-outline", activeIcon: "color-wand" },
  { name: "favoritos", label: "Favoritos", icon: "heart-outline", activeIcon: "heart" },
  { name: "cuenta", label: "Cuenta", icon: "person-outline", activeIcon: "person" },
] as const;

function TabItem({
  label,
  icon,
  activeIcon,
  focused,
  onPress,
  center,
  badge,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  focused: boolean;
  onPress: () => void;
  center?: boolean;
  badge?: number;
}) {
  const active = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    active.value = withSpring(focused ? 1 : 0, motion.spring);
  }, [active, focused]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + active.value * 0.08 }, { translateY: -active.value * 2 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      hitSlop={4}
      style={styles.tab}
    >
      <Animated.View style={[styles.iconWrap, center && styles.centerIconWrap, iconStyle]}>
        {center ? (
          <View style={[styles.centerOrb, focused && styles.centerOrbActive]}>
            <Ionicons name={focused ? activeIcon : icon} size={21} color={colors.ink} />
          </View>
        ) : (
          <Ionicons
            name={focused ? activeIcon : icon}
            size={20}
            color={focused ? colors.accent : colors.muted}
          />
        )}
        {badge && badge > 0 && !center ? <View style={styles.dot} /> : null}
      </Animated.View>
      <AppText
        variant="detail"
        numberOfLines={1}
        style={[styles.label, focused && styles.labelActive]}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const favorites = useCommerceStore((store) => store.favorites.length);
  const tabWidth = width / state.routes.length;
  const indicatorX = useSharedValue(0);

  useEffect(() => {
    if (!tabWidth) return;
    indicatorX.value = withSpring(state.index * tabWidth + tabWidth * 0.32, motion.softSpring);
  }, [indicatorX, state.index, tabWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  return (
    <View
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 10) }]}
      pointerEvents="box-none"
    >
      <Glass style={styles.bar} intensity={54}>
        <View style={styles.barInner} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          <Animated.View style={[styles.indicator, { width: Math.max(18, tabWidth * 0.36) }, indicatorStyle]} />
          {state.routes.map((route, index) => {
            const config = TABS.find((tab) => tab.name === route.name);
            if (!config) return null;
            const focused = state.index === index;
            const options = descriptors[route.key]?.options;
            const label =
              typeof options?.tabBarLabel === "string" ? options.tabBarLabel : config.label;

            return (
              <TabItem
                key={route.key}
                label={label}
                icon={config.icon}
                activeIcon={config.activeIcon}
                focused={focused}
                center={config.name === "lab"}
                badge={config.name === "favoritos" ? favorites : undefined}
                onPress={() => {
                  if (!focused) {
                    haptics.select();
                    navigateToTab(route.key);
                  }
                }}
              />
            );
          })}
        </View>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    zIndex: 40,
    ...shadow.float,
  },
  bar: {
    height: layout.tabBarHeight,
    borderRadius: radii.pill,
    borderColor: colors.lineStrong,
  },
  barInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  indicator: {
    position: "absolute",
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.accent,
    bottom: 5,
    left: 0,
  },
  tab: {
    flex: 1,
    height: layout.tabBarHeight,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  iconWrap: {
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  centerIconWrap: {
    height: 30,
  },
  centerOrb: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accentDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  centerOrbActive: {
    backgroundColor: colors.accent,
    transform: [{ scale: 1.04 }],
  },
  label: {
    fontSize: 8,
    lineHeight: 11,
    letterSpacing: 0.4,
    color: colors.muted,
  },
  labelActive: {
    color: colors.white,
  },
  dot: {
    position: "absolute",
    top: -2,
    right: 3,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
});
