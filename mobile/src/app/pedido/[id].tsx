import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuthStore } from "@/features/auth/auth-store";
import {
  fetchOrder,
  isUuid,
  orderItemCount,
  orderMessages,
  orderReference,
  ordersErrorMessage,
  type Order,
} from "@/features/commerce/order-service";
import { supabase } from "@/lib/supabase";
import { formatDate, formatPrice } from "@/lib/format";
import { haptics } from "@/lib/haptics";

type DetailState =
  | { status: "idle" | "loading"; order: null; error: null }
  | { status: "ready"; order: Order; error: null }
  | { status: "empty"; order: null; error: null }
  | { status: "error"; order: null; error: string };

const idleDetail: DetailState = { status: "idle", order: null, error: null };

export default function OrderDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const ready = useAuthStore((state) => state.ready);
  const user = useAuthStore((state) => state.user);
  const owner = user?.id ?? null;
  const [state, setState] = useState<DetailState>(idleDetail);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    if (!ready) return () => { active = false; };
    if (!owner) {
      setState(idleDetail);
      return () => { active = false; };
    }
    if (!supabase) {
      setState({ status: "error", order: null, error: orderMessages.unconfigured });
      return () => { active = false; };
    }
    if (!isUuid(id)) {
      setState({ status: "error", order: null, error: orderMessages.missing });
      return () => { active = false; };
    }

    setState({ status: "loading", order: null, error: null });
    void fetchOrder(supabase, owner, id).then(
      (order) => {
        if (!active) return;
        setState(
          order
            ? { status: "ready", order, error: null }
            : { status: "empty", order: null, error: null },
        );
      },
      (cause: unknown) => {
        if (active) {
          setState({
            status: "error",
            order: null,
            error: ordersErrorMessage(cause, "detail"),
          });
        }
      },
    );

    return () => {
      active = false;
    };
  }, [attempt, id, owner, ready]);

  const backToOrders = () => {
    haptics.tap();
    router.replace("/pedidos");
  };

  return (
    <View style={styles.screen}>
      <TopBar back title="PEDIDO" showCart={false} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
      >
        {!ready || state.status === "loading" || (state.status === "idle" && user) ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accent} />
            <AppText variant="small">Consultando el pedido…</AppText>
          </View>
        ) : !user ? (
          <EmptyState
            icon="person-outline"
            title="Inicia sesión"
            description={orderMessages.authRequired}
            actionLabel="Ir a mi cuenta"
            onAction={() => {
              haptics.tap();
              router.replace("/cuenta");
            }}
          />
        ) : state.status === "error" ? (
          <View style={styles.errorCard}>
            <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">
              {state.error}
            </AppText>
            {isUuid(id) ? (
              <Button
                title="Reintentar"
                variant="secondary"
                icon="refresh"
                onPress={() => {
                  haptics.tap();
                  setAttempt((current) => current + 1);
                }}
              />
            ) : null}
            <Button
              title="Volver a mis pedidos"
              variant="ghost"
              onPress={backToOrders}
            />
          </View>
        ) : state.status === "empty" ? (
          <EmptyState
            icon="receipt-outline"
            title="Pedido no encontrado"
            description="Puede pertenecer a otra cuenta o no existir. Solo se muestran los pedidos de la sesión activa."
            actionLabel="Ver mis pedidos"
            onAction={backToOrders}
          />
        ) : state.status === "ready" ? (
          <>
            <View style={styles.receipt}>
              <View style={styles.receiptHead}>
                <Badge label="SIN COBRO" />
                <AppText variant="detail">{formatDate(state.order.createdAt)}</AppText>
              </View>
              <AppText style={styles.reference}>
                PEDIDO {orderReference(state.order.id)}
              </AppText>
              <AppText variant="small">
                {orderItemCount(state.order)}{" "}
                {orderItemCount(state.order) === 1 ? "pieza" : "piezas"} · Reserva
                de inventario confirmada
              </AppText>

              <View style={styles.items}>
                {state.order.items.map((item) => (
                  <View key={item.sku} style={styles.item}>
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong">{item.name}</AppText>
                      <AppText variant="detail" numberOfLines={1}>
                        {item.sku} · {item.quantity} ×{" "}
                        {formatPrice(item.unit_price_cop)}
                      </AppText>
                    </View>
                    <AppText style={styles.itemTotal}>
                      {formatPrice(item.unit_price_cop * item.quantity)}
                    </AppText>
                  </View>
                ))}
              </View>

              <View style={styles.totalRow}>
                <AppText variant="label" tone="silver">
                  TOTAL
                </AppText>
                <AppText style={styles.total}>
                  {formatPrice(state.order.totalCop)}
                </AppText>
              </View>
            </View>

            <View style={styles.note}>
              <Ionicons
                name="information-circle-outline"
                size={15}
                color={colors.accent}
              />
              <AppText variant="detail" style={styles.noteText}>
                PEDIDO REGISTRADO SIN COBRO. LA RESERVA DE INVENTARIO YA FUE
                APLICADA; NO SE REALIZÓ NINGÚN PAGO NI SE SIMULÓ UN ENVÍO.
              </AppText>
            </View>

            <Button
              title="Volver a mis pedidos"
              variant="secondary"
              icon="receipt-outline"
              onPress={backToOrders}
              fullWidth
              style={styles.backButton}
            />
          </>
        ) : (
          <EmptyState
            icon="person-outline"
            title="Inicia sesión"
            description={orderMessages.authRequired}
            actionLabel="Ir a mi cuenta"
            onAction={() => {
              haptics.tap();
              router.replace("/cuenta");
            }}
          />
        )}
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
  },
  loading: {
    minHeight: 180,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  errorCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  receipt: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.accentLine,
    backgroundColor: "rgba(219, 248, 138, 0.045)",
  },
  receiptHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  reference: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 28,
    lineHeight: 30,
    letterSpacing: -1.2,
    color: colors.white,
  },
  items: {
    marginTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  itemTotal: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 14,
    letterSpacing: -0.2,
    color: colors.white,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.lineStrong,
  },
  total: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 22,
    letterSpacing: -0.6,
    color: colors.accent,
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  noteText: {
    flex: 1,
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.8,
  },
  backButton: {
    marginTop: spacing.xl,
  },
});
