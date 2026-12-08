import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type ToastTone = "success" | "info" | "error";

export interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

interface AppState {
  welcomeSeen: boolean;
  hapticsEnabled: boolean;
  hydrated: boolean;
  menuOpen: boolean;
  toast: ToastMessage | null;
  markWelcomeSeen: () => void;
  replayWelcome: () => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setHydrated: (hydrated: boolean) => void;
  openMenu: () => void;
  closeMenu: () => void;
  showToast: (message: string, tone?: ToastTone) => void;
  dismissToast: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      welcomeSeen: false,
      hapticsEnabled: true,
      hydrated: false,
      menuOpen: false,
      toast: null,
      markWelcomeSeen: () => set({ welcomeSeen: true }),
      replayWelcome: () => set({ welcomeSeen: false }),
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
      setHydrated: (hydrated) => set({ hydrated }),
      openMenu: () => set({ menuOpen: true }),
      closeMenu: () => set({ menuOpen: false }),
      showToast: (message, tone = "success") =>
        set({ toast: { id: Date.now(), message, tone } }),
      dismissToast: () => {
        if (get().toast) set({ toast: null });
      },
    }),
    {
      name: "capverse-app-v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        welcomeSeen: state.welcomeSeen,
        hapticsEnabled: state.hapticsEnabled,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
