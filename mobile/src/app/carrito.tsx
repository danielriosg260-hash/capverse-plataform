import { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { IconButton } from "@/components/ui/IconButton";
import { PressableScale } from "@/components/ui/PressableScale";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { hasConfirmedStock } from "@/features/catalogue/inventory";
import { useCommerceStore, cartCount } from "@/store/commerce-store";
import { useAppStore } from "@/store/app-store";
import { formatPrice } from "@/lib/format";
import { haptics } from "@/lib/haptics";

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const cart = useCommerceStore((state) => state.cart);
  const setQuantity = useCommerceStore((state) => state.setQuantity);
  const removeFromCart = useCommerceStore((state) => state.removeFromCart);
  const clearCart = useCommerceStore((state) => state.clearCart);
  const showToast = useAppStore((state) => state.showToast);
  const { products, source } = useCatalogue();

  const entries = useMemo(() => {
    return Object.entries(cart).flatMap(([sku, quantity]) => {
      for (const cap of products) {
        const variant = cap.variantes.find((item) => item.id === sku);
        if (variant) return [{ cap, variant, sku, quantity }];
      }
      return [];
    });
  }, [cart, products]);

  const subtotal = entries.reduce(
    (sum, item) => sum + (item.variant.unitPriceCop ?? item.cap.precio) * item.quantity,
    0,
  );
  const count = cartCount(cart);
  const close = () => {
    haptics.tap();
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#0E120A", colors.ink]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={[styles.header, { paddingTop: insets.top + spacing.xs }]}>
        <View style={styles.headerCopy}>
          <AppText variant="detail" tone="accent" style={styles.kicker}>
            TU SELECCIÓN
          </AppText>
          <AppText variant="h1">Bolsa.</AppText>
        </View>
        <View style={styles.headerActions}>
          {entries.length ? (
            <PressableScale
              onPress={() => {
                haptics.warning();
                clearCart();
                showToast("Bolsa vaciada");
              }}
              accessibilityLabel="Vaciar la bolsa"
              style={styles.clear}
            >
              <AppText variant="detail" style={styles.clearText}>
                VACIAR
              </AppText>
            </PressableScale>
          ) : null}
          <IconButton icon="close" label="Cerrar la bolsa" onPress={close} />
        </View>
      </View>

      {entries.length === 0 ? (
        <View style={styles.empty}>
          <EmptyState
            icon="bag-handle-outline"
            title="Tu bolsa está vacía"
            description="Elige una variante disponible en la ficha de una gorra para empezar tu selección."
            actionLabel="Explorar catálogo"
            onAction={() => {
              haptics.tap();
              close();
              router.push("/catalogo");
            }}
          />
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 190 }]}
          >
            <View style={styles.countRow}>
              <AppText variant="detail" style={styles.count}>
                {count} {count === 1 ? "PIEZA" : "PIEZAS"} · {source === "remote" ? "INVENTARIO EN VIVO" : "DISPONIBILIDAD SIN CONFIRMAR"}
              </AppText>
              <Badge label="SIN COBRO" tone="outline" />
            </View>

            <View style={styles.list}>
              {entries.map(({ cap, variant, sku, quantity }) => {
                const unit = variant.unitPriceCop ?? cap.precio;
                const unavailable = !hasConfirmedStock(source, variant, quantity);
                return (
                  <View key={sku} style={styles.item}>
                    <PressableScale
                      onPress={() => {
                        close();
                        router.push(`/producto/${cap.slug}`);
                      }}
                      accessibilityLabel={`Abrir ${cap.nombre}`}
                      style={styles.media}
                    >
                      <LinearGradient
                        colors={["#171B13", "#0A0C09"]}
                        style={StyleSheet.absoluteFill}
                      />
                      <Image source={variant.localImage} style={styles.image} contentFit="contain" />
                    </PressableScale>

                    <View style={styles.itemBody}>
                      <View style={styles.itemHead}>
                        <View style={styles.flex}>
                          <AppText variant="bodyStrong" numberOfLines={1}>
                            {cap.nombre}
                          </AppText>
                          <View style={styles.variantLine}>
                            <View style={[styles.dot, { backgroundColor: variant.hex }]} />
                            <AppText variant="detail" numberOfLines={1}>
                              {variant.nombre}
                            </AppText>
                          </View>
                        </View>
                        <PressableScale
                          onPress={() => {
                            haptics.tap();
                            removeFromCart(sku);
                            showToast("Artículo retirado de la bolsa");
                          }}
                          accessibilityLabel={`Quitar ${cap.nombre} de la bolsa`}
                          hitSlop={8}
                          style={styles.remove}
                        >
                          <Ionicons name="trash-outline" size={16} color={colors.muted} />
                        </PressableScale>
                      </View>

                      {unavailable ? (
                        <AppText variant="detail" tone="warning" style={styles.stockNote}>
                          {source === "remote" && variant.stock === 0
                            ? "Agotada en el inventario"
                            : source === "remote" && Number.isSafeInteger(variant.stock)
                              ? `Solo ${variant.stock} disponibles`
                              : "Disponibilidad no confirmada; no puedes comprar esta pieza"}
                        </AppText>
                      ) : null}

                      <View style={styles.itemFooter}>
                        <View style={styles.stepper}>
                          <PressableScale
                            onPress={() => {
                              haptics.select();
                              setQuantity(sku, Math.max(0, quantity - 1));
                            }}
                            accessibilityLabel={`Reducir cantidad de ${cap.nombre}`}
                            style={styles.stepButton}
                          >
                            <Ionicons name="remove" size={16} color={colors.white} />
                          </PressableScale>
                          <AppText style={styles.quantity}>{quantity}</AppText>
                          <PressableScale
                            onPress={() => {
                              haptics.select();
                              setQuantity(sku, quantity + 1);
                            }}
                            disabled={quantity >= 10}
                            accessibilityLabel={`Aumentar cantidad de ${cap.nombre}`}
                            style={styles.stepButton}
                          >
                            <Ionicons name="add" size={16} color={colors.white} />
                          </PressableScale>
                        </View>
                        <View style={styles.prices}>
                          <AppText style={styles.price}>{formatPrice(unit * quantity)}</AppText>
                          {quantity > 1 ? (
                            <AppText variant="detail" style={styles.unitPrice}>
                              {formatPrice(unit)} c/u
                            </AppText>
                          ) : null}
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            <PressableScale
              onPress={() => {
                haptics.tap();
                close();
                router.push("/catalogo");
              }}
              accessibilityLabel="Seguir explorando el catálogo"
              style={styles.more}
            >
              <Ionicons name="add" size={16} color={colors.accent} />
              <AppText variant="label" tone="accent">
                Seguir explorando
              </AppText>
            </PressableScale>

            <View style={styles.summary}>
              <AppText variant="detail" style={styles.summaryKicker}>
                RESUMEN
              </AppText>
              <View style={styles.summaryRow}>
                <AppText variant="small">Subtotal</AppText>
                <AppText variant="small" style={styles.summaryValue}>
                  {formatPrice(subtotal)}
                </AppText>
              </View>
              <View style={styles.summaryRow}>
                <AppText variant="small">Envío</AppText>
                <AppText variant="small" style={styles.summaryValue}>
                  Se calcula en el checkout
                </AppText>
              </View>
              <View style={styles.totalRow}>
                <AppText variant="label" tone="silver">
                  Total de referencia
                </AppText>
                <AppText style={styles.total}>{formatPrice(subtotal)}</AppText>
              </View>
              <View style={styles.notice}>
                <Ionicons name="information-circle-outline" size={15} color={colors.accent} />
                <AppText variant="detail" style={styles.noticeText}>
                  FASE 1 SIN PAGOS NI REGISTRO DE PEDIDOS. TU BOLSA QUEDA
                  GUARDADA EN ESTE DISPOSITIVO.
                </AppText>
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <View style={styles.footerInner}>
              <View style={styles.flex}>
                <AppText variant="detail" style={styles.footerLabel}>
                  TOTAL DE REFERENCIA
                </AppText>
                <AppText style={styles.footerTotal}>{formatPrice(subtotal)}</AppText>
              </View>
              <Button
                title="Checkout · Fase 2"
                icon="lock-open-outline"
                variant="secondary"
                onPress={() => {
                  haptics.warning();
                  showToast("El checkout llega en la fase 2. Tu bolsa queda guardada.");
                }}
              />
            </View>
          </View>
        </>
      )}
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
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  headerCopy: {
    gap: 2,
  },
  kicker: {
    fontSize: 8,
    letterSpacing: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  clear: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: spacing.xs,
  },
  clearText: {
    fontSize: 8,
    letterSpacing: 1.3,
    textDecorationLine: "underline",
  },
  empty: {
    flex: 1,
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    gap: spacing.md,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.xs,
  },
  count: {
    fontSize: 8,
    letterSpacing: 1.3,
  },
  list: {
    gap: spacing.sm,
  },
  item: {
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  media: {
    width: 96,
    height: 108,
    borderRadius: radii.sm,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  image: {
    ...StyleSheet.absoluteFill,
    margin: 4,
  },
  itemBody: {
    flex: 1,
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  itemHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  variantLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  remove: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  stockNote: {
    fontSize: 8,
    letterSpacing: 0.6,
  },
  itemFooter: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  stepButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  quantity: {
    fontFamily: "SpaceGrotesk_600SemiBold",
    fontSize: 14,
    color: colors.white,
    minWidth: 20,
    textAlign: "center",
  },
  prices: {
    alignItems: "flex-end",
    gap: 1,
  },
  price: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 15,
    color: colors.white,
    letterSpacing: -0.3,
  },
  unitPrice: {
    fontSize: 8,
    letterSpacing: 0.4,
  },
  more: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    minHeight: 42,
  },
  summary: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
    gap: 4,
  },
  summaryKicker: {
    fontSize: 8,
    letterSpacing: 1.8,
    marginBottom: spacing.xs,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  summaryValue: {
    color: colors.white,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.lineStrong,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  total: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 20,
    letterSpacing: -0.5,
    color: colors.accent,
  },
  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: spacing.sm,
  },
  noticeText: {
    flex: 1,
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.8,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    backgroundColor: "rgba(5,5,5,0.96)",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  footerInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
  },
  footerLabel: {
    fontSize: 7,
    letterSpacing: 1.1,
  },
  footerTotal: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 20,
    letterSpacing: -0.5,
    color: colors.white,
  },
});
