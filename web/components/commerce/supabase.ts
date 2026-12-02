import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const cloudEnabled = Boolean(url && key);
let client: SupabaseClient | undefined;

export function cloud() {
  if (!url || !key) throw Error("Configura Supabase para usar tu cuenta.");
  return client ??= createClient(url, key);
}

export function useAccount() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    if (!cloudEnabled) return;
    const { data } = cloud().auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}
