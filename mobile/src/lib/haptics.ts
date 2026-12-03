import { Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { useAppStore } from "@/store/app-store";

async function run(action: () => Promise<void>): Promise<void> {
  if (Platform.OS === "web") return;
  if (!useAppStore.getState().hapticsEnabled) return;
  try {
    await action();
  } catch {
    /* Devices without a haptic engine must never break the UI. */
  }
}

export const haptics = {
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  select: () => run(() => Haptics.selectionAsync()),
  medium: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  heavy: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
