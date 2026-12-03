import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, motion, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { useDesignStore } from "@/store/design-store";
import { haptics } from "@/lib/haptics";

export default function FittingRoomScreen() {
  const insets = useSafeAreaInsets();
  const { products } = useCatalogue();
  const designs = useDesignStore((state) => state.designs);
  const [capIndex, setCapIndex] = useState(0);
  const [designId, setDesignId] = useState<string | undefined>(undefined);
  const [stageWidth, setStageWidth] = useState(0);
  const activeDesign = designs.find((design) => design.id === designId);
  const cap = products[capIndex] ?? products[0];

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startScale = useSharedValue(1);

  const pan = Gesture.Pan()
    .activeOffsetX([-8, 8])
    .onBegin(() => {
      startX.value = translateX.value;
      startY.value = translateY.value;
      runOnJS(haptics.select)();
    })
    .onUpdate((event) => {
      const limitX = Math.max(50, stageWidth * 0.24);
      translateX.value = Math.max(-limitX, Math.min(limitX, startX.value + event.translationX));
      translateY.value = Math.max(-70, Math.min(90, startY.value + event.translationY));
    })
    .onEnd(() => {
      runOnJS(haptics.tap)();
    });

  const pinch = Gesture.Pinch()
    .onBegin(() => {
      startScale.value = scale.value;
    })
    .onUpdate((event) => {
      scale.value = Math.max(0.72, Math.min(1.5, startScale.value * event.scale));
    })
    .onEnd(() => {
      startScale.value = scale.value;
      runOnJS(haptics.tap)();
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      translateX.value = withSpring(0, motion.spring);
      translateY.value = withSpring(0, motion.spring);
      scale.value = withSpring(1, motion.spring);
      runOnJS(haptics.select)();
    });

  const gesture = Gesture.Simultaneous(pan, pinch, doubleTap);

  const capStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const fitLabel = useMemo(() => {
    if (!cap) return "Selecciona una silueta";
    return `${cap.nombre}${activeDesign ? ` · ${activeDesign.finishName}` : ""}`;
  }, [activeDesign, cap]);

  if (!cap) {
    return (
      <View style={styles.screen}>
        <TopBar back title="PROBADOR" showCart={false} />
        <EmptyState
          icon="scan-outline"
          title="Probador sin modelos"
          description="El catálogo no está disponible en este momento."
          actionLabel="Volver al inicio"
          onAction={() => router.replace("/")}
        />
      </View>
    );
  }

  const reset = () => {
    haptics.tap();
    translateX.value = withSpring(0, motion.spring);
    translateY.value = withSpring(0, motion.spring);
    scale.value = withSpring(1, motion.spring);
  };

  return (
    <View style={styles.screen}>
      <TopBar back title="PROBADOR" showCart={false} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
      >
        <View style={styles.head}>
          <View style={styles.kickerRow}>
            <View style={styles.signal} />
            <AppText variant="detail" tone="accent" style={styles.kicker}>
              FIT ROOM · FASE 1
            </AppText>
            <Badge label="TÁCTIL" tone="outline" />
          </View>
          <AppText style={styles.title}>PONLA{"\n"}A TU MEDIDA.</AppText>
          <AppText variant="small" style={styles.subtitle}>
            Ajusta encuadre, escala e inclinación con tus dedos. Doble toque
            para volver al centro.
          </AppText>
        </View>

        <View style={styles.stage} onLayout={(event) => setStageWidth(event.nativeEvent.layout.width)}>
          <LinearGradient
            colors={["#141A0F", "#0A0D08", "#050505"]}
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={styles.stageGlow} />
          <View pointerEvents="none" style={styles.stageRingOuter} />
          <View pointerEvents="none" style={styles.stageRingInner} />
          <View pointerEvents="none" style={styles.horizon} />

          <View pointerEvents="none" style={styles.mannequin}>
            <View style={styles.mannequinHead} />
            <View style={styles.earLeft} />
            <View style={styles.earRight} />
            <View style={styles.neck} />
            <View style={styles.shoulders}>
              <LinearGradient
                colors={["#1A1E17", "#0B0D0A"]}
                style={StyleSheet.absoluteFill}
              />
            </View>
            <View style={styles.collar} />
            <AppText style={styles.mannequinMark}>CV</AppText>
          </View>

          <GestureDetector gesture={gesture}>
            <Animated.View
              style={[styles.capLayer, capStyle]}
              accessible
              accessibilityLabel={`${fitLabel}. Arrastra para ajustar, pellizca para escalar.`}
            >
              <View style={styles.capTintWrap}>
                <Image
                  source={cap.localImage}
                  style={styles.capImage}
                  contentFit="contain"
                  transition={220}
                />
                {activeDesign ? (
                  <Image
                    source={cap.localImage}
                    style={[
                      styles.capImage,
                      styles.capTint,
                      {
                        opacity: activeDesign.finishId === "noir" ? 0 : 0.4,
                      },
                    ]}
                    contentFit="contain"
                    tintColor={activeDesign.finishHex}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                  />
                ) : null}
                {activeDesign?.embroidery ? (
                  <View style={styles.embroidery} pointerEvents="none">
                    <AppText
                      numberOfLines={1}
                      style={[styles.embroideryText, { color: activeDesign.embroideryColor }]}
                    >
                      {activeDesign.embroidery}
                    </AppText>
                  </View>
                ) : null}
                {activeDesign?.patch ? (
                  <View style={styles.patch} pointerEvents="none">
                    <AppText style={styles.patchText}>CV</AppText>
                  </View>
                ) : null}
              </View>
            </Animated.View>
          </GestureDetector>

          <View style={styles.stageTop} pointerEvents="none">
            <Badge label="EN VIVO" />
            <AppText variant="detail" style={styles.stageTopText}>
              AJUSTE TÁCTIL
            </AppText>
          </View>

          <View style={[styles.stageBottom, { paddingBottom: insets.bottom > 0 ? 0 : spacing.sm }]}>
            <View style={styles.stageHint}>
              <Ionicons name="move-outline" size={13} color={colors.accent} />
              <AppText variant="detail" style={styles.stageHintText}>
                ARRASTRA · PELLIZCA · DOBLE TOQUE
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.stageActions}>
          <PressableScale onPress={reset} accessibilityLabel="Centrar la gorra" style={styles.action}>
            <Ionicons name="scan-outline" size={16} color={colors.silver} />
            <AppText variant="detail" style={styles.actionText}>
              CENTRAR
            </AppText>
          </PressableScale>
          <PressableScale
            onPress={() => {
              haptics.tap();
              router.push(`/personalizar/${cap.slug}`);
            }}
            accessibilityLabel="Personalizar esta silueta"
            style={styles.action}
          >
            <Ionicons name="color-wand-outline" size={16} color={colors.accent} />
            <AppText variant="detail" tone="accent" style={styles.actionText}>
              PERSONALIZAR
            </AppText>
          </PressableScale>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText variant="label" tone="silver">
              ELIGE LA SILUETA
            </AppText>
            <AppText variant="detail" style={styles.sectionMeta}>
              {capIndex + 1}/{products.length}
            </AppText>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rail}
          >
            {products.map((item, index) => {
              const active = index === capIndex;
              return (
                <PressableScale
                  key={item.id}
                  onPress={() => {
                    haptics.select();
                    setCapIndex(index);
                    reset();
                  }}
                  accessibilityLabel={`Probar ${item.nombre}`}
                  accessibilityState={{ selected: active }}
                  style={[styles.railItem, active && styles.railItemActive]}
                >
                  <Image source={item.localImage} style={styles.railImage} contentFit="contain" />
                  <AppText
                    variant="detail"
                    numberOfLines={1}
                    style={[styles.railLabel, active && styles.railLabelActive]}
                  >
                    {item.nombre}
                  </AppText>
                </PressableScale>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText variant="label" tone="silver">
              APLICA UN DISEÑO
            </AppText>
            <PressableScale
              onPress={() => router.push("/mis-disenos")}
              accessibilityLabel="Abrir mis diseños"
            >
              <AppText variant="detail" tone="accent">
                MIS DISEÑOS ↗
              </AppText>
            </PressableScale>
          </View>
          {designs.length === 0 ? (
            <PressableScale
              onPress={() => router.push("/lab")}
              accessibilityLabel="Crear un diseño en el Custom Lab"
              style={styles.noDesigns}
            >
              <Ionicons name="color-wand-outline" size={17} color={colors.accent} />
              <AppText variant="small" style={styles.flex}>
                Aún no tienes diseños. Crea uno para verlo aquí.
              </AppText>
              <Ionicons name="arrow-forward" size={15} color={colors.accent} />
            </PressableScale>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.designRail}
            >
              <PressableScale
                onPress={() => {
                  haptics.select();
                  setDesignId(undefined);
                }}
                accessibilityLabel="Sin diseño aplicado"
                accessibilityState={{ selected: !designId }}
                style={[styles.designChip, !designId && styles.designChipActive]}
              >
                <View style={styles.designChipIcon}>
                  <Ionicons name="close" size={13} color={!designId ? colors.ink : colors.muted} />
                </View>
                <AppText
                  variant="detail"
                  style={[styles.designChipText, !designId && styles.designChipTextActive]}
                >
                  SIN DISEÑO
                </AppText>
              </PressableScale>
              {designs.slice(0, 6).map((design) => {
                const active = design.id === designId;
                return (
                  <PressableScale
                    key={design.id}
                    onPress={() => {
                      haptics.select();
                      setDesignId(design.id);
                      const index = products.findIndex((item) => item.slug === design.capSlug);
                      if (index >= 0) setCapIndex(index);
                    }}
                    accessibilityLabel={`Aplicar diseño ${design.capName} ${design.finishName}`}
                    accessibilityState={{ selected: active }}
                    style={[styles.designChip, active && styles.designChipActive]}
                  >
                    <View style={[styles.designDot, { backgroundColor: design.finishHex }]} />
                    <AppText
                      variant="detail"
                      numberOfLines={1}
                      style={[styles.designChipText, active && styles.designChipTextActive]}
                    >
                      {design.finishName.toLocaleUpperCase("es-CO")}
                    </AppText>
                  </PressableScale>
                );
              })}
            </ScrollView>
          )}
        </View>

        <View style={styles.fitSummary}>
          <View style={styles.flex}>
            <AppText variant="detail" style={styles.sectionMeta}>
              AJUSTE ACTUAL
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {fitLabel}
            </AppText>
          </View>
          <Button
            title="Ver ficha"
            size="sm"
            variant="secondary"
            iconRight="arrow-forward"
            onPress={() => router.push(`/producto/${cap.slug}`)}
          />
        </View>

        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={15} color={colors.muted} />
          <AppText variant="detail" style={styles.noteText}>
            EL PROBADOR DE FASE 1 ES UNA SIMULACIÓN TÁCTIL 2D. EL MANIQUÍ 3D
            COMPLETO LLEGA EN LA SIGUIENTE FASE.
          </AppText>
        </View>
      </ScrollView>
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
  content: {
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    paddingTop: spacing.sm,
    gap: spacing.lg,
  },
  head: {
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
    letterSpacing: 1.8,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 40,
    lineHeight: 38,
    letterSpacing: -2.1,
    color: colors.white,
  },
  subtitle: {
    maxWidth: 350,
  },
  stage: {
    height: 450,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
    alignItems: "center",
  },
  stageGlow: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(219,248,138,0.08)",
    top: 30,
  },
  stageRingOuter: {
    position: "absolute",
    width: 360,
    height: 360,
    borderRadius: 180,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(219,248,138,0.12)",
    top: 10,
  },
  stageRingInner: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245,246,250,0.08)",
    top: 70,
  },
  horizon: {
    position: "absolute",
    left: 24,
    right: 24,
    top: 330,
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(219,248,138,0.1)",
  },
  mannequin: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  mannequinHead: {
    position: "absolute",
    top: 92,
    width: 132,
    height: 158,
    borderRadius: 66,
    backgroundColor: "#191D16",
    borderWidth: 1,
    borderColor: "rgba(245,246,250,0.08)",
  },
  earLeft: {
    position: "absolute",
    top: 152,
    left: "50%",
    marginLeft: -74,
    width: 18,
    height: 38,
    borderRadius: 9,
    backgroundColor: "#161A13",
  },
  earRight: {
    position: "absolute",
    top: 152,
    right: "50%",
    marginRight: -74,
    width: 18,
    height: 38,
    borderRadius: 9,
    backgroundColor: "#161A13",
  },
  neck: {
    position: "absolute",
    top: 238,
    width: 58,
    height: 52,
    borderRadius: 18,
    backgroundColor: "#141812",
  },
  shoulders: {
    position: "absolute",
    top: 276,
    width: 310,
    height: 220,
    borderTopLeftRadius: 150,
    borderTopRightRadius: 150,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245,246,250,0.08)",
  },
  collar: {
    position: "absolute",
    top: 268,
    width: 96,
    height: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: "#0B0E09",
  },
  mannequinMark: {
    position: "absolute",
    top: 370,
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 60,
    letterSpacing: -4,
    color: "rgba(245,246,250,0.035)",
  },
  capLayer: {
    position: "absolute",
    top: 42,
    width: 250,
    height: 176,
  },
  capTintWrap: {
    flex: 1,
  },
  capImage: {
    ...StyleSheet.absoluteFill,
  },
  capTint: {
    opacity: 0.4,
  },
  embroidery: {
    position: "absolute",
    left: 30,
    right: 30,
    top: "36%",
    alignItems: "center",
  },
  embroideryText: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 19,
    letterSpacing: 1.2,
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowRadius: 6,
  },
  patch: {
    position: "absolute",
    right: 52,
    top: "58%",
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: "rgba(5,5,5,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  patchText: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 8,
    color: colors.accent,
    letterSpacing: -0.4,
  },
  stageTop: {
    position: "absolute",
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stageTopText: {
    fontSize: 7,
    letterSpacing: 1.1,
  },
  stageBottom: {
    position: "absolute",
    bottom: spacing.md,
    left: spacing.md,
    right: spacing.md,
    alignItems: "center",
  },
  stageHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(5,5,5,0.7)",
  },
  stageHintText: {
    fontSize: 7,
    letterSpacing: 1.2,
  },
  stageActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: -spacing.xs,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 42,
    paddingHorizontal: spacing.sm,
  },
  actionText: {
    fontSize: 8,
    letterSpacing: 1.1,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionMeta: {
    fontSize: 8,
    letterSpacing: 1.1,
  },
  rail: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  railItem: {
    width: 108,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
    padding: spacing.xs,
    gap: 4,
  },
  railItemActive: {
    borderColor: colors.accentLine,
    backgroundColor: colors.accentSoft,
  },
  railImage: {
    width: "100%",
    height: 66,
  },
  railLabel: {
    fontSize: 7,
    letterSpacing: 0.3,
    textTransform: "none",
    color: colors.muted,
  },
  railLabelActive: {
    color: colors.white,
  },
  designRail: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  designChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  designChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  designChipIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  designDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  designChipText: {
    fontSize: 8,
    letterSpacing: 0.8,
  },
  designChipTextActive: {
    color: colors.ink,
  },
  noDesigns: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.accentLine,
    backgroundColor: colors.accentSoft,
  },
  fitSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  noteText: {
    flex: 1,
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.8,
  },
});
