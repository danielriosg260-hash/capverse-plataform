import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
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
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { haptics } from "@/lib/haptics";
import heroImage from "../../assets/images/hero.jpg";
import stitchImage from "../../assets/images/stitch-detail.webp";

const studies: Record<string, string> = {
  "urban-001": "La costura central guía la mirada hacia el emblema y el arco marcado de la visera.",
  "urban-002": "Los laterales de trama abierta enmarcan un frente limpio y una visera casi recta.",
  "urban-003": "Los paneles curvos convergen sobre el emblema. La visera corta conserva su borde ondulado.",
  "urban-004": "El emblema de cuatro puntas marca el centro de la corona sobre la visera ancha.",
  "urban-005": "Las puntadas paralelas siguen la curva de la visera, bajo el emblema orbital.",
  "urban-006": "La corona alta y el bordado oscuro contrastan con la curva profunda de la visera.",
};

export default function EditorialScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { products } = useCatalogue();
  const scrollY = useSharedValue(0);
  const heroHeight = Math.min(width * 1.02, 470);
  const cardWidth = Math.min(width * 0.72, 300);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const heroImageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [0, 520], [0, 130], Extrapolation.CLAMP) },
      { scale: 1.08 },
    ],
  }));

  const heroCopyStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 300], [1, 0.2], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.value, [0, 320], [0, 50], Extrapolation.CLAMP) }],
  }));

  return (
    <View style={styles.screen}>
      <Animated.View style={styles.floatingBar}>
        <TopBar back floating title="EDITORIAL" showCart={false} />
      </Animated.View>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}
        contentInsetAdjustmentBehavior="never"
      >
        <View style={[styles.hero, { height: heroHeight }]}>
          <Animated.View style={[StyleSheet.absoluteFill, heroImageStyle]}>
            <Image source={heroImage} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center" />
          </Animated.View>
          <LinearGradient
            colors={["rgba(5,5,5,0.78)", "rgba(5,5,5,0.25)", "rgba(5,5,5,0.05)"]}
            locations={[0, 0.36, 0.62]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={["transparent", "rgba(5,5,5,0.4)", colors.ink]}
            locations={[0, 0.6, 1]}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View style={[styles.heroCopy, heroCopyStyle]}>
            <View style={styles.kickerRow}>
              <View style={styles.signal} />
              <AppText variant="detail" tone="accent" style={styles.kicker}>
                EDITORIAL · VOL. 01
              </AppText>
            </View>
            <AppText style={styles.heroTitle}>DEL TRAZO{"\n"}A LA REALIDAD.</AppText>
            <AppText variant="small" style={styles.heroCopyText}>
              Seis siluetas a través de sus perfiles, acabados y detalles. La
              obsesión detrás de cada curva.
            </AppText>
          </Animated.View>
          <View style={styles.scrollHint} pointerEvents="none">
            <Ionicons name="chevron-down" size={13} color={colors.accent} />
            <AppText variant="detail" style={styles.scrollHintText}>
              LEER
            </AppText>
          </View>
        </View>

        <View style={styles.section}>
          <AppText variant="detail" tone="accent" style={styles.sectionKicker}>
            LA GALERÍA
          </AppText>
          <AppText style={styles.sectionTitle}>SEIS PERFILES.{"\n"}SEIS HISTORIAS.</AppText>
          <AppText variant="small" style={styles.sectionCopy}>
            Desliza para recorrer la colección y toca una pieza para ver su ficha
            completa.
          </AppText>
        </View>

        <FlatList
          horizontal
          data={products}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={cardWidth + spacing.sm}
          snapToAlignment="start"
          contentContainerStyle={styles.gallery}
          ItemSeparatorComponent={() => <View style={{ width: spacing.sm }} />}
          renderItem={({ item, index }) => (
            <PressableScale
              onPress={() => {
                haptics.tap();
                router.push(`/producto/${item.slug}`);
              }}
              accessibilityLabel={`${item.nombre}. ${studies[item.id] ?? item.silueta}`}
              style={[styles.galleryCard, { width: cardWidth }]}
            >
              <View style={styles.galleryMedia}>
                <LinearGradient
                  colors={["#171B13", "#0B0D0A", "#050505"]}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.galleryGlow} />
                <Image source={item.localImage} style={styles.galleryImage} contentFit="contain" transition={220} />
                <View style={styles.galleryIndex}>
                  <AppText variant="detail" style={styles.galleryIndexText}>
                    0{index + 1}
                  </AppText>
                </View>
              </View>
              <View style={styles.galleryCopy}>
                <View style={styles.galleryTitleRow}>
                  <AppText variant="h3" numberOfLines={1} style={styles.flex}>
                    {item.nombre}
                  </AppText>
                  <Ionicons name="arrow-forward" size={15} color={colors.accent} />
                </View>
                <AppText variant="detail" numberOfLines={1} style={styles.galleryMeta}>
                  {item.silueta.toLocaleUpperCase("es-CO")}
                </AppText>
                <AppText variant="small" style={styles.galleryObservation} numberOfLines={3}>
                  {studies[item.id] ?? item.descripcion}
                </AppText>
              </View>
            </PressableScale>
          )}
        />

        <View style={styles.story}>
          <View style={styles.storyMedia}>
            <Image source={stitchImage} style={StyleSheet.absoluteFill} contentFit="cover" transition={260} />
            <LinearGradient
              colors={["rgba(5,5,5,0.05)", "rgba(5,5,5,0.6)", "#050505"]}
              locations={[0, 0.62, 1]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.storyTag}>
              <Badge label="DETALLE 01" tone="outline" />
            </View>
          </View>
          <View style={styles.storyCopy}>
            <AppText style={styles.storyTitle}>EL PERFIL CAMBIA{"\n"}LA SILUETA.</AppText>
            <AppText variant="body">
              Empieza por la silueta. Una corona baja y una visera corta cambian
              el perfil de la gorra. En el Custom Lab puedes explorar cómo cambia
              esa misma pieza con otros acabados, colores y gráficos.
            </AppText>
            <Button
              title="Abrir Custom Lab"
              variant="secondary"
              iconRight="arrow-forward"
              onPress={() => {
                haptics.tap();
                router.push("/personalizar/urban-cap-classic");
              }}
              style={styles.storyButton}
            />
          </View>
        </View>

        <View style={styles.trace}>
          <View style={styles.traceHead}>
            <AppText variant="detail" tone="accent" style={styles.sectionKicker}>
              EL TRAZO
            </AppText>
            <Badge label="6 ESTUDIOS" tone="outline" />
          </View>
          {products.map((cap, index) => (
            <View key={cap.id} style={styles.traceRow}>
              <AppText style={styles.traceNumber}>0{index + 1}</AppText>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{cap.nombre}</AppText>
                <AppText variant="small">{studies[cap.id] ?? cap.descripcion}</AppText>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.quote}>
          <AppText style={styles.quoteMark}>“</AppText>
          <AppText style={styles.quoteText}>
            No es una gorra. Es la primera frase de tu identidad.
          </AppText>
          <AppText variant="detail" style={styles.quoteAuthor}>
            CAPVERSE · EDITORIAL
          </AppText>
        </View>

        <View style={styles.footer}>
          <AppText style={styles.footerWordmark}>
            CAPVERSE<AppText style={styles.footerDot}>.</AppText>
          </AppText>
          <AppText variant="detail" style={styles.footerTag}>
            BEYOND THE CAP
          </AppText>
        </View>
      </Animated.ScrollView>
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
    zIndex: 20,
  },
  hero: {
    justifyContent: "flex-end",
    overflow: "hidden",
    backgroundColor: colors.black,
  },
  heroCopy: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  signal: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  kicker: {
    fontSize: 9,
    letterSpacing: 2,
  },
  heroTitle: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 42,
    lineHeight: 39,
    letterSpacing: -2.2,
    color: colors.white,
  },
  heroCopyText: {
    maxWidth: 310,
    color: colors.silver,
  },
  scrollHint: {
    position: "absolute",
    bottom: spacing.md,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  scrollHintText: {
    fontSize: 7,
    letterSpacing: 1.4,
  },
  section: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.xl,
    gap: spacing.xs,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
  },
  sectionKicker: {
    fontSize: 8,
    letterSpacing: 2,
  },
  sectionTitle: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 30,
    lineHeight: 29,
    letterSpacing: -1.4,
    color: colors.white,
  },
  sectionCopy: {
    maxWidth: 340,
  },
  gallery: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  galleryCard: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
    overflow: "hidden",
  },
  galleryMedia: {
    height: 200,
    overflow: "hidden",
  },
  galleryGlow: {
    position: "absolute",
    alignSelf: "center",
    top: "20%",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(219,248,138,0.08)",
  },
  galleryImage: {
    ...StyleSheet.absoluteFill,
    margin: spacing.sm,
  },
  galleryIndex: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: "rgba(5,5,5,0.6)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.accentLine,
  },
  galleryIndexText: {
    fontSize: 8,
    letterSpacing: 1,
    color: colors.accent,
  },
  galleryCopy: {
    padding: spacing.md,
    gap: 3,
  },
  galleryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  galleryMeta: {
    fontSize: 7,
    letterSpacing: 0.9,
  },
  galleryObservation: {
    marginTop: spacing.xs,
    fontSize: 12,
    lineHeight: 17,
  },
  story: {
    marginTop: spacing.xl,
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    gap: spacing.lg,
  },
  storyMedia: {
    height: 260,
    borderRadius: radii.xl,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    justifyContent: "flex-end",
  },
  storyTag: {
    padding: spacing.md,
  },
  storyCopy: {
    gap: spacing.sm,
  },
  storyTitle: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 30,
    lineHeight: 29,
    letterSpacing: -1.4,
    color: colors.white,
  },
  storyButton: {
    alignSelf: "flex-start",
    marginTop: spacing.xs,
  },
  trace: {
    marginTop: spacing.xxl,
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    gap: spacing.sm,
  },
  traceHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  traceRow: {
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  traceNumber: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 24,
    letterSpacing: -1,
    color: colors.accent,
    width: 40,
  },
  quote: {
    marginTop: spacing.xxl,
    marginHorizontal: layout.screenPadding,
    padding: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.accentLine,
    backgroundColor: "rgba(219,248,138,0.05)",
    alignItems: "center",
    gap: spacing.xs,
  },
  quoteMark: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 48,
    lineHeight: 34,
    color: colors.accent,
  },
  quoteText: {
    fontFamily: "SpaceGrotesk_500Medium",
    fontSize: 20,
    lineHeight: 27,
    letterSpacing: -0.4,
    color: colors.white,
    textAlign: "center",
  },
  quoteAuthor: {
    fontSize: 7,
    letterSpacing: 1.6,
    marginTop: spacing.xs,
  },
  footer: {
    marginTop: spacing.xxl,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    marginHorizontal: layout.screenPadding,
  },
  footerWordmark: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 30,
    letterSpacing: -1.8,
    color: colors.white,
  },
  footerDot: {
    color: colors.accent,
  },
  footerTag: {
    fontSize: 8,
    letterSpacing: 2.2,
    marginTop: 2,
  },
});
