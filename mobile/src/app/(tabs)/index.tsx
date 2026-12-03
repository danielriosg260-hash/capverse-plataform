import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { colors, layout, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { Hero } from "@/components/home/Hero";
import { Marquee } from "@/components/home/Marquee";
import { CollectionRail } from "@/components/home/CollectionRail";
import { IdentityStage } from "@/components/home/IdentityStage";
import { EditorialStrip } from "@/components/home/EditorialStrip";
import { DashTeaser } from "@/components/home/DashTeaser";
import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";
import { router } from "expo-router";
import { haptics } from "@/lib/haptics";

export default function HomeScreen() {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  return (
    <View style={styles.screen}>
      <TopBar floating />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={styles.content}
      >
        <Hero scrollY={scrollY} />
        <Marquee />
        <CollectionRail />
        <View style={styles.interlude}>
          <AppText variant="detail" tone="accent" style={styles.interludeKicker}>
            EL DROP
          </AppText>
          <AppText variant="body" align="center" style={styles.interludeText}>
            No vendemos gorras.{"\n"}
            <AppText variant="bodyStrong">Producimos identidad.</AppText>
          </AppText>
        </View>
        <IdentityStage />
        <EditorialStrip />
        <DashTeaser />
        <View style={styles.footer}>
          <AppText style={styles.footerWordmark}>
            CAPVERSE<AppText style={styles.footerDot}>.</AppText>
          </AppText>
          <AppText variant="detail" style={styles.footerTag}>
            BEYOND THE CAP
          </AppText>
          <View style={styles.footerLinks}>
            <PressableScale
              onPress={() => {
                haptics.tap();
                router.push("/editorial");
              }}
              accessibilityLabel="Abrir editorial"
            >
              <AppText variant="label" tone="silver">
                Editorial
              </AppText>
            </PressableScale>
            <PressableScale
              onPress={() => {
                haptics.tap();
                router.push("/cuenta");
              }}
              accessibilityLabel="Abrir cuenta"
            >
              <AppText variant="label" tone="silver">
                Cuenta
              </AppText>
            </PressableScale>
            <PressableScale
              onPress={() => {
                haptics.tap();
                router.push("/cap-dash");
              }}
              accessibilityLabel="Abrir CAP DASH"
            >
              <AppText variant="label" tone="silver">
                CAP DASH
              </AppText>
            </PressableScale>
          </View>
          <View style={styles.footerBottom}>
            <AppText variant="detail" style={styles.footerMeta}>
              FASE 1 · 2026
            </AppText>
            <AppText variant="detail" style={styles.footerMeta}>
              HECHO EN BOGOTÁ
            </AppText>
          </View>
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
  content: {
    paddingBottom: 0,
  },
  interlude: {
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing.xl,
    alignItems: "center",
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    marginHorizontal: layout.screenPadding,
  },
  interludeKicker: {
    fontSize: 8,
    letterSpacing: 2.4,
  },
  interludeText: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.silver,
  },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.xxl,
    paddingBottom: 118,
  },
  footerWordmark: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 34,
    letterSpacing: -2,
    color: colors.white,
  },
  footerDot: {
    color: colors.accent,
  },
  footerTag: {
    fontSize: 8,
    letterSpacing: 2.4,
    color: colors.muted,
    marginTop: 2,
  },
  footerLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.lg,
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  footerBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xl,
  },
  footerMeta: {
    fontSize: 7,
    letterSpacing: 1.2,
    color: colors.muted,
  },
});
