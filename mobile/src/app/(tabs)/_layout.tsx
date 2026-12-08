import { Tabs } from "expo-router/js-tabs";
import { colors } from "@/theme";
import { TabBar } from "@/components/layout/TabBar";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.ink },
        lazy: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Inicio" }} />
      <Tabs.Screen name="catalogo" options={{ title: "Catálogo" }} />
      <Tabs.Screen name="lab" options={{ title: "Lab" }} />
      <Tabs.Screen name="favoritos" options={{ title: "Favoritos" }} />
      <Tabs.Screen name="cuenta" options={{ title: "Cuenta" }} />
    </Tabs>
  );
}
