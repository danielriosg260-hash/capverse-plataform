import { StyleSheet, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { PressableScale } from "@/components/ui/PressableScale";
import { ProductCard } from "@/components/product/ProductCard";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { lowestPrice } from "@/features/catalogue/caps";
import { useCommerceStore } from "@/store/commerce-store";
import { formatPrice } from "@/lib/format";
import { haptics } from "@/lib/haptics";

export default function FavoritesScreen() {
  const { products } = useCatalogue();
  const favorites = useCommerceStore((state) => state.favorites);
  const clearFavorites = useCommerceStore((state) => state.clearFavorites);
  const { width } = useWindowDimensions();
  const saved = products.filter((cap) => favorites.includes(cap.id));
  const columns = width >= 720 ? 3 : 2;
  const available = Math.min(width, layout.maxContent + layout.screenPadding * 2) - layout.screenPadding * 2;
  const cardWidth = (available - spacing.sm * (columns - 1)) / columns;
  const total = saved.reduce((sum, cap) => sum + lowestPrice(cap), 0);

  return (
    <View style={styles.screen}>
      <TopBar title="FAVORITOS" />
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.kickerRow}>
            <View style={styles.signal} />
            <AppText variant="detail" tone="accent" style={styles.kicker}>
              TU SELECCIÓN
            </AppText>
            <Badge label={`${saved.length} GUARDADAS`} tone="outline" />
          </View>
          <AppText style={styles.title}>LO QUE TE{"\n"}MARCA.</AppText>
          <AppText variant="body" style={styles.subtitle}>
            Guarda las siluetas que te hablan. Vuelve a ellas cuando quieras o
            llévalas directo al Custom Lab.
          </AppText>
          {saved.length > 0 ? (
            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <AppText variant="detail" style={styles.metaLabel}>
                  VALOR DESDE
                </AppText>
                <AppText variant="price">{formatPrice(total)}</AppText>
              </View>
              <PressableScale
                onPress={() => {
                  haptics.warning();
                  clearFavorites();
                }}
                accessibilityLabel="Vaciar todos los favoritos"
                style={styles.clear}
              >
                <Ionicons name="heart-dislike-outline" size={15} color={colors.muted} />
                <AppText variant="detail" style={styles.clearText}>
                  VACIAR
                </AppText>
              </PressableScale>
            </View>
          ) : null}
        </View>

        {saved.length === 0 ? (
          <EmptyState
            icon="heart-outline"
            title="Aún nada aquí"
            description="Toca el corazón de cualquier gorra para guardarla. Tus favoritos viven en este dispositivo."
            actionLabel="Explorar catálogo"
            onAction={() => {
              haptics.tap();
              router.push("/catalogo");
            }}
          />
        ) : (
          <View style={styles.grid}>
            {saved.map((cap) => (
              <ProductCard key={cap.id} cap={cap} width={cardWidth} />
            ))}
          </View>
        )}

        {saved.length > 0 ? (
          <PressableScale
            onPress={() => {
              haptics.tap();
              router.push("/catalogo");
            }}
            accessibilityLabel="Seguir explorando el catálogo"
            style={styles.more}
          >
            <View style={styles.moreIcon}>
              <Ionicons name="add" size={18} color={colors.ink} />
            </View>
            <View style={styles.moreCopy}>
              <AppText variant="bodyStrong">Seguir explorando</AppText>
              <AppText variant="small">Encuentra tu próxima obsesión.</AppText>
            </View>
            <Ionicons name="arrow-forward" size={17} color={colors.accent} />
          </PressableScale>
        ) : null}

        <View style={styles.bottomSpace} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  content: {
    flex: 1,
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
  },
  header: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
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
    fontSize: 9,
    letterSpacing: 1.8,
    flex: 1,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 40,
    lineHeight: 38,
    letterSpacing: -2.1,
    color: colors.white,
  },
  subtitle: {
    maxWidth: 340,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
  },
  metaItem: {
    gap: 2,
  },
  metaLabel: {
    fontSize: 7,
    letterSpacing: 1.4,
  },
  clear: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  clearText: {
    fontSize: 8,
    letterSpacing: 1.2,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  more: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  moreIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  moreCopy: {
    flex: 1,
    gap: 1,
  },
  bottomSpace: {
    height: 118,
  },
});
