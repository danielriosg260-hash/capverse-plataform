import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function NotFoundScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["#141A0F", "#080A07", "#050505"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.glow} pointerEvents="none" />
      <View style={[styles.content, { paddingTop: insets.top + spacing.xxl }]}>
        <Badge label="404 · FUERA DE ÓRBITA" tone="outline" />
        <AppText style={styles.title}>ESTA{"\n"}PIEZA NO{"\n"}EXISTE.</AppText>
        <AppText variant="body" style={styles.copy}>
          La ruta que buscas no forma parte de la colección actual. Vuelve al
          inicio y sigue explorando.
        </AppText>
        <View style={styles.actions}>
          <Button
            title="Volver al inicio"
            icon="home-outline"
            onPress={() => router.replace("/")}
          />
          <Button
            title="Ver catálogo"
            variant="secondary"
            icon="grid-outline"
            onPress={() => router.replace("/catalogo")}
          />
        </View>
        <View style={styles.orb}>
          <Ionicons name="compass-outline" size={28} color={colors.accent} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ink,
    paddingHorizontal: spacing.lg,
  },
  glow: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(219,248,138,0.08)",
    top: -120,
    right: -100,
  },
  content: {
    flex: 1,
    maxWidth: 560,
    alignSelf: "center",
    width: "100%",
    gap: spacing.md,
  },
  title: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 46,
    lineHeight: 42,
    letterSpacing: -2.6,
    color: colors.white,
    marginTop: spacing.sm,
  },
  copy: {
    maxWidth: 330,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.xs,
    flexWrap: "wrap",
    marginTop: spacing.sm,
  },
  orb: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 1,
    borderColor: colors.accentLine,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
    marginBottom: spacing.xxl,
    alignSelf: "flex-end",
  },
});
