import { useEffect, useRef } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { usePathname } from "expo-router";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";
import { useAppStore } from "@/store/app-store";
import { useReducedMotion } from "@/theme/useReducedMotion";
import { caps } from "@/features/catalogue/caps";
import { haptics } from "@/lib/haptics";

const RIBBON_DURATION = 3600;
const TOTAL_DURATION = 5400;

const dust = [
  [0.08, 0.22, 2],
  [0.16, 0.66, 1],
  [0.24, 0.38, 1.5],
  [0.31, 0.79, 2],
  [0.39, 0.17, 1],
  [0.47, 0.55, 1.5],
  [0.55, 0.31, 1],
  [0.62, 0.72, 2],
  [0.7, 0.12, 1],
  [0.76, 0.48, 1.5],
  [0.84, 0.83, 1],
  [0.9, 0.27, 2],
  [0.94, 0.61, 1],
] as const;

function RibbonCap({
  source,
  index,
  width,
  height,
}: {
  source: number;
  index: number;
  width: number;
  height: number;
}) {
  const progress = useSharedValue(0);
  const reduced = useReducedMotion();
  const tile = Math.min(width * 0.42, height * 0.27, 230);

  useEffect(() => {
    if (reduced) {
      progress.value = 0.55;
      return;
    }
    progress.value = withDelay(
      index * 110,
      withTiming(1, { duration: RIBBON_DURATION, easing: Easing.linear }),
    );
  }, [index, progress, reduced]);

  const animatedStyle = useAnimatedStyle(() => {
    const travel = width + tile * 1.7;
    const x = -tile * 0.85 + progress.value * travel;
    const arc = Math.sin(progress.value * Math.PI);
    const wave = Math.sin(progress.value * Math.PI * 2.2 + index * 0.9);
    const y =
      height * (0.3 + (index % 3) * 0.085) -
      arc * height * 0.075 +
      wave * 12;
    return {
      opacity: interpolate(progress.value, [0, 0.08, 0.9, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: x },
        { translateY: y },
        { rotateZ: `${-12 + progress.value * 23 + (index % 3) * 4}deg` },
        { perspective: 900 },
        { rotateY: `${15 * Math.cos(progress.value * Math.PI + index * 0.4)}deg` },
        { scale: 0.86 + arc * 0.18 },
      ],
    };
  });

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.cap,
        {
          width: tile,
          height: tile * 0.78,
          left: -tile * 0.5,
          top: 0,
        },
        animatedStyle,
      ]}
    >
      <Image
        source={source}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        cachePolicy="memory-disk"
        priority="high"
      />
    </Animated.View>
  );
}

export function WelcomeOverlay() {
  const welcomeSeen = useAppStore((state) => state.welcomeSeen);
  const markWelcomeSeen = useAppStore((state) => state.markWelcomeSeen);
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const finished = useRef(false);

  const title = useSharedValue(0);
  const progress = useSharedValue(0);

  const visible = !welcomeSeen && !reduced && pathname === "/";

  useEffect(() => {
    if (!visible) return;
    finished.current = false;
    title.value = withDelay(
      1650,
      withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
    );
    progress.value = withTiming(1, {
      duration: TOTAL_DURATION - 300,
      easing: Easing.linear,
    });
    haptics.medium();
    const timer = setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      markWelcomeSeen();
    }, TOTAL_DURATION);
    return () => clearTimeout(timer);
  }, [markWelcomeSeen, progress, title, visible]);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: title.value,
    transform: [
      { translateY: (1 - title.value) * 16 },
      { scale: 1.08 - title.value * 0.08 },
    ],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  if (!visible) return null;

  const complete = () => {
    if (finished.current) return;
    finished.current = true;
    haptics.tap();
    markWelcomeSeen();
  };

  return (
    <View
      style={StyleSheet.absoluteFill}
      accessibilityViewIsModal
      accessibilityLabel="Bienvenida a CAPVERSE"
    >
      <LinearGradient
        colors={["#080A07", "#10150B", "#050505"]}
        locations={[0, 0.52, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />
      <View pointerEvents="none" style={styles.horizon} />
      {dust.map(([x, y, size], index) => (
        <View
          key={index}
          pointerEvents="none"
          style={[
            styles.dust,
            {
              left: width * x,
              top: height * y,
              width: size,
              height: size,
              borderRadius: size,
              opacity: 0.24 + (index % 3) * 0.12,
            },
          ]}
        />
      ))}

      <View style={styles.capsLayer} pointerEvents="none">
        {caps.map((cap, index) => (
          <RibbonCap
            key={cap.id}
            source={cap.localImage as number}
            index={index}
            width={width}
            height={height}
          />
        ))}
      </View>

      <View style={[styles.topRow, { top: insets.top + spacing.md }]}>
        <View style={styles.brandTag}>
          <View style={styles.liveDot} />
          <AppText variant="detail" style={styles.brandTagText}>
            CAPVERSE / MOBILE
          </AppText>
        </View>
        <PressableScale
          onPress={complete}
          accessibilityLabel="Omitir introducción"
          style={styles.skip}
          hitSlop={8}
        >
          <AppText variant="detail" style={styles.skipText}>
            OMITIR
          </AppText>
        </PressableScale>
      </View>

      <View style={styles.brand} pointerEvents="none">
        <Animated.View style={[styles.wordmarkWrap, titleStyle]}>
          <AppText style={styles.wordmark}>
            CAPVERSE<AppText style={styles.wordmarkDot}>.</AppText>
          </AppText>
          <AppText variant="detail" style={styles.slogan}>
            BEYOND THE CAP
          </AppText>
        </Animated.View>
      </View>

      <View style={[styles.footer, { bottom: insets.bottom + spacing.lg }]} pointerEvents="none">
        <View style={styles.track}>
          <Animated.View style={[styles.trackFill, progressStyle]} />
        </View>
        <AppText variant="detail" style={styles.footerText}>
          UNA NUEVA FORMA DE LLEVAR LA IDENTIDAD
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cap: {
    position: "absolute",
  },
  capsLayer: {
    ...StyleSheet.absoluteFill,
  },
  glowTop: {
    position: "absolute",
    width: 520,
    height: 520,
    borderRadius: 260,
    backgroundColor: "rgba(219, 248, 138, 0.09)",
    top: -230,
    left: -180,
  },
  glowBottom: {
    position: "absolute",
    width: 460,
    height: 460,
    borderRadius: 230,
    backgroundColor: "rgba(185, 228, 85, 0.06)",
    bottom: -190,
    right: -140,
  },
  horizon: {
    position: "absolute",
    left: 24,
    right: 24,
    top: "52%",
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(219, 248, 138, 0.12)",
  },
  dust: {
    position: "absolute",
    backgroundColor: colors.accent,
  },
  topRow: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 3,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brandTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  brandTagText: {
    fontSize: 9,
    letterSpacing: 1.8,
    color: colors.silver,
  },
  skip: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: "rgba(8, 10, 7, 0.7)",
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: {
    fontSize: 9,
    letterSpacing: 1.5,
    color: colors.white,
  },
  brand: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  wordmarkWrap: {
    alignItems: "center",
    gap: spacing.sm,
  },
  wordmark: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 52,
    letterSpacing: -3.2,
    lineHeight: 56,
    color: colors.white,
    textShadowColor: "rgba(219, 248, 138, 0.22)",
    textShadowRadius: 24,
  },
  wordmarkDot: {
    color: colors.accent,
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 52,
  },
  slogan: {
    paddingLeft: 4,
    letterSpacing: 5.4,
    fontSize: 9,
    color: "#DDE3D8",
  },
  footer: {
    position: "absolute",
    left: spacing.xl,
    right: spacing.xl,
    gap: spacing.sm,
  },
  track: {
    height: 2,
    backgroundColor: "rgba(245, 246, 250, 0.12)",
    borderRadius: 2,
    overflow: "hidden",
  },
  trackFill: {
    height: 2,
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  footerText: {
    fontSize: 8,
    letterSpacing: 2.1,
    color: colors.muted,
    textAlign: "center",
  },
});
