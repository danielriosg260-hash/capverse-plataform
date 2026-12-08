import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { Platform } from "react-native";
import { colors, radii } from "@/theme";

interface Props {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  tint?: "dark" | "light" | "default";
}

/**
 * iOS gets a real blur. Android uses a dense translucent surface to keep the
 * same visual hierarchy without the cost of a background blur target per view.
 */
export function Glass({ children, style, intensity = 34, tint = "dark" }: Props) {
  if (Platform.OS === "ios") {
    return (
      <BlurView intensity={intensity} tint={tint} style={[styles.base, styles.blur, style]}>
        {children}
      </BlurView>
    );
  }
  return <View style={[styles.base, styles.solid, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    overflow: "hidden",
  },
  blur: {
    backgroundColor: "rgba(14, 16, 13, 0.5)",
  },
  solid: {
    backgroundColor: colors.surfaceGlass,
  },
});
