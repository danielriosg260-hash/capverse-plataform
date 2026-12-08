import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, shadow, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";
import { useCommerceStore } from "@/store/commerce-store";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { lowestPrice } from "@/features/catalogue/caps";
import { hasConfirmedStock } from "@/features/catalogue/inventory";
import { formatPrice } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import type { Cap } from "@/types/cap";

interface Props {
  cap: Cap;
  width?: number;
  compact?: boolean;
  showStock?: boolean;
}

export function ProductCard({ cap, width, compact = false, showStock = true }: Props) {
  const { source } = useCatalogue();
  const favorite = useCommerceStore((state) => state.favorites.includes(cap.id));
  const toggleFavorite = useCommerceStore((state) => state.toggleFavorite);
  const available = cap.variantes.some((variant) => hasConfirmedStock(source, variant));
  const hasStock = cap.variantes.some(
    (variant) =>
      typeof variant.stock === "number" &&
      Number.isSafeInteger(variant.stock) &&
      variant.stock > 0,
  );
  const stockLabel =
    source !== "remote"
      ? "INVENTARIO SIN CONFIRMAR"
      : available
        ? "DISPONIBLE"
        : hasStock
          ? "NO DISPONIBLE"
          : "AGOTADO";
  const price = lowestPrice(cap);

  return (
    <View style={[styles.wrapper, width ? { width } : null]}>
      <PressableScale
        onPress={() => {
          haptics.tap();
          router.push(`/producto/${cap.slug}`);
        }}
        accessibilityLabel={`${cap.nombre}, ${formatPrice(price)}`}
        accessibilityHint="Abre la ficha del producto"
        style={styles.card}
      >
        <View style={[styles.media, compact && styles.mediaCompact]}>
          <LinearGradient
            colors={["#171B13", "#0B0D0A", "#050505"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.mediaGlow} />
          <Image
            source={cap.variantes[0]?.localImage ?? cap.localImage}
            style={styles.image}
            contentFit="contain"
            transition={260}
            cachePolicy="memory-disk"
            accessibilityLabel={cap.nombre}
          />
          <View style={styles.topMeta}>
            <AppText variant="detail" style={styles.edition} numberOfLines={1}>
              {cap.edicion}
            </AppText>
          </View>
          {showStock ? (
            <View style={styles.stock}>
              <View
                style={[
                  styles.stockDot,
                  (source !== "remote" || !available) && styles.stockDotOff,
                ]}
              />
              <AppText variant="detail" style={styles.stockText}>
                {stockLabel}
              </AppText>
            </View>
          ) : null}
        </View>
        <View style={styles.copy}>
          <View style={styles.copyTop}>
            <View style={styles.copyText}>
              <AppText variant="h3" numberOfLines={1} style={styles.name}>
                {cap.nombre}
              </AppText>
              <AppText variant="detail" numberOfLines={1} style={styles.silhouette}>
                {cap.silueta}
              </AppText>
            </View>
            <View style={styles.arrow}>
              <Ionicons name="arrow-up-outline" size={14} color={colors.ink} style={styles.arrowIcon} />
            </View>
          </View>
          <AppText variant="price" style={styles.price}>
            {formatPrice(price)}
          </AppText>
        </View>
      </PressableScale>

      <PressableScale
        onPress={() => {
          const added = toggleFavorite(cap.id);
          haptics.select();
          if (added) haptics.success();
        }}
        accessibilityLabel={favorite ? `Quitar ${cap.nombre} de favoritos` : `Guardar ${cap.nombre} en favoritos`}
        accessibilityState={{ selected: favorite }}
        style={[styles.favorite, favorite && styles.favoriteActive]}
      >
        <Ionicons
          name={favorite ? "heart" : "heart-outline"}
          size={17}
          color={favorite ? colors.ink : colors.white}
        />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
  },
  card: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.03)",
    overflow: "hidden",
    ...shadow.card,
  },
  media: {
    height: 206,
    backgroundColor: colors.black,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    overflow: "hidden",
  },
  mediaCompact: {
    height: 176,
  },
  mediaGlow: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(219,248,138,0.08)",
    top: "26%",
    alignSelf: "center",
  },
  image: {
    ...StyleSheet.absoluteFill,
    margin: 10,
  },
  topMeta: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
    right: 56,
  },
  edition: {
    fontSize: 8,
    letterSpacing: 1.1,
    color: colors.muted,
  },
  favorite: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(8,10,7,0.72)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
  },
  favoriteActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  stock: {
    position: "absolute",
    left: spacing.sm,
    bottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  stockDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  stockDotOff: {
    backgroundColor: colors.muted,
  },
  stockText: {
    fontSize: 7,
    letterSpacing: 1.1,
    color: colors.silver,
  },
  copy: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  copyTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  copyText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    lineHeight: 20,
  },
  silhouette: {
    fontSize: 8,
    letterSpacing: 0.5,
  },
  arrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  arrowIcon: {
    transform: [{ rotate: "45deg" }],
  },
  price: {
    fontSize: 15,
  },
});
