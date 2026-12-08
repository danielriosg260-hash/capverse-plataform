import { useEffect } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import {
  ArchivoBlack_400Regular,
} from "@expo-google-fonts/archivo-black";
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import { colors } from "@/theme";
import { CatalogueProvider } from "@/features/catalogue/CatalogueProvider";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { WelcomeOverlay } from "@/components/welcome/WelcomeOverlay";
import { MenuSheet } from "@/components/layout/MenuSheet";
import { ToastHost } from "@/components/ui/ToastHost";
import { useAppStore } from "@/store/app-store";

void SplashScreen.preventAutoHideAsync().catch(() => {
  /* Splash can already be hidden during fast refresh. */
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    ArchivoBlack_400Regular,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  const hydrated = useAppStore((state) => state.hydrated);
  const setHydrated = useAppStore((state) => state.setHydrated);
  const ready = (fontsLoaded || Boolean(fontError)) && hydrated;

  useEffect(() => {
    if (useAppStore.persist.hasHydrated()) setHydrated(true);
    const unsubscribe = useAppStore.persist.onFinishHydration(() => setHydrated(true));
    const fallback = setTimeout(() => setHydrated(true), 1800);
    return () => {
      unsubscribe();
      clearTimeout(fallback);
    };
  }, [setHydrated]);

  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync().catch(() => {
      /* Already hidden. */
    });
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <CatalogueProvider>
          <AuthProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.ink },
                animation: "slide_from_right",
              }}
            >
              <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
              <Stack.Screen name="producto/[slug]" />
              <Stack.Screen name="personalizar/[slug]" />
              <Stack.Screen
                name="carrito"
                options={{ presentation: "modal", animation: "slide_from_bottom" }}
              />
              <Stack.Screen name="mis-disenos" />
              <Stack.Screen name="pedidos" />
              <Stack.Screen name="pedido/[id]" />
              <Stack.Screen name="probador" />
              <Stack.Screen name="editorial" />
              <Stack.Screen name="cap-dash" />
              <Stack.Screen name="+not-found" options={{ animation: "fade" }} />
            </Stack>
            <WelcomeOverlay />
            <MenuSheet />
            <ToastHost />
          </AuthProvider>
        </CatalogueProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ink,
  },
});
