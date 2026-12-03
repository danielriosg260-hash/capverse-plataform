import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { layout, spacing } from "@/theme";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ProductCard } from "@/components/product/ProductCard";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { caps } from "@/features/catalogue/caps";

export function CollectionRail() {
  const { width } = useWindowDimensions();
  const { products } = useCatalogue();
  const items = products.length ? products : caps;
  const cardWidth = Math.min(284, width * 0.73);
  const gap = spacing.sm;

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <SectionHeader
          eyebrow="LA SELECCIÓN"
          title="Seis siluetas. Una actitud."
          detail="Cada pieza nace del mismo lugar: la calle."
          actionLabel="Ver catálogo"
          onAction={() => {
            router.push("/catalogo");
          }}
        />
      </View>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <View style={index === items.length - 1 ? styles.lastItem : undefined}>
            <ProductCard cap={item} width={cardWidth} compact />
          </View>
        )}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardWidth + gap}
        snapToAlignment="start"
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ width: gap }} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingBottom: spacing.xl,
  },
  header: {
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
  },
  list: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.xs,
  },
  lastItem: {
    marginRight: layout.screenPadding,
  },
});
