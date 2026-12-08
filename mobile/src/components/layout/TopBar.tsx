import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors, layout, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { IconButton } from "@/components/ui/IconButton";
import { PressableScale } from "@/components/ui/PressableScale";
import { useCommerceStore, cartCount } from "@/store/commerce-store";
import { useAppStore } from "@/store/app-store";
import { haptics } from "@/lib/haptics";

interface Props {
  title?: string;
  back?: boolean;
  floating?: boolean;
  showCart?: boolean;
  showWordmark?: boolean;
}

export function TopBar({
  title,
  back = false,
  floating = false,
  showCart = true,
  showWordmark = true,
}: Props) {
  const insets = useSafeAreaInsets();
  const cart = useCommerceStore((state) => state.cart);
  const openMenu = useAppStore((state) => state.openMenu);
  const count = cartCount(cart);

  return (
    <View
      style={[
        styles.wrapper,
        floating ? styles.floating : null,
        { paddingTop: insets.top + (floating ? 8 : 6) },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.side}>
          {back ? (
            <IconButton
              icon="chevron-back"
              label="Volver"
              onPress={() => {
                haptics.tap();
                if (router.canGoBack()) router.back();
                else router.replace("/");
              }}
            />
          ) : showWordmark ? (
            <PressableScale
              onPress={() => {
                haptics.tap();
                router.navigate("/");
              }}
              accessibilityLabel="CAPVERSE, inicio"
              hitSlop={8}
            >
              <AppText style={styles.wordmark}>
                CAPVERSE<AppText style={styles.dot}>.</AppText>
              </AppText>
            </PressableScale>
          ) : null}
        </View>
        <View style={styles.center} pointerEvents="none">
          {title ? (
            <AppText variant="label" tone="silver" numberOfLines={1} style={styles.title}>
              {title}
            </AppText>
          ) : null}
        </View>
        <View style={[styles.side, styles.right]}>
          <IconButton
            icon="menu"
            label="Abrir menú"
            onPress={() => {
              haptics.tap();
              openMenu();
            }}
          />
          {showCart ? (
            <IconButton
              icon="bag-handle-outline"
              label="Abrir bolsa"
              badge={count}
              onPress={() => {
                haptics.tap();
                router.push("/carrito");
              }}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    zIndex: 20,
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.xs,
  },
  floating: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  row: {
    minHeight: layout.headerHeight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  side: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  right: {
    justifyContent: "flex-end",
  },
  center: {
    position: "absolute",
    left: 70,
    right: 70,
    alignItems: "center",
  },
  title: {
    fontSize: 10,
    letterSpacing: 1.6,
  },
  wordmark: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 19,
    letterSpacing: -1.1,
    color: colors.white,
  },
  dot: {
    color: colors.accent,
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 19,
  },
});
