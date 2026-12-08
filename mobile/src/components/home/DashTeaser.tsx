import { StyleSheet, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { PressableScale } from "@/components/ui/PressableScale";
import { FloatingCap } from "@/components/welcome/FloatingCap";
import { caps } from "@/features/catalogue/caps";
import { haptics } from "@/lib/haptics";

export function DashTeaser() {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - layout.screenPadding * 2, layout.maxContent);

  return (
    <View style={styles.wrapper}>
      <PressableScale
        onPress={() => {
          haptics.tap();
          router.push("/cap-dash");
        }}
        accessibilityLabel="Ver el avance de CAP DASH, próximamente"
        style={[styles.card, { width: cardWidth }]}
      >
        <LinearGradient
          colors={["#161C0E", "#0A0D07", "#050505"]}
          locations={[0, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.glow} />
        <View style={styles.gridLineOne} />
        <View style={styles.gridLineTwo} />
        <View style={styles.gridLineThree} />

        <View style={styles.topRow}>
          <AppText variant="detail" tone="accent" style={styles.kicker}>
            CAPVERSE ARCADE
          </AppText>
          <Badge label="PRÓXIMAMENTE" tone="outline" />
        </View>

        <View style={styles.body}>
          <View style={styles.copy}>
            <AppText style={styles.title}>CAP{"\n"}DASH.</AppText>
            <AppText variant="small" style={styles.description}>
              Esquiva, corre y colecciona. El juego de reflejos de CAPVERSE
              llega en la siguiente fase.
            </AppText>
          </View>

          <View style={styles.preview}>
            <View style={styles.previewTop}>
              <AppText variant="detail" style={styles.previewLabel}>
                FASE 01
              </AppText>
              <View style={styles.previewLive}>
                <View style={styles.previewDot} />
                <AppText variant="detail" style={styles.previewLabel}>
                  CONCEPTO
                </AppText>
              </View>
            </View>
            <View style={styles.lane}>
              <View style={styles.laneLine} />
              <View style={[styles.laneLine, styles.laneLine2]} />
              <View style={[styles.laneLine, styles.laneLine3]} />
              <View style={styles.runner} />
              <View style={styles.trailOne} />
              <View style={styles.trailTwo} />
              <FloatingCap
                source={caps[2]?.localImage ?? caps[0]!.localImage}
                size={92}
                bob={5}
                rotate={-6}
                duration={3200}
                style={styles.previewCap}
              />
            </View>
            <View style={styles.previewFooter}>
              <AppText variant="detail" style={styles.previewMeta}>
                TAP · DASH · DODGE
              </AppText>
              <Ionicons name="arrow-forward" size={13} color={colors.accent} />
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.footerLine} />
          <AppText variant="detail" style={styles.footerText}>
            VER CONCEPTO
          </AppText>
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.xl,
    alignItems: "center",
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.accentLine,
    overflow: "hidden",
    padding: spacing.lg,
    gap: spacing.lg,
  },
  glow: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(219,248,138,0.09)",
    top: -90,
    right: -80,
  },
  gridLineOne: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 80,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(219,248,138,0.07)",
  },
  gridLineTwo: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 210,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(219,248,138,0.05)",
  },
  gridLineThree: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 330,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(219,248,138,0.04)",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  kicker: {
    fontSize: 8,
    letterSpacing: 2,
  },
  body: {
    gap: spacing.lg,
  },
  copy: {
    gap: spacing.sm,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 44,
    lineHeight: 40,
    letterSpacing: -2.2,
    color: colors.accent,
  },
  description: {
    maxWidth: 300,
    fontSize: 12,
    lineHeight: 18,
  },
  preview: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "rgba(219,248,138,0.16)",
    backgroundColor: "rgba(5,5,5,0.72)",
    padding: spacing.sm,
    gap: spacing.sm,
  },
  previewTop: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  previewLabel: {
    fontSize: 7,
    letterSpacing: 1.4,
    color: colors.muted,
  },
  previewLive: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  previewDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  lane: {
    height: 106,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
    overflow: "hidden",
    justifyContent: "center",
  },
  laneLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: "30%",
    width: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(245,246,250,0.1)",
  },
  laneLine2: {
    left: "50%",
  },
  laneLine3: {
    left: "70%",
  },
  runner: {
    position: "absolute",
    left: "48%",
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.white,
    shadowColor: colors.accent,
    shadowOpacity: 0.9,
    shadowRadius: 10,
  },
  trailOne: {
    position: "absolute",
    left: "48%",
    top: "58%",
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(219,248,138,0.55)",
  },
  trailTwo: {
    position: "absolute",
    left: "49%",
    top: "70%",
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(219,248,138,0.3)",
  },
  previewCap: {
    position: "absolute",
    right: 8,
    bottom: -10,
  },
  previewFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  previewMeta: {
    fontSize: 7,
    letterSpacing: 1.4,
    color: colors.silver,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  footerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.accentLine,
  },
  footerText: {
    fontSize: 8,
    letterSpacing: 1.6,
    color: colors.accent,
  },
});
