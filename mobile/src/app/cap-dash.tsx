import { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { useReducedMotion } from "@/theme/useReducedMotion";
import { caps } from "@/features/catalogue/caps";
import { haptics } from "@/lib/haptics";

const phases = [
  { label: "CONCEPTO", detail: "Dirección de arte, capas y voz.", done: true },
  { label: "PROTOTIPO", detail: "Mecánicas de dash, salto y colección.", done: false },
  { label: "LANZAMIENTO", detail: "Retos, recompensas y comunidad.", done: false },
];

function RunnerLane() {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const laneWidth = Math.min(width - layout.screenPadding * 2 - 48, 520);

  useEffect(() => {
    if (reduced) {
      progress.value = 0.4;
      return;
    }
    progress.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [progress, reduced]);

  const runnerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [0, laneWidth * 0.52]) },
      { translateY: interpolate(progress.value, [0, 0.5, 1], [0, -30, 0]) },
      { rotate: `${interpolate(progress.value, [0, 0.5, 1], [-4, 8, -4])}deg` },
    ],
  }));

  const trailStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.5, 0.15]),
    transform: [{ scaleX: interpolate(progress.value, [0, 1], [0.4, 1]) }],
  }));

  return (
    <View style={[styles.lane, { height: 180 }]}>
      <View style={styles.laneGrid}>
        {[0, 1, 2, 3].map((index) => (
          <View key={index} style={[styles.laneLine, { left: `${18 + index * 22}%` }]} />
        ))}
        <View style={styles.laneHorizon} />
      </View>
      <Animated.View style={[styles.trail, trailStyle]} pointerEvents="none" />
      <Animated.View style={[styles.runner, runnerStyle]} pointerEvents="none">
        <View style={styles.runnerOrb} />
        <View style={styles.runnerRing} />
      </Animated.View>
      <Animated.View style={[styles.obstacle, { left: laneWidth * 0.8 }]} pointerEvents="none">
        <View style={styles.obstacleBar} />
      </Animated.View>
      <View style={styles.laneFooter} pointerEvents="none">
        <AppText variant="detail" style={styles.laneMeta}>
          TAP · DASH · DODGE
        </AppText>
        <AppText variant="detail" style={styles.laneMeta}>
          PREVIEW / FASE 2
        </AppText>
      </View>
    </View>
  );
}

export default function CapDashScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#161C0E", "#090C06", "#050505"]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.floatingBar}>
        <TopBar back floating title="CAP DASH" showCart={false} />
      </View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 86,
          paddingBottom: insets.bottom + spacing.xxl,
        }}
      >
        <View style={styles.gridBackdrop} pointerEvents="none">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <View key={`h-${index}`} style={[styles.gridH, { top: `${12 + index * 15}%` }]} />
          ))}
          {[0, 1, 2, 3, 4].map((index) => (
            <View key={`v-${index}`} style={[styles.gridV, { left: `${8 + index * 21}%` }]} />
          ))}
        </View>
        <View style={styles.glow} pointerEvents="none" />

        <View style={styles.content}>
          <View style={styles.hero}>
            <View style={styles.kickerRow}>
              <View style={styles.signal} />
              <AppText variant="detail" tone="accent" style={styles.kicker}>
                CAPVERSE ARCADE
              </AppText>
              <Badge label="PRÓXIMAMENTE" />
            </View>
            <View style={styles.heroTitleRow}>
              <AppText style={styles.heroTitle}>
                CAP{"\n"}DASH.
              </AppText>
              <Image
                source={caps[2]?.localImage ?? caps[0]!.localImage}
                style={styles.heroCap}
                contentFit="contain"
                accessibilityElementsHidden
              />
            </View>
            <AppText style={styles.heroTagline}>ESQUIVA. CORRE. COLECCIONA.</AppText>
            <AppText variant="body" style={styles.heroCopy}>
              Un endless runner de reflejos rápidos donde cada carrera desbloquea
              piezas de la colección. La identidad también se juega.
            </AppText>
          </View>

          <RunnerLane />

          <View style={styles.controls}>
            <View style={styles.control}>
              <View style={styles.controlKey}>
                <Ionicons name="hand-left-outline" size={16} color={colors.accent} />
              </View>
              <AppText variant="detail" style={styles.controlLabel}>
                TAP PARA SALTAR
              </AppText>
            </View>
            <View style={styles.control}>
              <View style={styles.controlKey}>
                <Ionicons name="swap-horizontal-outline" size={16} color={colors.accent} />
              </View>
              <AppText variant="detail" style={styles.controlLabel}>
                SWIPE PARA CAMBIAR CARRIL
              </AppText>
            </View>
            <View style={styles.control}>
              <View style={styles.controlKey}>
                <Ionicons name="flash-outline" size={16} color={colors.accent} />
              </View>
              <AppText variant="detail" style={styles.controlLabel}>
                DASH PARA ACELERAR
              </AppText>
            </View>
          </View>

          <View style={styles.roadmap}>
            <View style={styles.roadmapHead}>
              <AppText variant="detail" tone="accent" style={styles.sectionKicker}>
                HOJA DE RUTA
              </AppText>
              <AppText variant="detail" style={styles.sectionMeta}>
                01 / 03
              </AppText>
            </View>
            {phases.map((phase, index) => (
              <View key={phase.label} style={styles.phase}>
                <View style={[styles.phaseDot, phase.done && styles.phaseDotDone]}>
                  {phase.done ? <Ionicons name="checkmark" size={11} color={colors.ink} /> : null}
                </View>
                <View style={styles.flex}>
                  <View style={styles.phaseTitleRow}>
                    <AppText variant="bodyStrong">{phase.label}</AppText>
                    <AppText variant="detail" style={styles.sectionMeta}>
                      0{index + 1}
                    </AppText>
                  </View>
                  <AppText variant="small">{phase.detail}</AppText>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.rewards}>
            <View style={styles.rewardsIcon}>
              <Ionicons name="trophy-outline" size={22} color={colors.accent} />
            </View>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Recompensas de colección</AppText>
              <AppText variant="small">
                Skins, drops y variantes exclusivas para quienes corran más
                lejos. Sin pagos, sin atajos.
              </AppText>
            </View>
          </View>

          <View style={styles.actions}>
            <Button
              title="Volver al inicio"
              variant="secondary"
              icon="home-outline"
              onPress={() => {
                haptics.tap();
                router.replace("/");
              }}
              fullWidth
            />
            <PressableScale
              onPress={() => {
                haptics.tap();
                router.push("/catalogo");
              }}
              accessibilityLabel="Explorar la colección mientras llega CAP DASH"
              style={styles.link}
            >
              <AppText variant="label" tone="accent">
                Explorar la colección mientras llega ↗
              </AppText>
            </PressableScale>
          </View>

          <AppText variant="detail" style={styles.disclaimer}>
            CAP DASH ES UN CONCEPTO DE FASE 2. ESTA PANTALLA ES UNA VISTA PREVIA
            Y NO INCLUYE JUGABILIDAD.
          </AppText>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  flex: {
    flex: 1,
  },
  floatingBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  gridBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  gridH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(219,248,138,0.045)",
  },
  gridV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(219,248,138,0.035)",
  },
  glow: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(219,248,138,0.09)",
    top: -120,
    right: -100,
  },
  content: {
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    gap: spacing.lg,
  },
  hero: {
    gap: spacing.sm,
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  signal: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  kicker: {
    flex: 1,
    fontSize: 9,
    letterSpacing: 2,
  },
  heroTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroTitle: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 64,
    lineHeight: 56,
    letterSpacing: -3.4,
    color: colors.accent,
  },
  heroCap: {
    width: 150,
    height: 110,
    transform: [{ rotate: "-10deg" }],
  },
  heroTagline: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 12,
    letterSpacing: 3,
    color: colors.white,
  },
  heroCopy: {
    maxWidth: 360,
  },
  lane: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: "rgba(219,248,138,0.18)",
    backgroundColor: "rgba(5,5,5,0.72)",
    overflow: "hidden",
    justifyContent: "center",
  },
  laneGrid: {
    ...StyleSheet.absoluteFill,
  },
  laneLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(245,246,250,0.08)",
  },
  laneHorizon: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "50%",
    height: 1,
    backgroundColor: "rgba(219,248,138,0.16)",
  },
  trail: {
    position: "absolute",
    left: "16%",
    top: "58%",
    width: 90,
    height: 2,
    backgroundColor: colors.accent,
  },
  runner: {
    position: "absolute",
    left: "18%",
    top: "48%",
    alignItems: "center",
    justifyContent: "center",
  },
  runnerOrb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.white,
    shadowColor: colors.accent,
    shadowOpacity: 0.9,
    shadowRadius: 14,
  },
  runnerRing: {
    position: "absolute",
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.accentLine,
  },
  obstacle: {
    position: "absolute",
    top: "38%",
    alignItems: "center",
    gap: 5,
  },
  obstacleBar: {
    width: 10,
    height: 48,
    borderRadius: 4,
    backgroundColor: "rgba(219,248,138,0.35)",
    borderWidth: 1,
    borderColor: colors.accentLine,
  },
  laneFooter: {
    position: "absolute",
    bottom: spacing.sm,
    left: spacing.md,
    right: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  laneMeta: {
    fontSize: 7,
    letterSpacing: 1.3,
  },
  controls: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  control: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexGrow: 1,
  },
  controlKey: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.accentLine,
    alignItems: "center",
    justifyContent: "center",
  },
  controlLabel: {
    flex: 1,
    fontSize: 7,
    letterSpacing: 1,
  },
  roadmap: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  roadmapHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  sectionKicker: {
    fontSize: 8,
    letterSpacing: 1.8,
  },
  sectionMeta: {
    fontSize: 7,
    letterSpacing: 1.1,
  },
  phase: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  phaseDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  phaseDotDone: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  phaseTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  rewards: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.accentLine,
    backgroundColor: colors.accentSoft,
  },
  rewardsIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(5,5,5,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    gap: spacing.xs,
    alignItems: "center",
  },
  link: {
    minHeight: 44,
    justifyContent: "center",
  },
  disclaimer: {
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.9,
    textAlign: "center",
  },
});
