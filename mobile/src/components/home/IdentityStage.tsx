import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { router } from "expo-router";
import { colors, layout, motion, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { FloatingCap } from "@/components/welcome/FloatingCap";
import { caps } from "@/features/catalogue/caps";
import { haptics } from "@/lib/haptics";

export function IdentityStage() {
  const { width } = useWindowDimensions();
  const tilt = useSharedValue(0);
  const stageWidth = Math.min(width - layout.screenPadding * 2, layout.maxContent);

  const pan = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .onBegin(() => {
      runOnJS(haptics.select)();
    })
    .onUpdate((event) => {
      tilt.value = Math.max(-1, Math.min(1, event.translationX / 120));
    })
    .onEnd(() => {
      tilt.value = withSpring(0, motion.spring);
    });

  const stageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tilt.value * 14 },
      { rotateZ: `${tilt.value * 1.2}deg` },
    ],
  }));

  return (
    <View style={styles.wrapper}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.stage, stageStyle]} accessibilityLabel="Tres gorras CAPVERSE flotando, arrastra para inclinarlas">
          <View style={styles.ringOuter} />
          <View style={styles.ringInner} />
          <View style={styles.glow} />
          <AppText style={styles.watermark}>CV</AppText>
          <FloatingCap
            source={caps[2]?.localImage ?? caps[0]!.localImage}
            size={Math.min(196, stageWidth * 0.52)}
            bob={12}
            rotate={-11}
            duration={5100}
            style={styles.capLeft}
          />
          <FloatingCap
            source={caps[5]?.localImage ?? caps[0]!.localImage}
            size={Math.min(172, stageWidth * 0.46)}
            bob={9}
            rotate={10}
            duration={4700}
            style={styles.capRight}
          />
          <FloatingCap
            source={caps[3]?.localImage ?? caps[0]!.localImage}
            size={Math.min(132, stageWidth * 0.36)}
            bob={7}
            rotate={-4}
            duration={5600}
            style={styles.capBottom}
            opacity={0.82}
          />
          <View style={styles.dragHint}>
            <View style={styles.dragDot} />
            <AppText variant="detail" style={styles.dragText}>
              ARRASTRA
            </AppText>
          </View>
        </Animated.View>
      </GestureDetector>

      <View style={styles.copy}>
        <AppText variant="detail" tone="accent" style={styles.eyebrow}>
          IDENTIDAD CAPVERSE
        </AppText>
        <AppText variant="h1" style={styles.title}>
          LA CIUDAD ES{"\n"}TU PASARELA.
        </AppText>
        <AppText variant="body" style={styles.body}>
          Coronas estructuradas, perfiles bajos y viseras curvas. Encuentra la
          silueta que habla por ti antes de que digas una palabra.
        </AppText>
        <Button
          title="Leer editorial"
          variant="secondary"
          iconRight="arrow-forward"
          onPress={() => {
            haptics.tap();
            router.push("/editorial");
          }}
          style={styles.button}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing.xl,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
  },
  stage: {
    height: 360,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "#0A0C09",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  ringOuter: {
    position: "absolute",
    width: 360,
    height: 360,
    borderRadius: 180,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(219,248,138,0.12)",
  },
  ringInner: {
    position: "absolute",
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245,246,250,0.08)",
  },
  glow: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(219,248,138,0.06)",
  },
  watermark: {
    position: "absolute",
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 190,
    letterSpacing: -14,
    color: "rgba(245,246,250,0.03)",
  },
  capLeft: {
    position: "absolute",
    left: -20,
    top: 84,
  },
  capRight: {
    position: "absolute",
    right: -16,
    top: 52,
  },
  capBottom: {
    position: "absolute",
    left: "30%",
    bottom: -18,
  },
  dragHint: {
    position: "absolute",
    bottom: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  dragDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  dragText: {
    fontSize: 7,
    letterSpacing: 1.5,
    color: colors.muted,
  },
  copy: {
    paddingTop: spacing.xl,
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: 9,
    letterSpacing: 2.1,
  },
  title: {
    fontSize: 34,
    lineHeight: 33,
    letterSpacing: -1.4,
  },
  body: {
    maxWidth: 330,
  },
  button: {
    alignSelf: "flex-start",
    marginTop: spacing.xs,
  },
});
