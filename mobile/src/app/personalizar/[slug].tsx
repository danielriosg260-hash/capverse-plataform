import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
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
import { Field } from "@/components/ui/Field";
import { DesignPreview } from "@/components/designs/DesignPreview";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCatalogue, useProduct } from "@/features/catalogue/CatalogueProvider";
import { hasConfirmedStock } from "@/features/catalogue/inventory";
import { finishes, embroideryColors, finishById } from "@/features/designs/palettes";
import { useDesignStore } from "@/store/design-store";
import { useCommerceStore } from "@/store/commerce-store";
import { useAppStore } from "@/store/app-store";
import { formatPrice } from "@/lib/format";
import { haptics } from "@/lib/haptics";

const suggestions = ["CV", "BOGOTÁ", "DROP 01", "NOIR", "IDENTITY"];

export default function CustomizerScreen() {
  const { slug, designId } = useLocalSearchParams<{ slug: string; designId?: string }>();
  const cap = useProduct(slug);
  const { products, source } = useCatalogue();
  const insets = useSafeAreaInsets();
  const saveDesign = useDesignStore((state) => state.saveDesign);
  const designs = useDesignStore((state) => state.designs);
  const addToCart = useCommerceStore((state) => state.addToCart);
  const showToast = useAppStore((state) => state.showToast);

  const baseCap = cap ?? products[0];
  const purchasableVariant = baseCap?.variantes.find((variant) => hasConfirmedStock(source, variant));
  const existing = designId ? designs.find((design) => design.id === designId) : undefined;

  const [finishId, setFinishId] = useState(existing?.finishId ?? "noir");
  const [embroidery, setEmbroidery] = useState(existing?.embroidery ?? "");
  const [embroideryColor, setEmbroideryColor] = useState(existing?.embroideryColor ?? colors.accent);
  const [patch, setPatch] = useState(existing?.patch ?? true);
  const hydrated = useRef(false);

  const finish = finishById(finishId);

  const rotateY = useSharedValue(0);
  const rotateX = useSharedValue(0);
  const startRotate = useSharedValue(0);
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);

  useEffect(() => {
    if (!existing || hydrated.current) return;
    hydrated.current = true;
    setFinishId(existing.finishId);
    setEmbroidery(existing.embroidery);
    setEmbroideryColor(existing.embroideryColor);
    setPatch(existing.patch);
  }, [existing]);

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onBegin(() => {
      startRotate.value = rotateY.value;
      runOnJS(haptics.select)();
    })
    .onUpdate((event) => {
      rotateY.value = Math.max(-18, Math.min(18, startRotate.value + event.translationX / 14));
      rotateX.value = Math.max(-10, Math.min(10, -event.translationY / 22));
    })
    .onEnd(() => {
      rotateY.value = withSpring(0, motion.spring);
      rotateX.value = withSpring(0, motion.spring);
    });

  const pinch = Gesture.Pinch()
    .onBegin(() => {
      startScale.value = scale.value;
    })
    .onUpdate((event) => {
      scale.value = Math.max(0.86, Math.min(1.16, startScale.value * event.scale));
    })
    .onEnd(() => {
      startScale.value = scale.value;
      runOnJS(haptics.select)();
    });

  const gesture = Gesture.Simultaneous(pan, pinch);

  const stageStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { rotateX: `${rotateX.value}deg` },
      { rotateY: `${rotateY.value}deg` },
      { scale: scale.value },
    ],
  }));

  if (!baseCap) {
    return (
      <View style={styles.screen}>
        <TopBar back title="CUSTOM LAB" />
        <EmptyState
          icon="color-wand-outline"
          title="Modelo no disponible"
          description="Vuelve al laboratorio y elige una silueta de la colección."
          actionLabel="Abrir Custom Lab"
          onAction={() => router.replace("/lab")}
        />
      </View>
    );
  }

  const reset = () => {
    haptics.tap();
    setFinishId("noir");
    setEmbroidery("");
    setEmbroideryColor(colors.accent);
    setPatch(true);
    rotateY.value = 0;
    rotateX.value = 0;
    scale.value = 1;
    showToast("Diseño reiniciado");
  };

  const save = () => {
    const id = saveDesign(
      {
        capSlug: baseCap.slug,
        capName: baseCap.nombre,
        finishId: finish.id,
        finishName: finish.name,
        finishHex: finish.hex,
        embroidery: embroidery.trim(),
        embroideryColor,
        patch,
      },
      existing?.id,
    );
    haptics.success();
    showToast(existing ? "Diseño actualizado" : "Diseño guardado en este dispositivo");
    router.push({ pathname: "/mis-disenos", params: { highlight: id } });
  };

  return (
    <View style={styles.screen}>
      <TopBar back title={existing ? "EDITAR DISEÑO" : "CUSTOM LAB"} showCart={false} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={insets.top + 20}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.head}>
            <View style={styles.kickerRow}>
              <View style={styles.signal} />
              <AppText variant="detail" tone="accent" style={styles.kicker}>
                {baseCap.nombre.toLocaleUpperCase("es-CO")}
              </AppText>
              <Badge label={existing ? "EDITANDO" : "NUEVO"} tone="outline" />
            </View>
            <AppText style={styles.title}>FIRMA TU{"\n"}SILUETA.</AppText>
            <AppText variant="small" style={styles.subtitle}>
              Arrastra para girar, pellizca para acercar. Cada cambio se refleja
              en tiempo real.
            </AppText>
          </View>

          <GestureDetector gesture={gesture}>
            <Animated.View
              style={[styles.stage, stageStyle]}
              accessible
              accessibilityLabel={`Vista previa de ${baseCap.nombre}, acabado ${finish.name}${embroidery ? `, bordado ${embroidery}` : ""}`}
            >
              <DesignPreview
                cap={baseCap}
                height={300}
                finishHex={finish.hex}
                tintOpacity={finish.tintOpacity}
                embroidery={embroidery}
                embroideryColor={embroideryColor}
                patch={patch}
              />
              <View style={styles.stageHint} pointerEvents="none">
                <Ionicons name="move-outline" size={13} color={colors.muted} />
                <AppText variant="detail" style={styles.stageHintText}>
                  GIRA · ACERCA
                </AppText>
              </View>
            </Animated.View>
          </GestureDetector>

          <View style={styles.stageActions}>
            <PressableScale
              onPress={reset}
              accessibilityLabel="Reiniciar personalización"
              style={styles.stageAction}
            >
              <Ionicons name="refresh-outline" size={16} color={colors.silver} />
              <AppText variant="detail" style={styles.stageActionText}>
                REINICIAR
              </AppText>
            </PressableScale>
            <View style={styles.summaryChip}>
              <View style={[styles.summaryDot, { backgroundColor: finish.hex }]} />
              <AppText variant="detail" style={styles.summaryText}>
                {finish.name.toLocaleUpperCase("es-CO")}
                {patch ? " · PATCH" : ""}
              </AppText>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <AppText variant="label" tone="silver">
                01 · ACABADO
              </AppText>
              <AppText variant="detail" style={styles.sectionMeta}>
                {finish.name}
              </AppText>
            </View>
            <View style={styles.finishes}>
              {finishes.map((item) => {
                const active = item.id === finishId;
                return (
                  <PressableScale
                    key={item.id}
                    onPress={() => {
                      haptics.select();
                      setFinishId(item.id);
                    }}
                    accessibilityLabel={`Acabado ${item.name}`}
                    accessibilityState={{ selected: active }}
                    style={[styles.finish, active && styles.finishActive]}
                  >
                    <View style={[styles.finishSwatch, { backgroundColor: item.hex }]}>
                      {active ? (
                        <Ionicons
                          name="checkmark"
                          size={14}
                          color={item.id === "lima" || item.id === "plata" ? colors.ink : colors.white}
                        />
                      ) : null}
                    </View>
                    <AppText
                      variant="detail"
                      numberOfLines={1}
                      style={[styles.finishLabel, active && styles.finishLabelActive]}
                    >
                      {item.name}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <AppText variant="label" tone="silver">
                02 · BORDADO
              </AppText>
              <AppText variant="detail" style={styles.sectionMeta}>
                {embroidery.trim().length}/12
              </AppText>
            </View>
            <Field
              label="Texto frontal"
              value={embroidery}
              onChangeText={(value) => setEmbroidery(value.slice(0, 12))}
              placeholder="Tu firma"
              maxLength={12}
              autoCapitalize="characters"
              returnKeyType="done"
              hint="Se muestra centrado en la corona. Máximo 12 caracteres."
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.suggestions}
              keyboardShouldPersistTaps="handled"
            >
              {suggestions.map((item) => (
                <PressableScale
                  key={item}
                  onPress={() => {
                    haptics.select();
                    setEmbroidery(item);
                  }}
                  accessibilityLabel={`Usar bordado ${item}`}
                  style={[styles.suggestion, embroidery === item && styles.suggestionActive]}
                >
                  <AppText
                    variant="detail"
                    style={[styles.suggestionText, embroidery === item && styles.suggestionTextActive]}
                  >
                    {item}
                  </AppText>
                </PressableScale>
              ))}
            </ScrollView>
            <View style={styles.colorRow}>
              <AppText variant="detail" style={styles.colorLabel}>
                HILO
              </AppText>
              {embroideryColors.map((item) => {
                const active = item.hex === embroideryColor;
                return (
                  <PressableScale
                    key={item.hex}
                    onPress={() => {
                      haptics.select();
                      setEmbroideryColor(item.hex);
                    }}
                    accessibilityLabel={`Hilo ${item.name}`}
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.thread,
                      { backgroundColor: item.hex },
                      active && styles.threadActive,
                    ]}
                  >
                    {active ? (
                      <Ionicons
                        name="checkmark"
                        size={12}
                        color={item.name === "Lima" || item.name === "Blanco" ? colors.ink : colors.white}
                      />
                    ) : null}
                  </PressableScale>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <AppText variant="label" tone="silver">
              03 · DETALLE
            </AppText>
            <View style={styles.patchRow}>
              <View style={styles.patchIcon}>
                <AppText style={styles.patchIconText}>CV</AppText>
              </View>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">Parche lateral</AppText>
                <AppText variant="small">Emblema circular en el lateral derecho.</AppText>
              </View>
              <Switch
                value={patch}
                onValueChange={(value) => {
                  setPatch(value);
                  haptics.select();
                }}
                trackColor={{ false: "#2B2F29", true: colors.accent }}
                thumbColor={colors.white}
                ios_backgroundColor="#2B2F29"
                accessibilityLabel="Activar parche lateral"
              />
            </View>
          </View>

          <View style={styles.summary}>
            <View style={styles.summaryHead}>
              <AppText variant="detail" style={styles.sectionMeta}>
                RESUMEN DEL DISEÑO
              </AppText>
              <AppText variant="detail" style={styles.sectionMeta}>
                BASE · {formatPrice(baseCap.precio)}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText variant="small">Silueta</AppText>
              <AppText variant="small" style={styles.summaryValue}>
                {baseCap.silueta}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText variant="small">Acabado</AppText>
              <AppText variant="small" style={styles.summaryValue}>
                {finish.name}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText variant="small">Bordado</AppText>
              <AppText variant="small" style={styles.summaryValue}>
                {embroidery.trim() ? `“${embroidery.trim()}”` : "Sin texto"}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText variant="small">Parche</AppText>
              <AppText variant="small" style={styles.summaryValue}>
                {patch ? "Sí" : "No"}
              </AppText>
            </View>
          </View>

          <View style={styles.actions}>
            <Button
              title={existing ? "Guardar cambios" : "Guardar diseño"}
              icon="bookmark-outline"
              onPress={save}
              fullWidth
            />
            <Button
              title={
                purchasableVariant
                  ? "Añadir la base a la bolsa"
                  : source === "remote"
                    ? "Sin stock disponible"
                    : "Inventario sin confirmar"
              }
              variant="secondary"
              icon={purchasableVariant ? "bag-add-outline" : "close-circle-outline"}
              disabled={!purchasableVariant}
              onPress={() => {
                if (!purchasableVariant || !hasConfirmedStock(source, purchasableVariant)) return;
                addToCart(purchasableVariant.id);
                haptics.success();
                showToast("Base añadida a la bolsa. El diseño queda guardado aparte.");
              }}
              fullWidth
            />
            <AppText variant="detail" style={styles.disclaimer}>
              EL DISEÑO SE GUARDA LOCALMENTE. LA PRODUCCIÓN DEL BORDADO SE
              CONFIRMA EN LA FASE 2.
            </AppText>
          </View>

          <View style={{ height: insets.bottom + spacing.xl }} />
        </ScrollView>
      </KeyboardAvoidingView>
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
    gap: spacing.xs,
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
    letterSpacing: 1.6,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 38,
    lineHeight: 36,
    letterSpacing: -2,
    color: colors.white,
  },
  subtitle: {
    maxWidth: 340,
  },
  stage: {
    borderRadius: radii.lg,
  },
  stageHint: {
    position: "absolute",
    bottom: spacing.sm,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: "rgba(5,5,5,0.7)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  stageHintText: {
    fontSize: 7,
    letterSpacing: 1.2,
  },
  stageActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: -spacing.sm,
  },
  stageAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 42,
    paddingHorizontal: spacing.sm,
  },
  stageActionText: {
    fontSize: 8,
    letterSpacing: 1.1,
  },
  summaryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  summaryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  summaryText: {
    fontSize: 8,
    letterSpacing: 0.8,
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
  finishes: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  finish: {
    alignItems: "center",
    gap: 5,
    width: 70,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.transparent,
  },
  finishActive: {
    borderColor: colors.accentLine,
    backgroundColor: colors.accentSoft,
  },
  finishSwatch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  finishLabel: {
    fontSize: 8,
    letterSpacing: 0.4,
    textTransform: "none",
    color: colors.muted,
  },
  finishLabelActive: {
    color: colors.white,
  },
  suggestions: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  suggestion: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  suggestionText: {
    fontSize: 9,
    letterSpacing: 0.6,
    textTransform: "none",
  },
  suggestionTextActive: {
    color: colors.ink,
  },
  colorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  colorLabel: {
    fontSize: 8,
    letterSpacing: 1.2,
    marginRight: 2,
  },
  thread: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  threadActive: {
    borderWidth: 2,
    borderColor: colors.white,
  },
  patchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  patchIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: "rgba(5,5,5,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  patchIconText: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 11,
    color: colors.accent,
    letterSpacing: -0.5,
  },
  summary: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
    gap: 2,
  },
  summaryHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  summaryValue: {
    flex: 1,
    textAlign: "right",
    color: colors.white,
  },
  actions: {
    gap: spacing.xs,
  },
  disclaimer: {
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.8,
    textAlign: "center",
    marginTop: spacing.xs,
  },
});
