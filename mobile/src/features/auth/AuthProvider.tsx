import { useEffect } from "react";
import type { ReactNode } from "react";
import { supabase, supabaseEnabled } from "@/lib/supabase";
import { useAuthStore } from "@/features/auth/auth-store";

export function AuthProvider({ children }: { children: ReactNode }) {
  const setSession = useAuthStore((state) => state.setSession);
  const setReady = useAuthStore((state) => state.setReady);

  useEffect(() => {
    if (!supabaseEnabled || !supabase) {
      setReady(true);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSession(session);
      setReady(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [setReady, setSession]);

  return children;
}
