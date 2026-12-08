import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { OrderRow } from "@/components/commerce/OrderRow";
import { useAuthStore } from "@/features/auth/auth-store";
import { orderMessages } from "@/features/commerce/order-service";
import { useOrders } from "@/features/commerce/use-orders";
import { supabase } from "@/lib/supabase";
import { haptics } from "@/lib/haptics";

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const ready = useAuthStore((state) => state.ready);
  const user = useAuthStore((state) => state.user);
  const { owner, status, orders, error, reload } = useOrders(
    supabase,
    user?.id ?? null,
    50,
  );

  return (
    <View style={styles.screen}>
      <TopBar back title="MIS PEDIDOS" showCart={false} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + spacing.xxl },
        ]}
      >
        <View style={styles.head}>
          <AppText variant="detail" tone="accent" style={styles.kicker}>
            MEMBER HUB
          </AppText>
          <AppText style={styles.title}>TUS PEDIDOS.</AppText>
          <AppText variant="body">
            Historial registrado en tu cuenta. Los pedidos reservan inventario y
            no incluyen cobro.
          </AppText>
        </View>

        {!ready || (user && (status === "loading" || owner !== user.id)) ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accent} />
            <AppText variant="small">Consultando tus pedidos…</AppText>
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
        ) : status === "error" ? (
          <View style={styles.errorCard}>
            <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">
              {error ?? orderMessages.listError}
            </AppText>
            <Button
              title="Reintentar"
              variant="secondary"
              icon="refresh"
              onPress={() => {
                haptics.tap();
                reload();
              }}
            />
          </View>
        ) : orders.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="Aún no hay pedidos"
            description="Registra una bolsa cuando haya inventario disponible. Tu historial aparecerá aquí."
            actionLabel="Explorar catálogo"
            onAction={() => {
              haptics.tap();
              router.push("/catalogo");
            }}
          />
        ) : (
          <View style={styles.list}>
            {orders.map((order) => (
              <OrderRow
                key={order.id}
                order={order}
                onPress={() => {
                  haptics.tap();
                  router.push(`/pedido/${order.id}`);
                }}
              />
            ))}
          </View>
        )}

        <View style={styles.note}>
          <AppText variant="detail" style={styles.noteText}>
            SOLO VES LOS PEDIDOS DE LA CUENTA ACTIVA. EL HISTORIAL SE LEE CON LAS
            POLÍTICAS DE ACCESO DE SUPABASE; NO SE PUEDE CONSULTAR EL PEDIDO DE
            OTRA CUENTA DESDE ESTE DISPOSITIVO.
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
  content: {
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    paddingTop: spacing.sm,
  },
  head: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  kicker: {
    fontSize: 8,
    letterSpacing: 1.8,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 34,
    lineHeight: 34,
    letterSpacing: -1.6,
    color: colors.white,
  },
  loading: {
    minHeight: 140,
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
  list: {
    gap: spacing.xs,
  },
  note: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xs,
  },
  noteText: {
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.8,
  },
});
