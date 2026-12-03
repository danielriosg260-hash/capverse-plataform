import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, shadow, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { useAppStore, type ToastMessage } from "@/store/app-store";

export function ToastHost() {
  const toast = useAppStore((state) => state.toast);
  const dismiss = useAppStore((state) => state.dismissToast);
  const [visible, setVisible] = useState<ToastMessage | null>(null);
  const progress = useSharedValue(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    setVisible(toast);
    progress.value = 0;
    progress.value = withSpring(1, { damping: 18, stiffness: 190 });
    let cleanTimer: ReturnType<typeof setTimeout> | undefined;
    const hideTimer = setTimeout(() => {
      progress.value = withTiming(0, { duration: 180 });
      cleanTimer = setTimeout(() => {
        setVisible(null);
        dismiss();
      }, 190);
    }, 2400);
    return () => {
      clearTimeout(hideTimer);
      if (cleanTimer) clearTimeout(cleanTimer);
    };
  }, [dismiss, progress, toast]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 22 }],
  }));

  if (!visible) return null;
  const error = visible.tone === "error";

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.wrap,
        { bottom: insets.bottom + 92 },
        error && styles.error,
        animatedStyle,
      ]}
    >
      <View style={[styles.icon, error && styles.iconError]}>
        <Ionicons
          name={error ? "alert-circle" : "checkmark"}
          size={15}
          color={colors.ink}
        />
      </View>
      <AppText variant="bodyStrong" style={styles.text} numberOfLines={2}>
        {visible.message}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    alignSelf: "center",
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 90,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "rgba(16, 19, 14, 0.97)",
    borderWidth: 1,
    borderColor: colors.accentLine,
    ...shadow.float,
  },
  error: {
    borderColor: "rgba(255, 142, 127, 0.45)",
  },
  icon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  iconError: {
    backgroundColor: colors.danger,
  },
  text: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
