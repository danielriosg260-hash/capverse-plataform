import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PressableScale } from "@/components/ui/PressableScale";
import { Reveal } from "@/components/ui/Reveal";
import { DesignPreview } from "@/components/designs/DesignPreview";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { lowestPrice } from "@/features/catalogue/caps";
import { useDesignStore } from "@/store/design-store";
import { formatPrice } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import type { Cap } from "@/types/cap";

const steps = [
  { number: "01", title: "Elige la base", text: "Seis siluetas y dieciocho variantes de color." },
  { number: "02", title: "Firma tu gorra", text: "Acabado, bordado y parche en tiempo real." },
  { number: "03", title: "Guarda y presume", text: "Tus diseños quedan en este dispositivo." },
];

function LabModelCard({ cap, width }: { cap: Cap; width: number }) {
  return (
    <PressableScale
      onPress={() => {
        haptics.tap();
        router.push(`/personalizar/${cap.slug}`);
      }}
      accessibilityLabel={`Personalizar ${cap.nombre}`}
      style={[styles.model, { width }]}
    >
      <View style={styles.modelMedia}>
        <Image
          source={cap.localImage}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={220}
        />
      </View>
      <View style={styles.modelCopy}>
        <AppText variant="bodyStrong" numberOfLines={1} style={styles.modelName}>
          {cap.nombre}
        </AppText>
        <AppText variant="detail" style={styles.modelPrice}>
          DESDE {formatPrice(lowestPrice(cap))}
        </AppText>
      </View>
      <View style={styles.modelArrow}>
        <Ionicons name="arrow-forward" size={13} color={colors.ink} />
      </View>
    </PressableScale>
  );
}

export default function LabScreen() {
  const { products } = useCatalogue();
  const designs = useDesignStore((state) => state.designs);
  const { width } = useWindowDimensions();
  const cardWidth = (Math.min(width, layout.maxContent + layout.screenPadding * 2) - layout.screenPadding * 2 - spacing.sm) / 2;
  const latest = designs[0];
  const latestCap = latest ? products.find((cap) => cap.slug === latest.capSlug) : undefined;

  return (
    <View style={styles.screen}>
      <TopBar title="CUSTOM LAB" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Reveal>
          <View style={styles.kickerRow}>
            <View style={styles.signal} />
            <AppText variant="detail" tone="accent" style={styles.kicker}>
              PERSONALIZACIÓN NATIVA
            </AppText>
          </View>
          <AppText style={styles.title}>TU FIRMA.{"\n"}TU GORRA.</AppText>
          <AppText variant="body" style={styles.subtitle}>
            Un laboratorio táctil para convertir una silueta en algo que solo
            existe contigo.
          </AppText>
        </Reveal>

        <Reveal delay={90}>
          <View style={styles.manifesto}>
            <View style={styles.manifestoGlow} />
            <View style={styles.manifestoCopy}>
              <Badge label="FASE 1 · NATIVO" tone="outline" />
              <AppText variant="h2" style={styles.manifestoTitle}>
                ACABADOS,{"\n"}BORDADO,{"\n"}ACTITUD.
              </AppText>
              <AppText variant="small" style={styles.manifestoText}>
                Arrastra, pellizca y elige. Cada gesto responde con háptica.
              </AppText>
              <Button
                title="Empezar ahora"
                icon="color-wand-outline"
                onPress={() => {
                  haptics.tap();
                  router.push("/personalizar/urban-cap-classic");
                }}
                style={styles.manifestoButton}
              />
            </View>
            <Image
              source={products[2]?.localImage ?? products[0]!.localImage}
              style={styles.manifestoCap}
              contentFit="contain"
              accessibilityElementsHidden
            />
          </View>
        </Reveal>

        {latest && latestCap ? (
          <Reveal delay={120}>
            <View style={styles.latestHeader}>
              <View>
                <AppText variant="detail" style={styles.sectionKicker}>
                  TU ÚLTIMA CREACIÓN
                </AppText>
                <AppText variant="h3">{latest.capName}</AppText>
              </View>
              <PressableScale
                onPress={() => {
                  haptics.tap();
                  router.push("/mis-disenos");
                }}
                accessibilityLabel="Ver todos mis diseños"
              >
                <AppText variant="label" tone="accent">
                  Ver todos ↗
                </AppText>
              </PressableScale>
            </View>
            <View style={styles.latestCard}>
              <DesignPreview
                cap={latestCap}
                height={190}
                finishHex={latest.finishHex}
                tintOpacity={latest.finishId === "noir" ? 0 : 0.4}
                embroidery={latest.embroidery}
                embroideryColor={latest.embroideryColor}
                patch={latest.patch}
              />
              <View style={styles.latestActions}>
                <Button
                  title="Editar"
                  variant="secondary"
                  onPress={() => router.push(`/personalizar/${latest.capSlug}?designId=${latest.id}`)}
                />
                <Button
                  title="Mis diseños"
                  variant="ghost"
                  onPress={() => router.push("/mis-disenos")}
                />
              </View>
            </View>
          </Reveal>
        ) : null}

        <View style={styles.sectionHeader}>
          <AppText variant="detail" style={styles.sectionKicker}>
            ELIGE TU BASE
          </AppText>
          <Badge label={`${products.length} MODELOS`} tone="outline" />
        </View>
        <View style={styles.grid}>
          {products.map((cap, index) => (
            <Reveal key={cap.id} delay={index * 40}>
              <LabModelCard cap={cap} width={cardWidth} />
            </Reveal>
          ))}
        </View>

        <View style={styles.steps}>
          <AppText variant="detail" style={styles.sectionKicker}>
            CÓMO FUNCIONA
          </AppText>
          {steps.map((step) => (
            <View key={step.number} style={styles.step}>
              <AppText style={styles.stepNumber}>{step.number}</AppText>
              <View style={styles.stepCopy}>
                <AppText variant="bodyStrong">{step.title}</AppText>
                <AppText variant="small">{step.text}</AppText>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.note}>
          <Ionicons name="phone-portrait-outline" size={16} color={colors.accent} />
          <AppText variant="detail" style={styles.noteText}>
            LOS DISEÑOS SE GUARDAN LOCALMENTE EN ESTE DISPOSITIVO. LA
            SINCRONIZACIÓN CON TU CUENTA LLEGA EN LA FASE 2.
          </AppText>
        </View>
        <View style={styles.bottomSpace} />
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
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: spacing.sm,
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
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 42,
    lineHeight: 40,
    letterSpacing: -2.2,
    color: colors.white,
    marginTop: spacing.sm,
  },
  subtitle: {
    maxWidth: 330,
    marginTop: spacing.sm,
  },
  manifesto: {
    marginTop: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "#0B0E08",
    overflow: "hidden",
    padding: spacing.lg,
    minHeight: 330,
  },
  manifestoGlow: {
    position: "absolute",
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: "rgba(219,248,138,0.08)",
    right: -60,
    top: -50,
  },
  manifestoCopy: {
    gap: spacing.sm,
    zIndex: 2,
  },
  manifestoTitle: {
    fontSize: 30,
    lineHeight: 30,
    letterSpacing: -1.2,
  },
  manifestoText: {
    maxWidth: 190,
  },
  manifestoButton: {
    alignSelf: "flex-start",
    marginTop: spacing.xs,
  },
  manifestoCap: {
    position: "absolute",
    width: 200,
    height: 150,
    right: -34,
    bottom: -10,
    transform: [{ rotate: "-8deg" }],
  },
  latestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  sectionKicker: {
    fontSize: 8,
    letterSpacing: 1.8,
    color: colors.muted,
    marginBottom: 3,
  },
  latestCard: {
    gap: spacing.sm,
  },
  latestActions: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  model: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.03)",
    overflow: "hidden",
  },
  modelMedia: {
    height: 124,
    backgroundColor: "#0A0C09",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  modelCopy: {
    padding: spacing.sm,
    gap: 2,
  },
  modelName: {
    fontSize: 13,
  },
  modelPrice: {
    fontSize: 7,
    letterSpacing: 0.8,
  },
  modelArrow: {
    position: "absolute",
    right: spacing.sm,
    top: spacing.sm,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  steps: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  step: {
    flexDirection: "row",
    gap: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingTop: spacing.md,
  },
  stepNumber: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 26,
    letterSpacing: -1.2,
    color: colors.accent,
    width: 42,
  },
  stepCopy: {
    flex: 1,
    gap: 2,
  },
  note: {
    flexDirection: "row",
    gap: spacing.sm,
    alignItems: "flex-start",
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.accentSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.accentLine,
  },
  noteText: {
    flex: 1,
    fontSize: 8,
    lineHeight: 13,
    letterSpacing: 1,
    color: colors.silver,
  },
  bottomSpace: {
    height: 120,
  },
});
