import { useEffect } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Image, type ImageSource } from "expo-image";
import { useReducedMotion } from "@/theme/useReducedMotion";

interface Props {
  source: ImageSource | number;
  size: number;
  bob?: number;
  duration?: number;
  rotate?: number;
  style?: StyleProp<ViewStyle>;
  opacity?: number;
}

export function FloatingCap({
  source,
  size,
  bob = 8,
  duration = 4400,
  rotate = -6,
  style,
  opacity = 1,
}: Props) {
  const progress = useSharedValue(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) {
      progress.value = 0;
      return;
    }
    progress.value = withRepeat(
      withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [duration, progress, reduced]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: progress.value * bob },
      { rotate: `${interpolate(progress.value, [0, 1], [rotate, rotate + 3])}deg` },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: size, height: size * 0.74, opacity }, style, animatedStyle]}
    >
      <Image
        source={source}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        transition={240}
        cachePolicy="memory-disk"
      />
    </Animated.View>
  );
}
