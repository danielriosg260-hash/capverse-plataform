import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { FloatingCap } from "@/components/welcome/FloatingCap";
import heroImage from "../../../assets/images/hero.jpg";
import { caps } from "@/features/catalogue/caps";
import { haptics } from "@/lib/haptics";

interface Props {
  scrollY: SharedValue<number>;
}

const stats = [
  { value: "06", label: "SILUETAS" },
  { value: "18", label: "VARIANTES" },
  { value: "100", label: "IDENTIDAD" },
];

export function Hero({ scrollY }: Props) {
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.max(600, Math.min(height * 0.94, 820));
  const headlineSize = Math.min(58, Math.max(42, width * 0.143));

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [0, heroHeight], [0, 120], Extrapolation.CLAMP) },
      { scale: 1.1 },
    ],
  }));

  const copyStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, heroHeight * 0.72], [1, 0.25], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.value, [0, heroHeight], [0, 70], Extrapolation.CLAMP) },
    ],
  }));

  const capParallax = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(scrollY.value, [0, 500], [0, -36], Extrapolation.CLAMP) },
      { translateY: interpolate(scrollY.value, [0, 500], [0, 46], Extrapolation.CLAMP) },
    ],
  }));

  return (
    <View style={[styles.hero, { height: heroHeight }]}>
      <Animated.View style={[StyleSheet.absoluteFill, imageStyle]}>
        <Image
          source={heroImage}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="center"
          transition={400}
          priority="high"
          accessibilityLabel="Gorra negra CAPVERSE iluminada de perfil sobre piedra volcánica"
        />
      </Animated.View>

      <LinearGradient
        colors={["rgba(5,5,5,0.86)", "rgba(5,5,5,0.2)", "rgba(5,5,5,0.06)"]}
        locations={[0, 0.35, 0.62]}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={["transparent", "rgba(5,5,5,0.36)", colors.ink]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.heroGlow} />

      <Animated.View style={[styles.floatingCap, capParallax]} pointerEvents="none">
        <FloatingCap
          source={caps[5]?.localImage ?? caps[0]!.localImage}
          size={Math.min(190, width * 0.46)}
          bob={10}
          rotate={9}
          duration={5200}
          opacity={0.92}
        />
      </Animated.View>

      <Animated.View style={[styles.content, copyStyle]}>
        <View style={styles.eyebrowRow}>
          <View style={styles.signal} />
          <AppText variant="detail" style={styles.eyebrow}>
            CAPVERSE · DROP 01
          </AppText>
          <View style={styles.eyebrowLine} />
          <AppText variant="detail" style={styles.eyebrow}>
            BOGOTÁ
          </AppText>
        </View>

        <View style={styles.headline}>
          <AppText
            style={[
              styles.headlineText,
              { fontSize: headlineSize, lineHeight: headlineSize * 0.92 },
            ]}
          >
            NOT JUST
          </AppText>
          <AppText
            style={[
              styles.headlineText,
              styles.headlineMuted,
              { fontSize: headlineSize, lineHeight: headlineSize * 0.92 },
            ]}
          >
            A CAP.
          </AppText>
        </View>

        <AppText style={styles.statement}>IT&apos;S YOUR IDENTITY.</AppText>
        <AppText variant="body" style={styles.description}>
          Gorras de edición limitada para quienes entienden que el estilo no se
          pide prestado.
        </AppText>

        <View style={styles.actions}>
          <Button
            title="Explorar colección"
            icon="arrow-forward"
            onPress={() => {
              haptics.tap();
              router.push("/catalogo");
            }}
          />
          <Button
            title="Custom Lab"
            variant="secondary"
            icon="color-wand-outline"
            onPress={() => {
              haptics.tap();
              router.push("/lab");
            }}
          />
        </View>

        <View style={styles.stats}>
          {stats.map((stat, index) => (
            <View key={stat.label} style={[styles.stat, index > 0 && styles.statBorder]}>
              <AppText style={styles.statValue}>{stat.value}</AppText>
              <AppText variant="detail" style={styles.statLabel}>
                {stat.label}
              </AppText>
            </View>
          ))}
        </View>
      </Animated.View>

      <View pointerEvents="none" style={styles.scrollHint}>
        <Ionicons name="chevron-down" size={13} color={colors.accent} />
        <AppText variant="detail" style={styles.scrollText}>
          DESLIZA
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    overflow: "hidden",
    backgroundColor: colors.ink,
  },
  heroGlow: {
    position: "absolute",
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: "rgba(219, 248, 138, 0.07)",
    right: -130,
    top: "16%",
  },
  floatingCap: {
    position: "absolute",
    right: -28,
    top: "15%",
  },
  content: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: spacing.xxl,
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: spacing.sm,
  },
  signal: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  eyebrow: {
    fontSize: 8,
    letterSpacing: 1.6,
    color: colors.silver,
  },
  eyebrowLine: {
    width: 20,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.lineStrong,
  },
  headline: {
    marginBottom: spacing.sm,
  },
  headlineText: {
    fontFamily: "ArchivoBlack_400Regular",
    letterSpacing: -2.8,
    color: colors.white,
  },
  headlineMuted: {
    color: colors.silver,
  },
  statement: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 13,
    letterSpacing: 3.1,
    color: colors.accent,
    marginBottom: spacing.sm,
  },
  description: {
    maxWidth: 300,
    fontSize: 14,
    lineHeight: 21,
    color: colors.silver,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: spacing.lg,
    flexWrap: "wrap",
  },
  stats: {
    flexDirection: "row",
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
  },
  stat: {
    flex: 1,
    gap: 1,
  },
  statBorder: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.line,
    paddingLeft: spacing.md,
  },
  statValue: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 19,
    letterSpacing: -0.8,
    color: colors.white,
  },
  statLabel: {
    fontSize: 7,
    letterSpacing: 1.3,
    color: colors.muted,
  },
  scrollHint: {
    position: "absolute",
    bottom: spacing.sm,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  scrollText: {
    fontSize: 7,
    letterSpacing: 1.4,
    color: colors.muted,
  },
});
