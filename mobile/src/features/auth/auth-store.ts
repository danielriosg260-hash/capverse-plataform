import { create } from "zustand";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { authErrorMessage } from "@/features/auth/auth-errors";

const authRedirectUrl = "capverse://cuenta";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthState {
  session: Session | null;
  user: User | null;
  ready: boolean;
  busy: boolean;
  signingOut: boolean;
  recoveryRequired: boolean;
  error: string | null;
  notice: string | null;
  setSession: (session: Session | null) => void;
  setReady: (ready: boolean) => void;
  setError: (error: string | null) => void;
  setNotice: (notice: string | null) => void;
  setRecoveryRequired: (required: boolean) => void;
  clearFeedback: () => void;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string, confirmation: string) => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  changePassword: (password: string, confirmation: string) => Promise<boolean>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  session: null,
  user: null,
  ready: false,
  busy: false,
  signingOut: false,
  recoveryRequired: false,
  error: null,
  notice: null,
  setSession: (session) => set({ session, user: session?.user ?? null }),
  setReady: (ready) => set({ ready }),
  setError: (error) => set({ error }),
  setNotice: (notice) => set({ notice }),
  setRecoveryRequired: (recoveryRequired) => set({ recoveryRequired }),
  clearFeedback: () => set({ error: null, notice: null }),
  signIn: async (email, password) => {
    if (get().busy) return false;
    set({ busy: true, error: null, notice: null });
    try {
      if (!supabase) {
        set({ error: "Supabase no está configurado en esta compilación." });
        return false;
      }
      if (!emailPattern.test(email.trim()) || password.length === 0) {
        set({ error: "Escribe un correo válido y tu contraseña." });
        return false;
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        set({ error: authErrorMessage(error) });
        return false;
      }
      return true;
    } catch (error) {
      set({ error: authErrorMessage(error) });
      return false;
    } finally {
      set({ busy: false });
    }
  },
  signUp: async (email, password, confirmation) => {
    if (get().busy) return false;
    set({ busy: true, error: null, notice: null });
    try {
      if (!supabase) {
        set({ error: "Supabase no está configurado en esta compilación." });
        return false;
      }
      if (!emailPattern.test(email.trim())) {
        set({ error: "Escribe un correo válido." });
        return false;
      }
      if (password.length < 8) {
        set({ error: "Usa una contraseña de al menos 8 caracteres." });
        return false;
      }
      if (password !== confirmation) {
        set({ error: "Las contraseñas no coinciden." });
        return false;
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: authRedirectUrl },
      });
      if (error) {
        set({ error: authErrorMessage(error) });
        return false;
      }
      set({
        notice: data.session
          ? "Cuenta creada. Ya puedes explorar CAPVERSE."
          : "Revisa tu correo para confirmar la cuenta y luego inicia sesión.",
      });
      return true;
    } catch (error) {
      set({ error: authErrorMessage(error) });
      return false;
    } finally {
      set({ busy: false });
    }
  },
  resetPassword: async (email) => {
    if (get().busy) return false;
    set({ busy: true, error: null, notice: null });
    try {
      if (!supabase) {
        set({ error: "Supabase no está configurado en esta compilación." });
        return false;
      }
      if (!emailPattern.test(email.trim())) {
        set({ error: "Escribe un correo válido." });
        return false;
      }
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: authRedirectUrl,
      });
      if (error) {
        set({ error: authErrorMessage(error) });
        return false;
      }
      set({
        notice: "Si el correo tiene una cuenta, recibirás un enlace de recuperación.",
      });
      return true;
    } catch (error) {
      set({ error: authErrorMessage(error) });
      return false;
    } finally {
      set({ busy: false });
    }
  },
  changePassword: async (password, confirmation) => {
    if (get().busy) return false;
    set({ busy: true, error: null, notice: null });
    try {
      if (!supabase) {
        set({ error: "Supabase no está configurado en esta compilación." });
        return false;
      }
      if (!get().session) {
        set({ error: "Inicia sesión con un enlace válido antes de cambiar tu contraseña." });
        return false;
      }
      if (password.length < 8) {
        set({ error: "Usa una contraseña de al menos 8 caracteres." });
        return false;
      }
      if (password !== confirmation) {
        set({ error: "Las contraseñas no coinciden." });
        return false;
      }
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        set({ error: authErrorMessage(error) });
        return false;
      }
      set({
        recoveryRequired: false,
        notice: "Tu contraseña se actualizó correctamente.",
      });
      return true;
    } catch (error) {
      set({ error: authErrorMessage(error) });
      return false;
    } finally {
      set({ busy: false });
    }
  },
  signOut: async () => {
    if (get().busy) return;
    set({ busy: true, signingOut: true, error: null, notice: null });
    try {
      if (!supabase) {
        set({ session: null, user: null, notice: "Has cerrado sesión." });
        return;
      }
      const { error } = await supabase.auth.signOut({ scope: "local" });
      set({
        ...(error
          ? { notice: "Sesión cerrada en este dispositivo; no se confirmó la revocación remota." }
          : { notice: "Has cerrado sesión." }),
        recoveryRequired: false,
      });
    } catch (error) {
      set({ error: authErrorMessage(error) });
    } finally {
      set({ busy: false, signingOut: false });
    }
  },
}));
