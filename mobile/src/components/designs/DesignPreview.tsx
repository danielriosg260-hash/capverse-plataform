import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import type { Cap } from "@/types/cap";

interface Props {
  cap: Cap;
  height?: number;
  finishHex?: string;
  tintOpacity?: number;
  embroidery?: string;
  embroideryColor?: string;
  patch?: boolean;
  compact?: boolean;
}

export function DesignPreview({
  cap,
  height = 210,
  finishHex = "#050505",
  tintOpacity = 0,
  embroidery = "",
  embroideryColor = colors.accent,
  patch = false,
  compact = false,
}: Props) {
  return (
    <View style={[styles.preview, { height }]}>
      <LinearGradient
        colors={["#171B13", "#0B0D0A", "#050505"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.glow} />
      <Image
        source={cap.localImage}
        style={[StyleSheet.absoluteFill, styles.image]}
        contentFit="contain"
        transition={220}
        accessible
        accessibilityLabel={`Vista previa de ${cap.nombre}`}
      />
      {tintOpacity > 0 ? (
        <Image
          source={cap.localImage}
          style={[StyleSheet.absoluteFill, styles.image, { opacity: tintOpacity }]}
          contentFit="contain"
          tintColor={finishHex}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      ) : null}
      {embroidery.trim() ? (
        <View style={styles.embroidery} pointerEvents="none">
          <AppText
            numberOfLines={1}
            style={[
              styles.embroideryText,
              {
                color: embroideryColor,
                fontSize: Math.max(10, Math.min(22, height * 0.072)),
              },
            ]}
          >
            {embroidery}
          </AppText>
        </View>
      ) : null}
      {patch ? (
        <View style={[styles.patch, compact && styles.patchCompact]} pointerEvents="none">
          <AppText style={styles.patchText}>CV</AppText>
        </View>
      ) : null}
      <View style={styles.floor} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    borderRadius: radii.lg,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.black,
  },
  image: {
    margin: spacing.sm,
  },
  glow: {
    position: "absolute",
    alignSelf: "center",
    top: "26%",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(219,248,138,0.07)",
  },
  embroidery: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    paddingBottom: 8,
  },
  embroideryText: {
    fontFamily: "ArchivoBlack_400Regular",
    letterSpacing: 1.4,
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.55)",
    textShadowRadius: 8,
  },
  patch: {
    position: "absolute",
    right: "17%",
    top: "51%",
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: "rgba(5,5,5,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  patchCompact: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  patchText: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 8,
    letterSpacing: -0.4,
    color: colors.accent,
  },
  floor: {
    position: "absolute",
    bottom: 0,
    left: "18%",
    right: "18%",
    height: 1,
    backgroundColor: "rgba(219,248,138,0.14)",
  },
});
