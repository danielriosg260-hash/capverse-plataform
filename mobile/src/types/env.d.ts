/// <reference types="expo/types" />

declare const process: {
  env: {
    EXPO_PUBLIC_SUPABASE_URL?: string;
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
    EXPO_PUBLIC_DROP_AT?: string;
    NODE_ENV?: "development" | "production" | "test";
  };
};
