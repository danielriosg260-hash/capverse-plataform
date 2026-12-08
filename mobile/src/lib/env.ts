export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "",
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "",
  dropAt: process.env.EXPO_PUBLIC_DROP_AT?.trim() ?? "",
} as const;

export const isSupabaseConfigured = Boolean(
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(env.supabaseUrl) && env.supabaseKey.length > 20,
);
