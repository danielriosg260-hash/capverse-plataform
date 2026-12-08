import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  useWindowDimensions,
  View,
} from "react-native";
import { router, type Href } from "expo-router";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, motion, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { PressableScale } from "@/components/ui/PressableScale";
import { Glass } from "@/components/ui/Glass";
import { useAppStore } from "@/store/app-store";
import { cartCount, useCommerceStore } from "@/store/commerce-store";
import { useDesignStore } from "@/store/design-store";
import { haptics } from "@/lib/haptics";

interface MenuLink {
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  href: Href;
  accent?: boolean;
  badge?: number;
  tag?: string;
}

function MenuTile({ item, onNavigate }: { item: MenuLink; onNavigate: (href: Href) => void }) {
  return (
    <PressableScale
      onPress={() => onNavigate(item.href)}
      accessibilityLabel={`${item.label}. ${item.description}`}
      style={[styles.tile, item.accent ? styles.tileAccent : null]}
    >
      <View style={styles.tileTop}>
        <View style={[styles.tileIcon, item.accent ? styles.tileIconAccent : null]}>
          <Ionicons
            name={item.icon}
            size={19}
            color={item.accent ? colors.ink : colors.accent}
          />
        </View>
        {item.badge && item.badge > 0 ? (
          <Badge label={String(item.badge)} tone={item.accent ? "outline" : "muted"} />
        ) : item.tag ? (
          <Badge label={item.tag} tone={item.accent ? "outline" : "muted"} />
        ) : (
          <Ionicons
            name="arrow-up-outline"
            size={16}
            color={item.accent ? colors.ink : colors.muted}
            style={{ transform: [{ rotate: "45deg" }] }}
          />
        )}
      </View>
      <AppText variant="h3" style={item.accent ? styles.tileTitleAccent : null}>
        {item.label}
      </AppText>
      <AppText
        variant="small"
        style={[styles.tileDescription, item.accent ? styles.tileDescriptionAccent : null]}
      >
        {item.description}
      </AppText>
    </PressableScale>
  );
}

export function MenuSheet() {
  const open = useAppStore((state) => state.menuOpen);
  const close = useAppStore((state) => state.closeMenu);
  const replayWelcome = useAppStore((state) => state.replayWelcome);
  const hapticsEnabled = useAppStore((state) => state.hapticsEnabled);
  const setHapticsEnabled = useAppStore((state) => state.setHapticsEnabled);
  const cart = useCommerceStore((state) => state.cart);
  const designs = useDesignStore((state) => state.designs);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(false);

  const progress = useSharedValue(0);
  const dragY = useSharedValue(0);
  const startY = useSharedValue(0);
  const sheetHeight = Math.min(height * 0.9, 760);

  useEffect(() => {
    if (open) {
      setMounted(true);
      progress.value = withSpring(1, motion.spring);
      dragY.value = 0;
    } else if (mounted) {
      progress.value = withTiming(0, { duration: 210 }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [dragY, mounted, open, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value * 0.72,
  }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * sheetHeight + dragY.value }],
  }));

  const pan = Gesture.Pan()
    .activeOffsetY(6)
    .onBegin(() => {
      startY.value = dragY.value;
    })
    .onUpdate((event) => {
      dragY.value = Math.max(0, startY.value + event.translationY);
    })
    .onEnd((event) => {
      if (event.translationY > 110 || event.velocityY > 900) {
        runOnJS(close)();
        dragY.value = 0;
      } else {
        dragY.value = withSpring(0, motion.spring);
      }
    });

  if (!mounted) return null;

  const items: MenuLink[] = [
    {
      label: "Bolsa",
      description: "Tu selección lista para el siguiente paso.",
      icon: "bag-handle-outline",
      href: "/carrito",
      badge: cartCount(cart),
    },
    {
      label: "Mis diseños",
      description: "Tus combinaciones guardadas en este dispositivo.",
      icon: "layers-outline",
      href: "/mis-disenos",
      badge: designs.length,
    },
    {
      label: "Mis pedidos",
      description: "Historial de pedidos registrados sin cobro.",
      icon: "receipt-outline",
      href: "/pedidos",
    },
    {
      label: "Probador",
      description: "Encuentra encuadre, escala y actitud.",
      icon: "scan-outline",
      href: "/probador",
    },
    {
      label: "Editorial",
      description: "La historia detrás de cada silueta.",
      icon: "book-outline",
      href: "/editorial",
    },
    {
      label: "CAP DASH",
      description: "El próximo capítulo de CAPVERSE.",
      icon: "game-controller-outline",
      href: "/cap-dash",
      accent: true,
      tag: "PRONTO",
    },
    {
      label: "Mi cuenta",
      description: "Sesión, favoritos y preferencias.",
      icon: "person-outline",
      href: "/cuenta",
    },
  ];

  const navigate = (href: Href) => {
    haptics.tap();
    close();
    router.push(href);
  };

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      presentationStyle="overFullScreen"
      onRequestClose={close}
    >
      <View style={styles.root}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú"
        >
          <Animated.View style={[styles.backdrop, backdropStyle]} />
        </Pressable>

        <GestureDetector gesture={pan}>
          <Animated.View
            accessibilityViewIsModal
            accessibilityLabel="Menú CAPVERSE"
            style={[
              styles.sheet,
              {
                height: sheetHeight,
                paddingBottom: Math.max(insets.bottom, spacing.md),
              },
              sheetStyle,
            ]}
          >
            <Glass style={StyleSheet.absoluteFill} intensity={60} />
            <View style={styles.handle} />
            <View style={styles.sheetHeader}>
              <View>
                <AppText variant="detail" tone="accent" style={styles.kicker}>
                  EXPLORA
                </AppText>
                <AppText variant="h1">Menú</AppText>
              </View>
              <PressableScale
                onPress={close}
                accessibilityLabel="Cerrar menú"
                style={styles.close}
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color={colors.white} />
              </PressableScale>
            </View>

            <View style={styles.grid}>
              {items.map((item) => (
                <MenuTile key={item.label} item={item} onNavigate={navigate} />
              ))}
            </View>

            <View style={styles.section}>
              <AppText variant="detail" style={styles.sectionTitle}>
                EXPERIENCIA
              </AppText>
              <View style={styles.settingRow}>
                <View style={styles.settingCopy}>
                  <AppText variant="bodyStrong">Respuesta háptica</AppText>
                  <AppText variant="small">Vibración sutil al interactuar.</AppText>
                </View>
                <Switch
                  value={hapticsEnabled}
                  onValueChange={(value) => {
                    setHapticsEnabled(value);
                    if (value) haptics.select();
                  }}
                  trackColor={{ false: "#2B2F29", true: colors.accent }}
                  thumbColor={colors.white}
                  ios_backgroundColor="#2B2F29"
                  accessibilityLabel="Activar respuesta háptica"
                />
              </View>
              <PressableScale
                onPress={() => {
                  haptics.tap();
                  replayWelcome();
                  close();
                  router.navigate("/");
                }}
                accessibilityLabel="Repetir la introducción de bienvenida"
                style={styles.replay}
              >
                <View style={styles.replayIcon}>
                  <Ionicons name="play-outline" size={16} color={colors.accent} />
                </View>
                <View style={styles.settingCopy}>
                  <AppText variant="bodyStrong">Repetir bienvenida</AppText>
                  <AppText variant="small">Vuelve a ver la entrada cinematográfica.</AppText>
                </View>
                <Ionicons name="chevron-forward" size={17} color={colors.muted} />
              </PressableScale>
            </View>

            <View style={styles.footer}>
              <AppText variant="detail" style={styles.footerText}>
                CAPVERSE MOBILE · FASE 1
              </AppText>
              <AppText variant="detail" style={styles.footerText}>
                BEYOND THE CAP
              </AppText>
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#000000",
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
    overflow: "hidden",
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
  },
  handle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(245,246,250,0.24)",
    marginBottom: spacing.md,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
  },
  kicker: {
    fontSize: 9,
    letterSpacing: 2.1,
    marginBottom: 2,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  tile: {
    width: "48%",
    flexGrow: 1,
    minHeight: 132,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.035)",
    padding: spacing.md,
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  tileAccent: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  tileIconAccent: {
    backgroundColor: "rgba(5,5,5,0.12)",
  },
  tileTitleAccent: {
    color: colors.ink,
  },
  tileDescription: {
    fontSize: 11,
    lineHeight: 15,
  },
  tileDescriptionAccent: {
    color: "rgba(5,5,5,0.62)",
  },
  section: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 9,
    letterSpacing: 2,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  settingCopy: {
    flex: 1,
    gap: 2,
  },
  replay: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 56,
  },
  replayIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    marginTop: "auto",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: spacing.md,
  },
  footerText: {
    fontSize: 8,
    letterSpacing: 1.4,
    color: colors.muted,
  },
});
