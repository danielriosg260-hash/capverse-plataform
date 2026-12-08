import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { PressableScale } from "@/components/ui/PressableScale";
import {
  orderItemCount,
  orderReference,
  type Order,
} from "@/features/commerce/order-service";
import { formatDate, formatPrice } from "@/lib/format";

export function OrderRow({ order, onPress }: { order: Order; onPress: () => void }) {
  const count = orderItemCount(order);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={`Abrir pedido ${orderReference(order.id)}`}
      style={styles.row}
    >
      <View style={styles.icon}>
        <Ionicons name="receipt-outline" size={16} color={colors.accent} />
      </View>
      <View style={styles.body}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          Pedido {orderReference(order.id)}
        </AppText>
        <AppText variant="detail" numberOfLines={1}>
          {formatDate(order.createdAt)} · {count} {count === 1 ? "pieza" : "piezas"}
        </AppText>
      </View>
      <View style={styles.side}>
        <AppText style={styles.total}>{formatPrice(order.totalCop)}</AppText>
        <Badge label="SIN COBRO" tone="outline" />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 68,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft,
  },
  body: {
    flex: 1,
    gap: 1,
  },
  side: {
    alignItems: "flex-end",
    gap: 4,
  },
  total: {
    fontFamily: "SpaceGrotesk_700Bold",
    fontSize: 14,
    letterSpacing: -0.2,
    color: colors.white,
  },
});
