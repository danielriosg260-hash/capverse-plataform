import { ActivityIndicator, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { OrderRow } from "@/components/commerce/OrderRow";
import { useAuthStore } from "@/features/auth/auth-store";
import { useOrders } from "@/features/commerce/use-orders";
import { supabase } from "@/lib/supabase";
import { haptics } from "@/lib/haptics";

export function OrdersSection() {
  const user = useAuthStore((state) => state.user);
  const { owner, status, orders, error, reload } = useOrders(
    supabase,
    user?.id ?? null,
    3,
  );

  if (!user) return null;
  const pendingOwner = owner !== user.id;

  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <AppText variant="detail" style={styles.kicker}>
          PEDIDOS
        </AppText>
        <PressableScale
          onPress={() => {
            haptics.tap();
            router.push("/pedidos");
          }}
          accessibilityLabel="Ver todos mis pedidos"
        >
          <AppText variant="label" tone="accent">
            Ver todos →
          </AppText>
        </PressableScale>
      </View>

      {status === "loading" || pendingOwner ? (
        <View style={styles.loading}>
          <ActivityIndicator size="small" color={colors.accent} />
          <AppText variant="small">Consultando tus pedidos…</AppText>
        </View>
      ) : status === "error" ? (
        <View style={styles.card}>
          <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </AppText>
          <Button
            title="Reintentar"
            variant="ghost"
            size="sm"
            icon="refresh"
            onPress={() => {
              haptics.tap();
              reload();
            }}
          />
        </View>
      ) : orders.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="receipt-outline" size={18} color={colors.accent} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">Aún no hay pedidos</AppText>
            <AppText variant="small">
              Cuando registres una bolsa, aparecerá aquí sin cobro.
            </AppText>
          </View>
        </View>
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
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  kicker: {
    fontSize: 8,
    letterSpacing: 1.8,
    color: colors.muted,
  },
  flex: {
    flex: 1,
  },
  loading: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  empty: {
    flexDirection: "row",
    alignItems: "center",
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
});
