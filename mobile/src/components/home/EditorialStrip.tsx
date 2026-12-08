import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { colors, layout, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { PressableScale } from "@/components/ui/PressableScale";
import { haptics } from "@/lib/haptics";
import stitch from "../../../assets/images/stitch-detail.webp";

export function EditorialStrip() {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - layout.screenPadding * 2, layout.maxContent);

  return (
    <View style={styles.wrapper}>
      <PressableScale
        onPress={() => {
          haptics.tap();
          router.push("/editorial");
        }}
        accessibilityLabel="Leer el editorial Del trazo a la realidad"
        style={[styles.card, { width: cardWidth }]}
      >
        <Image
          source={stitch}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={320}
          accessibilityLabel="Detalle macro de costuras y bordado de una gorra CAPVERSE"
        />
        <LinearGradient
          colors={["rgba(5,5,5,0.15)", "rgba(5,5,5,0.62)", "#050505"]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.content}>
          <Badge label="EDITORIAL 01" tone="outline" />
          <AppText style={styles.title}>
            DEL TRAZO{"\n"}A LA REALIDAD.
          </AppText>
          <View style={styles.bottomRow}>
            <AppText variant="small" style={styles.copy}>
              Seis siluetas. Doce trazos. Una obsesión por el detalle.
            </AppText>
            <View style={styles.arrow}>
              <AppText variant="label" style={styles.arrowText}>
                ↗
              </AppText>
            </View>
          </View>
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
    height: 300,
    borderRadius: radii.xl,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    justifyContent: "flex-end",
  },
  content: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 30,
    lineHeight: 29,
    letterSpacing: -1.3,
    color: colors.white,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  copy: {
    flex: 1,
    maxWidth: 230,
    fontSize: 12,
    lineHeight: 17,
  },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: {
    color: colors.ink,
    fontSize: 15,
    letterSpacing: 0,
  },
});
