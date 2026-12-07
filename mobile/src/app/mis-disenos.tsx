import { Alert, ScrollView, Share, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PressableScale } from "@/components/ui/PressableScale";
import { DesignPreview } from "@/components/designs/DesignPreview";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { useDesignStore } from "@/store/design-store";
import { useAppStore } from "@/store/app-store";
import { formatDate } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import type { SavedDesign } from "@/types/design";
import type { Cap } from "@/types/cap";

function DesignCard({
  design,
  cap,
  highlighted,
}: {
  design: SavedDesign;
  cap: Cap;
  highlighted: boolean;
}) {
  const duplicate = useDesignStore((state) => state.duplicateDesign);
  const remove = useDesignStore((state) => state.deleteDesign);
  const showToast = useAppStore((state) => state.showToast);

  const confirmDelete = () => {
    haptics.warning();
    Alert.alert(
      "Eliminar diseño",
      `“${design.designName ?? design.capName}” se quitará de este dispositivo. Una copia respaldada puede seguir en tu cuenta; esta acción no la elimina de Web.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => {
            remove(design.id);
            haptics.success();
            showToast("Diseño eliminado");
          },
        },
      ],
    );
  };

  const share = async () => {
    haptics.tap();
    try {
      await Share.share({
        message: `Mi diseño CAPVERSE: ${design.designName ?? design.capName} · ${design.finishName}${
          design.embroidery ? ` · “${design.embroidery}”` : ""
        }${design.patch ? " · parche CV" : ""}. Creado en el Custom Lab.`,
        title: "Mi diseño CAPVERSE",
      });
    } catch {
      showToast("No se pudo abrir el menú para compartir", "error");
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.previewWrap}>
        <DesignPreview
          cap={cap}
          height={220}
          finishHex={design.finishHex}
          tintOpacity={design.finishId === "noir" ? 0 : 0.4}
          embroidery={design.embroidery}
          embroideryColor={design.embroideryColor}
          patch={design.patch}
        />
        <View style={styles.cardBadges}>
          <Badge label={design.finishName.toLocaleUpperCase("es-CO")} tone="outline" />
          {highlighted ? <Badge label="RECIÉN GUARDADO" /> : null}
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.cardHead}>
          <View style={styles.flex}>
            <AppText variant="h3" numberOfLines={1}>
              {design.designName ?? design.capName}
            </AppText>
            <AppText variant="detail" numberOfLines={1}>
              {design.finishName}
              {design.embroidery ? ` · “${design.embroidery}”` : ""}
              {design.patch ? " · PATCH" : ""}
            </AppText>
          </View>
          <AppText variant="detail" style={styles.date}>
            {formatDate(design.updatedAt)}
          </AppText>
        </View>

        <View style={styles.cardActions}>
          <PressableScale
            onPress={() => {
              haptics.tap();
              router.push(`/personalizar/${design.capSlug}?designId=${design.id}`);
            }}
            accessibilityLabel={`Editar ${design.designName ?? design.capName}`}
            style={[styles.action, styles.actionPrimary]}
          >
            <Ionicons name="create-outline" size={15} color={colors.ink} />
            <AppText variant="detail" style={styles.actionPrimaryText}>
              EDITAR
            </AppText>
          </PressableScale>
          <PressableScale
            onPress={() => {
              const id = duplicate(design.id);
              if (!id) return;
              haptics.success();
              showToast("Diseño duplicado");
            }}
            accessibilityLabel={`Duplicar ${design.designName ?? design.capName}`}
            style={styles.action}
          >
            <Ionicons name="copy-outline" size={15} color={colors.silver} />
            <AppText variant="detail" style={styles.actionText}>
              DUPLICAR
            </AppText>
          </PressableScale>
          <PressableScale
            onPress={() => void share()}
            accessibilityLabel={`Compartir ${design.designName ?? design.capName}`}
            style={styles.iconAction}
          >
            <Ionicons name="share-social-outline" size={16} color={colors.silver} />
          </PressableScale>
          <PressableScale
            onPress={confirmDelete}
            accessibilityLabel={`Eliminar ${design.designName ?? design.capName}`}
            style={styles.iconAction}
          >
            <Ionicons name="trash-outline" size={16} color={colors.muted} />
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

export default function SavedDesignsScreen() {
  const insets = useSafeAreaInsets();
  const designs = useDesignStore((state) => state.designs);
  const { products } = useCatalogue();
  const { highlight } = useLocalSearchParams<{ highlight?: string }>();

  return (
    <View style={styles.screen}>
      <TopBar back title="MIS DISEÑOS" showCart={false} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
      >
        <View style={styles.head}>
          <View style={styles.kickerRow}>
            <View style={styles.signal} />
            <AppText variant="detail" tone="accent" style={styles.kicker}>
              CUSTOM LAB
            </AppText>
            <Badge label={`${designs.length} GUARDADOS`} tone="outline" />
          </View>
          <AppText style={styles.title}>MIS DISEÑOS.</AppText>
          <AppText variant="body" style={styles.subtitle}>
            Tus combinaciones viven en este dispositivo. Edita, duplica o
            comparte lo que ya es tuyo.
          </AppText>
          <View style={styles.headActions}>
            <Button
              title="Nuevo diseño"
              icon="add"
              onPress={() => {
                haptics.tap();
                router.push("/lab");
              }}
            />
            <Button
              title="Probador"
              variant="secondary"
              icon="scan-outline"
              onPress={() => {
                haptics.tap();
                router.push("/probador");
              }}
            />
          </View>
        </View>

        {designs.length === 0 ? (
          <EmptyState
            icon="layers-outline"
            title="Tu archivo está en blanco"
            description="Abre el Custom Lab, elige una silueta y firma tu primera gorra. Aquí se guardará automáticamente."
            actionLabel="Crear mi primer diseño"
            onAction={() => {
              haptics.tap();
              router.push("/lab");
            }}
          />
        ) : (
          <View style={styles.list}>
            {designs.map((design) => {
              const cap = products.find((item) => item.slug === design.capSlug);
              if (!cap) return null;
              return (
                <DesignCard
                  key={design.id}
                  design={design}
                  cap={cap}
                  highlighted={highlight === design.id}
                />
              );
            })}
          </View>
        )}

        <View style={styles.note}>
          <Ionicons name="phone-portrait-outline" size={15} color={colors.muted} />
          <AppText variant="detail" style={styles.noteText}>
            TUS DISEÑOS SE GUARDAN POR CUENTA EN ESTE DISPOSITIVO. NO SE
            SINCRONIZAN ENTRE DISPOSITIVOS.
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
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    paddingTop: spacing.sm,
    gap: spacing.lg,
  },
  head: {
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
    flex: 1,
    fontSize: 9,
    letterSpacing: 1.8,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 42,
    lineHeight: 40,
    letterSpacing: -2.2,
    color: colors.white,
  },
  subtitle: {
    maxWidth: 350,
  },
  headActions: {
    flexDirection: "row",
    gap: spacing.xs,
    flexWrap: "wrap",
    marginTop: spacing.xs,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
    overflow: "hidden",
  },
  previewWrap: {
    position: "relative",
  },
  cardBadges: {
    position: "absolute",
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: "row",
    gap: spacing.xs,
    flexWrap: "wrap",
  },
  cardBody: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  date: {
    fontSize: 8,
    letterSpacing: 0.4,
    paddingTop: 3,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flexWrap: "wrap",
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 40,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  actionPrimary: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  actionPrimaryText: {
    color: colors.ink,
    fontSize: 8,
    letterSpacing: 1,
  },
  actionText: {
    fontSize: 8,
    letterSpacing: 1,
  },
  iconAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  noteText: {
    flex: 1,
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.8,
  },
});
