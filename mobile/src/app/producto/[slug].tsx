import { useMemo, useState } from "react";
import {
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radii, shadow, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCatalogue, useProduct } from "@/features/catalogue/CatalogueProvider";
import { hasConfirmedStock } from "@/features/catalogue/inventory";
import { formatPrice } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import { useCommerceStore } from "@/store/commerce-store";
import { useAppStore } from "@/store/app-store";

const details = (values: { label: string; value: string }[]) => values;

export default function ProductScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const cap = useProduct(slug);
  const { source, loading, refresh } = useCatalogue();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollY = useSharedValue(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const addToCart = useCommerceStore((state) => state.addToCart);
  const favorite = useCommerceStore((state) => (cap ? state.favorites.includes(cap.id) : false));
  const toggleFavorite = useCommerceStore((state) => state.toggleFavorite);
  const showToast = useAppStore((state) => state.showToast);

  const selected = useMemo(
    () => cap?.variantes.find((variant) => variant.id === selectedId) ?? cap?.variantes[0],
    [cap, selectedId],
  );

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const stageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [0, 380], [0, 96], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [-120, 0], [1.14, 1], Extrapolation.CLAMP) },
    ],
  }));

  const headerFade = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 220], [1, 0.35], Extrapolation.CLAMP),
  }));

  if (!cap) {
    return (
      <View style={styles.screen}>
        <TopBar back title="PRODUCTO" />
        <EmptyState
          icon="help-circle-outline"
          title="Silueta no encontrada"
          description="Puede que esta pieza ya no esté en la selección actual."
          actionLabel="Volver al catálogo"
          onAction={() => router.replace("/catalogo")}
        />
      </View>
    );
  }

  const available = hasConfirmedStock(source, selected);
  const lowStock = available && selected?.stock !== undefined && selected.stock < 4;
  const stockStatus =
    source !== "remote"
      ? "SIN CONFIRMAR"
      : available
        ? "DISPONIBLE"
        : selected?.stock === 0
          ? "AGOTADO"
          : "NO DISPONIBLE";
  const stageHeight = Math.min(width * 0.92, 420);

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.floatingBar, headerFade]}>
        <TopBar back floating showCart />
      </Animated.View>

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 132 }]}
        contentInsetAdjustmentBehavior="never"
      >
        <View style={[styles.stage, { height: stageHeight }]}>
          <Animated.View style={[StyleSheet.absoluteFill, stageStyle]}>
            <LinearGradient
              colors={["#1A1F15", "#0C0F0A", "#050505"]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.stageGlow} />
            <View style={styles.stageRing} />
            <Image
              source={selected?.localImage ?? cap.localImage}
              style={styles.stageImage}
              contentFit="contain"
              transition={300}
              priority="high"
              accessibilityLabel={`${cap.nombre}, ${selected?.nombre ?? cap.colores.length + " variantes"}`}
            />
          </Animated.View>
          <LinearGradient
            colors={["transparent", "rgba(5,5,5,0.2)", colors.ink]}
            locations={[0.62, 0.86, 1]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <View style={styles.stageTop}>
            <Badge label={stockStatus} tone={available ? "accent" : "muted"} />
            <Badge label={cap.edicion} tone="outline" />
          </View>
          <View style={styles.stageBottom}>
            <AppText variant="detail" tone="accent" style={styles.stageKicker}>
              {cap.fraseEditorial.toLocaleUpperCase("es-CO")}
            </AppText>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <AppText variant="detail" style={styles.silhouette}>
                {cap.silueta.toLocaleUpperCase("es-CO")}
              </AppText>
              <AppText style={styles.title}>{cap.nombre}</AppText>
            </View>
            <PressableScale
              onPress={() => {
                const added = toggleFavorite(cap.id);
                haptics.select();
                showToast(
                  added ? `${cap.nombre} guardada en favoritos` : `${cap.nombre} fuera de favoritos`,
                );
              }}
              accessibilityLabel={favorite ? "Quitar de favoritos" : "Guardar en favoritos"}
              accessibilityState={{ selected: favorite }}
              style={[styles.favorite, favorite && styles.favoriteActive]}
            >
              <Ionicons
                name={favorite ? "heart" : "heart-outline"}
                size={21}
                color={favorite ? colors.ink : colors.white}
              />
            </PressableScale>
          </View>

          <View style={styles.priceRow}>
            <AppText style={styles.price}>{formatPrice(selected?.unitPriceCop ?? cap.precio)}</AppText>
            <AppText variant="detail" style={styles.currency}>
              COP · IVA INCLUIDO
            </AppText>
          </View>

          <AppText variant="body" style={styles.description}>
            {cap.descripcion}
          </AppText>

          <View style={styles.divider} />

          <View style={styles.variantHead}>
            <AppText variant="label" tone="silver">
              COLOR · {selected?.nombre ?? "Selecciona"}
            </AppText>
            <AppText variant="detail" style={styles.variantCount}>
              {cap.variantes.length} VARIANTES
            </AppText>
          </View>
          <View style={styles.swatches}>
            {cap.variantes.map((variant) => {
              const active = variant.id === selected?.id;
              const purchasable = hasConfirmedStock(source, variant);
              const outOfStock = source === "remote" && variant.stock === 0;
              return (
                <PressableScale
                  key={variant.id}
                  onPress={() => {
                    haptics.select();
                    setSelectedId(variant.id);
                  }}
                  accessibilityLabel={`${variant.nombre}${outOfStock ? ", agotada" : !purchasable ? ", disponibilidad sin confirmar" : ""}`}
                  accessibilityState={{ selected: active }}
                  style={[styles.swatch, active && styles.swatchActive, !purchasable && !active && styles.swatchDisabled]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: variant.hex }]} />
                  <AppText
                    variant="detail"
                    numberOfLines={1}
                    style={[styles.swatchText, active && styles.swatchTextActive]}
                  >
                    {variant.nombre}
                  </AppText>
                  {active ? <Ionicons name="checkmark" size={13} color={colors.ink} /> : null}
                </PressableScale>
              );
            })}
          </View>

          {lowStock ? (
            <View style={styles.stockNote}>
              <Ionicons name="flash-outline" size={14} color={colors.warning} />
              <AppText variant="small" tone="warning">
                Solo quedan {selected?.stock} unidades de esta variante.
              </AppText>
            </View>
          ) : null}
          {source === "remote" && selected?.stock === 0 ? (
            <View style={styles.stockNote}>
              <Ionicons name="close-circle-outline" size={14} color={colors.warning} />
              <AppText variant="small" tone="warning">
                Esta variante no tiene unidades disponibles.
              </AppText>
            </View>
          ) : null}
          {source !== "remote" ? (
            <View style={styles.stockNote}>
              <Ionicons name="cloud-offline-outline" size={14} color={colors.warning} />
              <AppText variant="small" tone="warning">
                La disponibilidad debe confirmarse en Supabase antes de comprar.
              </AppText>
            </View>
          ) : null}
          {source !== "remote" && !loading ? (
            <PressableScale
              onPress={() => void refresh()}
              accessibilityLabel="Reintentar consulta de inventario"
              style={styles.retry}
            >
              <Ionicons name="refresh-outline" size={14} color={colors.accent} />
              <AppText variant="detail" tone="accent">
                REINTENTAR CONSULTA
              </AppText>
            </PressableScale>
          ) : null}

          <View style={styles.customCard}>
            <View style={styles.customIcon}>
              <Ionicons name="color-wand" size={19} color={colors.accent} />
            </View>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Hazla tuya en el Custom Lab</AppText>
              <AppText variant="small">
                Acabado, bordado y parche. Tu firma sobre esta silueta.
              </AppText>
            </View>
            <PressableScale
              onPress={() => {
                haptics.tap();
                router.push(`/personalizar/${cap.slug}`);
              }}
              accessibilityLabel={`Personalizar ${cap.nombre}`}
              style={styles.customArrow}
            >
              <Ionicons name="arrow-forward" size={16} color={colors.ink} />
            </PressableScale>
          </View>

          <View style={styles.section}>
            <AppText variant="detail" style={styles.sectionKicker}>
              LA FICHA
            </AppText>
            {details([
              { label: "Silueta", value: cap.silueta },
              { label: "Edición", value: cap.edicion },
              { label: "Colección", value: cap.coleccion ?? "Drop 01" },
              { label: "Talla", value: "Única · ajustable trasera" },
              { label: "Origen", value: "Bogotá, Colombia" },
            ]).map((row, index, list) => (
              <View
                key={row.label}
                style={[styles.detailRow, index === list.length - 1 && styles.detailRowLast]}
              >
                <AppText variant="small" style={styles.detailLabel}>
                  {row.label}
                </AppText>
                <AppText variant="small" style={styles.detailValue}>
                  {row.value}
                </AppText>
              </View>
            ))}
          </View>

          <View style={styles.note}>
            <Ionicons name="leaf-outline" size={15} color={colors.accent} />
            <AppText variant="detail" style={styles.noteText}>
              {source === "remote"
                ? "DISPONIBILIDAD CONFIRMADA CONTRA EL INVENTARIO REMOTO DE CAPVERSE."
                : "CATÁLOGO LOCAL SOLO PARA EXPLORAR. INVENTARIO Y COMPRA NO CONFIRMADOS."}
            </AppText>
          </View>
        </View>
      </Animated.ScrollView>

      <View style={[styles.actionBar, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        <View style={styles.actionInner}>
          <View style={styles.flex}>
            <AppText variant="detail" style={styles.actionLabel}>
              {selected?.nombre ?? "VARIANTE"}
            </AppText>
            <AppText style={styles.actionPrice}>
              {formatPrice(selected?.unitPriceCop ?? cap.precio)}
            </AppText>
          </View>
          <Button
            title={available ? "Añadir a la bolsa" : stockStatus}
            icon={available ? "bag-add-outline" : "close-circle-outline"}
            disabled={!available}
            onPress={() => {
              if (!selected || !hasConfirmedStock(source, selected)) return;
              addToCart(selected.id);
              haptics.success();
              showToast(`${cap.nombre} · ${selected.nombre} añadida a la bolsa`);
            }}
          />
        </View>
      </View>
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
    zIndex: 30,
  },
  content: {
    paddingBottom: 0,
  },
  stage: {
    overflow: "hidden",
    justifyContent: "center",
    backgroundColor: colors.black,
  },
  stageGlow: {
    position: "absolute",
    alignSelf: "center",
    top: "18%",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(219,248,138,0.09)",
  },
  stageRing: {
    position: "absolute",
    alignSelf: "center",
    top: "14%",
    width: 300,
    height: 300,
    borderRadius: 150,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(219,248,138,0.14)",
  },
  stageImage: {
    ...StyleSheet.absoluteFill,
    margin: spacing.lg,
  },
  stageTop: {
    position: "absolute",
    top: 96,
    left: layout.screenPadding,
    right: layout.screenPadding,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
    zIndex: 3,
  },
  stageBottom: {
    position: "absolute",
    bottom: spacing.lg,
    left: layout.screenPadding,
    right: layout.screenPadding,
  },
  stageKicker: {
    fontSize: 9,
    letterSpacing: 2.2,
  },
  body: {
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  titleCopy: {
    flex: 1,
    gap: 3,
  },
  silhouette: {
    fontSize: 8,
    letterSpacing: 1.4,
    color: colors.muted,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 34,
    lineHeight: 33,
    letterSpacing: -1.7,
    color: colors.white,
  },
  favorite: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  favoriteActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.xs,
    marginTop: 2,
  },
  price: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 25,
    letterSpacing: -0.6,
    color: colors.accent,
  },
  currency: {
    fontSize: 7,
    letterSpacing: 1.2,
  },
  description: {
    maxWidth: 420,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
    marginVertical: spacing.sm,
  },
  variantHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  variantCount: {
    fontSize: 7,
    letterSpacing: 1.2,
  },
  swatches: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  swatch: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: 46,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  swatchActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  swatchDisabled: {
    opacity: 0.4,
  },
  swatchDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245,246,250,0.35)",
  },
  swatchText: {
    fontSize: 9,
    letterSpacing: 0.3,
    textTransform: "none",
    color: colors.silver,
  },
  swatchTextActive: {
    color: colors.ink,
  },
  stockNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 2,
  },
  retry: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
    minHeight: 42,
  },
  customCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.accentLine,
    backgroundColor: "rgba(219,248,138,0.06)",
  },
  customIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  customArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    marginTop: spacing.md,
  },
  sectionKicker: {
    fontSize: 8,
    letterSpacing: 1.8,
    color: colors.muted,
    marginBottom: spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    color: colors.muted,
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    color: colors.white,
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    marginTop: spacing.md,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  noteText: {
    flex: 1,
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.9,
  },
  actionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    backgroundColor: "rgba(5,5,5,0.94)",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    ...shadow.float,
  },
  actionInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
  },
  actionLabel: {
    fontSize: 7,
    letterSpacing: 1.1,
  },
  actionPrice: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 18,
    letterSpacing: -0.4,
    color: colors.white,
  },
});
