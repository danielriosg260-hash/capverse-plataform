import { create } from "zustand";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { authErrorMessage } from "@/features/auth/auth-errors";

interface AuthState {
  session: Session | null;
  user: User | null;
  ready: boolean;
  busy: boolean;
  error: string | null;
  notice: string | null;
  setSession: (session: Session | null) => void;
  setReady: (ready: boolean) => void;
  clearFeedback: () => void;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string) => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
  session: null,
  user: null,
  ready: false,
  busy: false,
  error: null,
  notice: null,
  setSession: (session) => set({ session, user: session?.user ?? null }),
  setReady: (ready) => set({ ready }),
  clearFeedback: () => set({ error: null, notice: null }),
  signIn: async (email, password) => {
    set({ busy: true, error: null, notice: null });
    if (!supabase) {
      set({ busy: false, error: "Supabase no está configurado en esta compilación." });
      return false;
    }
    if (!email.includes("@") || password.length < 1) {
      set({ busy: false, error: "Escribe un correo válido y tu contraseña." });
      return false;
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      set({ busy: false, error: authErrorMessage(error) });
      return false;
    }
    set({ busy: false, session: data.session, user: data.user, error: null });
    return true;
  },
  signUp: async (email, password) => {
    set({ busy: true, error: null, notice: null });
    if (!supabase) {
      set({ busy: false, error: "Supabase no está configurado en esta compilación." });
      return false;
    }
    if (!email.includes("@")) {
      set({ busy: false, error: "Escribe un correo válido." });
      return false;
    }
    if (password.length < 8) {
      set({ busy: false, error: "Usa una contraseña de al menos 8 caracteres." });
      return false;
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) {
      set({ busy: false, error: authErrorMessage(error) });
      return false;
    }
    set({
      busy: false,
      session: data.session,
      user: data.user,
      notice: data.session
        ? "Cuenta creada. Ya puedes explorar CAPVERSE."
        : "Revisa tu correo para confirmar la cuenta y luego inicia sesión.",
    });
    return true;
  },
  signOut: async () => {
    set({ busy: true, error: null, notice: null });
    if (supabase) await supabase.auth.signOut();
    set({ busy: false, session: null, user: null });
  },
  resetPassword: async (email) => {
    set({ busy: true, error: null, notice: null });
    if (!supabase) {
      set({ busy: false, error: "Supabase no está configurado en esta compilación." });
      return false;
    }
    if (!email.includes("@")) {
      set({ busy: false, error: "Escribe un correo válido." });
      return false;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: "capverse://cuenta",
    });
    if (error) {
      set({ busy: false, error: authErrorMessage(error) });
      return false;
    }
    set({
      busy: false,
      notice: "Si el correo tiene una cuenta, recibirás un enlace de recuperación.",
    });
    return true;
  },
}));
