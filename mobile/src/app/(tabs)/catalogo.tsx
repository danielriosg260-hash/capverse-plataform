import { useDeferredValue, useMemo, useState } from "react";
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { PressableScale } from "@/components/ui/PressableScale";
import { ProductCard } from "@/components/product/ProductCard";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { crowns, crown, lowestPrice } from "@/features/catalogue/caps";
import { normalize } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import type { Cap } from "@/types/cap";

type Sort = "destacados" | "precio-asc" | "precio-desc" | "nombre";

const sortOptions: { key: Sort; label: string }[] = [
  { key: "destacados", label: "Destacados" },
  { key: "precio-asc", label: "Precio ↑" },
  { key: "precio-desc", label: "Precio ↓" },
  { key: "nombre", label: "A–Z" },
];

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={() => {
        haptics.select();
        onPress();
      }}
      accessibilityLabel={`Filtrar por ${label}`}
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.chipActive]}
    >
      <AppText variant="detail" style={[styles.chipText, active && styles.chipTextActive]}>
        {label}
      </AppText>
    </PressableScale>
  );
}

export default function CatalogueScreen() {
  const { products, source, loading, error, failure, checkedAt, refresh } = useCatalogue();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Todas");
  const [sort, setSort] = useState<Sort>("destacados");
  const deferredQuery = useDeferredValue(query);

  const columns = width >= 720 ? 3 : 2;
  const gap = spacing.sm;
  const available = Math.min(width, layout.maxContent + layout.screenPadding * 2) - layout.screenPadding * 2;
  const cardWidth = (available - gap * (columns - 1)) / columns;

  const results = useMemo(() => {
    const words = normalize(deferredQuery).split(/\s+/).filter(Boolean);
    const filtered = products.filter((cap: Cap) => {
      const haystack = normalize(
        [cap.nombre, cap.descripcion, cap.silueta, cap.edicion, cap.coleccion ?? ""].join(" "),
      );
      const matchesText = words.every((word) => haystack.includes(word));
      const matchesFilter = filter === "Todas" || crown(cap) === filter;
      return matchesText && matchesFilter;
    });

    if (sort === "precio-asc") filtered.sort((a, b) => lowestPrice(a) - lowestPrice(b));
    if (sort === "precio-desc") filtered.sort((a, b) => lowestPrice(b) - lowestPrice(a));
    if (sort === "nombre") filtered.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    return filtered;
  }, [deferredQuery, filter, products, sort]);

  const header = (
    <View style={styles.header}>
      <View style={styles.kickerRow}>
        <View style={styles.signal} />
        <AppText variant="detail" tone="accent" style={styles.kicker}>
          CATÁLOGO {source === "remote" ? "EN VIVO" : "LOCAL"}
        </AppText>
        <Badge label={`${results.length} PIEZAS`} tone="outline" />
      </View>
      <AppText style={styles.title}>LA SELECCIÓN.</AppText>
      <AppText variant="body" style={styles.subtitle}>
        Seis siluetas, dieciocho variantes y una sola regla: nada genérico.
      </AppText>

      <View style={styles.search}>
        <Ionicons name="search-outline" size={18} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar silueta, color o edición"
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          keyboardAppearance="dark"
          autoCorrect={false}
          accessibilityLabel="Buscar en el catálogo"
          style={styles.searchInput}
          returnKeyType="search"
        />
        {query.length ? (
          <PressableScale
            onPress={() => setQuery("")}
            accessibilityLabel="Limpiar búsqueda"
            hitSlop={8}
            style={styles.clear}
          >
            <Ionicons name="close" size={14} color={colors.ink} />
          </PressableScale>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        <FilterChip label="Todas" active={filter === "Todas"} onPress={() => setFilter("Todas")} />
        {crowns.map((item) => (
          <FilterChip
            key={item}
            label={item}
            active={filter === item}
            onPress={() => setFilter(item)}
          />
        ))}
      </ScrollView>

      <View style={styles.sortRow}>
        <AppText variant="detail" style={styles.sortLabel}>
          ORDEN
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sortList}>
          {sortOptions.map((option) => (
            <FilterChip
              key={option.key}
              label={option.label}
              active={sort === option.key}
              onPress={() => setSort(option.key)}
            />
          ))}
        </ScrollView>
      </View>

      <View style={styles.statusRow}>
        <AppText variant="detail" style={styles.status}>
          {loading
            ? "ACTUALIZANDO INVENTARIO…"
            : source === "remote"
              ? `INVENTARIO REMOTO${checkedAt ? ` · ${new Date(checkedAt).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}` : ""}`
              : failure === "connection"
                ? "SIN CONEXIÓN · INVENTARIO NO CONFIRMADO"
                : failure === "service"
                  ? "ERROR DE SUPABASE · INVENTARIO NO CONFIRMADO"
                  : failure === "contract"
                    ? "CATÁLOGO INVÁLIDO · INVENTARIO NO CONFIRMADO"
                    : "CATÁLOGO LOCAL · INVENTARIO NO CONFIRMADO"}
        </AppText>
        {error ? (
          <AppText variant="detail" tone="warning" numberOfLines={1} style={styles.error}>
            {error}
          </AppText>
        ) : null}
        {error && !loading ? (
          <PressableScale
            onPress={() => void refresh()}
            accessibilityLabel="Reintentar consulta de inventario"
            style={styles.retry}
          >
            <Ionicons name="refresh-outline" size={14} color={colors.accent} />
            <AppText variant="detail" tone="accent">
              REINTENTAR
            </AppText>
          </PressableScale>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <TopBar title="CATÁLOGO" />
      <FlatList
        key={`grid-${columns}`}
        data={results}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        renderItem={({ item }) => <ProductCard cap={item} width={cardWidth} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="Sin coincidencias"
            description="Prueba con otra silueta, un color o limpia los filtros para ver toda la selección."
            actionLabel="Limpiar filtros"
            onAction={() => {
              setQuery("");
              setFilter("Todas");
            }}
          />
        }
        contentContainerStyle={styles.list}
        columnWrapperStyle={styles.column}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              haptics.select();
              void refresh();
            }}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surfaceRaised}
          />
        }
        ListFooterComponent={<View style={styles.footerSpace} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  list: {
    paddingHorizontal: layout.screenPadding,
    width: "100%",
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
  },
  column: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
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
    fontSize: 44,
    lineHeight: 42,
    letterSpacing: -2.4,
    color: colors.white,
  },
  subtitle: {
    maxWidth: 330,
    marginBottom: spacing.xs,
  },
  search: {
    minHeight: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.035)",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    flex: 1,
    color: colors.white,
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 14,
    paddingVertical: 13,
  },
  clear: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  chips: {
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipText: {
    fontSize: 9,
    letterSpacing: 1,
    color: colors.silver,
  },
  chipTextActive: {
    color: colors.ink,
  },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  sortLabel: {
    fontSize: 8,
    letterSpacing: 1.4,
  },
  sortList: {
    gap: spacing.xs,
  },
  statusRow: {
    paddingTop: spacing.sm,
    gap: 2,
  },
  status: {
    fontSize: 7,
    letterSpacing: 1.1,
    color: colors.muted,
  },
  error: {
    fontSize: 8,
    letterSpacing: 0.4,
  },
  retry: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
    minHeight: 42,
  },
  footerSpace: {
    height: 120,
  },
});
