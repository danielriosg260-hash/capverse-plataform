import "react-native-url-polyfill/auto";
import { AppState, type AppStateStatus } from "react-native";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";
import { secureStorage } from "@/lib/secure-storage";

export const supabaseEnabled = isSupabaseConfigured;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(env.supabaseUrl, env.supabaseKey, {
      auth: {
        storage: secureStorage,
        flowType: "pkce",
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
      global: {
        headers: { "x-application-name": "capverse-mobile" },
      },
    })
  : null;

if (supabase) {
  const handleAppState = (state: AppStateStatus) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  };
  AppState.addEventListener("change", handleAppState);
  if (AppState.currentState === "active") supabase.auth.startAutoRefresh();
}
