import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { useReducedMotion } from "@/theme/useReducedMotion";

const words = [
  "BEYOND THE CAP",
  "EDICIÓN LIMITADA",
  "HECHO PARA LA CALLE",
  "DROP 01",
  "BOGOTÁ",
  "CUSTOM LAB",
];

function Segment() {
  return (
    <View style={styles.segment}>
      {words.map((word) => (
        <View key={word} style={styles.item}>
          <AppText variant="detail" style={styles.word}>
            {word}
          </AppText>
          <View style={styles.dot} />
        </View>
      ))}
    </View>
  );
}

export function Marquee() {
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !width) {
      progress.value = 0;
      return;
    }
    progress.value = withRepeat(
      withTiming(1, { duration: 22000, easing: Easing.linear }),
      -1,
      false,
    );
  }, [progress, reduced, width]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -progress.value * (width / 2) }],
  }));

  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[styles.row, animatedStyle]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        <Segment />
        <Segment />
      </Animated.View>
      <LinearGradient
        colors={[colors.ink, "transparent", "transparent", colors.ink]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        locations={[0, 0.1, 0.9, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 48,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    overflow: "hidden",
    justifyContent: "center",
    backgroundColor: "#080A07",
  },
  row: {
    flexDirection: "row",
    alignSelf: "flex-start",
  },
  segment: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  word: {
    fontSize: 9,
    letterSpacing: 2.2,
    color: colors.silver,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
    marginRight: spacing.md,
  },
});
