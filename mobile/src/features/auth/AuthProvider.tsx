import { useEffect } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import type { ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { AppText } from "@/components/ui/AppText";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { parseAuthCallback } from "@/features/auth/auth-links";
import { useAuthStore } from "@/features/auth/auth-store";
import { supabase } from "@/lib/supabase";
import { hydrateAccountData } from "@/store/account-data";
import { colors, spacing } from "@/theme";

export function AuthProvider({ children }: { children: ReactNode }) {
  const ready = useAuthStore((state) => state.ready);
  const setSession = useAuthStore((state) => state.setSession);
  const setReady = useAuthStore((state) => state.setReady);
  const setError = useAuthStore((state) => state.setError);
  const setNotice = useAuthStore((state) => state.setNotice);
  const setRecoveryRequired = useAuthStore((state) => state.setRecoveryRequired);

  useEffect(() => {
    let active = true;
    let hydratedUserId: string | null | undefined;
    let requestedUserId: string | null | undefined;
    let latestSession: Session | null = null;
    let lastKnownUserId: string | null = null;
    let lastHandledUrl: string | null = null;
    let sessionQueue: Promise<void> = Promise.resolve();

    const applySession = (session: Session | null): Promise<void> => {
      const userId = session?.user.id ?? null;
      latestSession = session;
      if (userId) lastKnownUserId = userId;

      if (hydratedUserId === userId && requestedUserId === userId) {
        setSession(session);
        setReady(true);
        return Promise.resolve();
      }

      requestedUserId = userId;
      setReady(false);
      sessionQueue = sessionQueue
        .then(async () => {
          if (!active || requestedUserId !== userId) return;
          if (hydratedUserId !== userId) await hydrateAccountData(userId);
          if (!active || requestedUserId !== userId) return;
          hydratedUserId = userId;
          setSession(latestSession);
          setReady(true);
        })
        .catch(() => {
          if (!active || requestedUserId !== userId) return;
          setError("No pudimos restaurar tus datos locales de forma segura.");
          setSession(latestSession);
          setReady(true);
        });
      return sessionQueue;
    };

    const subscription = supabase?.auth.onAuthStateChange((event, session) => {
      const signedOutUserId = lastKnownUserId;
      const intentionalSignOut = useAuthStore.getState().signingOut;
      if (event === "SIGNED_OUT") {
        lastKnownUserId = null;
        setRecoveryRequired(false);
        if (signedOutUserId && !intentionalSignOut) {
          setNotice("Tu sesión venció. Inicia sesión de nuevo.");
        }
      } else if (session?.user.id) {
        lastKnownUserId = session.user.id;
      }
      if (event === "PASSWORD_RECOVERY") setRecoveryRequired(true);
      if (event === "SIGNED_IN") setRecoveryRequired(false);
      void applySession(session);
    });

    const initialization = (async () => {
      if (!supabase) {
        await applySession(null);
        return;
      }
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) setError(authErrorMessage(error));
        await applySession(data.session);
      } catch (error) {
        setError(authErrorMessage(error));
        await applySession(null);
      }
    })();

    const handleUrl = async (url: string) => {
      const webOrigin =
        Platform.OS === "web" && typeof globalThis.location !== "undefined"
          ? globalThis.location.origin
          : undefined;
      const callback = parseAuthCallback(url, Platform.OS, webOrigin);
      if (!callback || lastHandledUrl === url) return;
      lastHandledUrl = url;

      try {
        await initialization;
        if (!active) return;

        if (callback.kind === "error") {
          setRecoveryRequired(false);
          setError(authErrorMessage({ code: callback.code }));
          return;
        }
        if (callback.kind === "invalid") {
          setRecoveryRequired(false);
          setError(authErrorMessage({ code: "otp_expired" }));
          return;
        }
        if (!supabase) {
          setError("Supabase no está configurado en esta compilación.");
          return;
        }

        setError(null);
        if (callback.type === "recovery") setRecoveryRequired(true);

        let error: unknown = null;
        if (callback.kind === "code") {
          ({ error } = await supabase.auth.exchangeCodeForSession(callback.code));
        } else if (callback.kind === "otp") {
          ({ error } = await supabase.auth.verifyOtp({
            token_hash: callback.tokenHash,
            type: callback.type,
          }));
        } else {
          ({ error } = await supabase.auth.setSession({
            access_token: callback.accessToken,
            refresh_token: callback.refreshToken,
          }));
        }

        if (error) {
          setRecoveryRequired(false);
          setError(authErrorMessage(error));
        } else if (callback.type === "signup" || callback.type === "email") {
          setNotice("Correo confirmado. Ya puedes iniciar sesión.");
        }
        await sessionQueue;
      } catch (error) {
        setRecoveryRequired(false);
        setError(authErrorMessage(error));
      } finally {
        if (active) {
          router.replace("/cuenta");
          setTimeout(() => {
            if (lastHandledUrl === url) lastHandledUrl = null;
          }, 30_000);
        }
      }
    };

    const linkSubscription = Linking.addEventListener("url", ({ url }) => {
      void handleUrl(url);
    });

    void initialization.then(async () => {
      try {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) await handleUrl(initialUrl);
      } catch {
        if (active) setError("No pudimos abrir el enlace de autenticación.");
      }
    });

    return () => {
      active = false;
      subscription?.data.subscription.unsubscribe();
      linkSubscription.remove();
    };
  }, [setError, setNotice, setReady, setRecoveryRequired, setSession]);

  return (
    <View style={styles.container}>
      {children}
      {!ready ? (
        <View style={styles.loading} pointerEvents="auto">
          <ActivityIndicator color={colors.accent} />
          <AppText variant="small">Restaurando tu sesión segura…</AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.ink,
    zIndex: 100,
  },
});
