import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, layout, radii, spacing } from "@/theme";
import { TopBar } from "@/components/layout/TopBar";
import { AppText } from "@/components/ui/AppText";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { PressableScale } from "@/components/ui/PressableScale";
import { DesignPreview } from "@/components/designs/DesignPreview";
import { OrdersSection } from "@/components/commerce/OrdersSection";
import { useAuthStore } from "@/features/auth/auth-store";
import { caps as localCaps } from "@/features/catalogue/caps";
import { finishes } from "@/features/designs/palettes";
import {
  canApplyDesignSync,
  designSyncErrorMessage,
  fetchRemoteDesigns,
  planDesignBackup,
  planDesignRestore,
  saveVersionedDesign,
  stableDesignDocument,
  toWebDesign,
} from "@/features/designs/design-sync";
import {
  backupPreferences,
  canApplyPreferences,
  fetchRemotePreferences,
  mergePreferenceSnapshots,
  normalizePreferenceSnapshot,
  preferencesErrorMessage,
} from "@/features/preferences/preferences-sync";
import {
  fetchProfileDisplayName,
  normalizeProfileDisplayName,
  profileErrorMessage,
  saveProfileDisplayName,
} from "@/features/profile/profile-service";
import { supabase, supabaseEnabled } from "@/lib/supabase";
import { useCommerceStore, cartCount } from "@/store/commerce-store";
import { MAX_SAVED_DESIGNS, useDesignStore } from "@/store/design-store";
import { useAppStore } from "@/store/app-store";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { haptics } from "@/lib/haptics";
import heroImage from "../../../assets/images/hero.jpg";

type Mode = "login" | "register" | "recover";
type ProfileStatus = "idle" | "loading" | "ready" | "error";
type ProfileState = {
  owner: string | null;
  status: ProfileStatus;
  displayName: string;
  error: string | null;
  notice: string | null;
};

const emptyProfile: ProfileState = {
  owner: null,
  status: "idle",
  displayName: "",
  error: null,
  notice: null,
};

type PreferenceSyncAction = "backup" | "restore";
type PreferenceSyncState = {
  owner: string | null;
  action: PreferenceSyncAction | null;
  status: "idle" | "syncing" | "success" | "error";
  message: string | null;
};

type DesignSyncAction = "backup" | "restore";
type DesignSyncState = {
  owner: string | null;
  action: DesignSyncAction | null;
  status: "idle" | "syncing" | "success" | "error";
  message: string | null;
};

const emptyPreferenceSync: PreferenceSyncState = {
  owner: null,
  action: null,
  status: "idle",
  message: null,
};
const emptyDesignSync: DesignSyncState = {
  owner: null,
  action: null,
  status: "idle",
  message: null,
};
const preferenceProductIds = new Set(localCaps.map((cap) => cap.id));
const preferenceSkus = new Set(localCaps.flatMap((cap) => cap.variantes.map((variant) => variant.id)));
const pilotCap = localCaps.find((cap) => cap.id === "urban-001");
const designSyncContext = pilotCap
  ? {
      productId: pilotCap.id,
      modelVersion: "urban-pilot-v1",
      capSlug: pilotCap.slug,
      capName: pilotCap.nombre,
      defaultEmbroideryColor: colors.accent,
      finishes,
    }
  : null;

const modeCopy: Record<Mode, { title: string; description: string; action: string }> = {
  login: {
    title: "Iniciar sesión",
    description: "Accede a tu cuenta. Tus datos locales permanecen separados por cuenta.",
    action: "Entrar",
  },
  register: {
    title: "Crear cuenta",
    description: "Crea tu cuenta CAPVERSE. Tus diseños y favoritos quedan en este dispositivo por ahora.",
    action: "Registrarme",
  },
  recover: {
    title: "Recuperar acceso",
    description: "Te enviaremos un enlace para elegir una contraseña nueva.",
    action: "Enviar enlace",
  },
};

function initialsFor(email?: string | null): string {
  const source = email?.split("@")[0] ?? "CV";
  return source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toLocaleUpperCase("es-CO");
}

function StatCard({
  icon,
  value,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: number;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`${label}: ${value}`} style={styles.stat}>
      <View style={styles.statIcon}>
        <Ionicons name={icon} size={16} color={colors.accent} />
      </View>
      <AppText style={styles.statValue}>{String(value).padStart(2, "0")}</AppText>
      <AppText variant="detail" style={styles.statLabel}>
        {label}
      </AppText>
    </PressableScale>
  );
}

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const {
    user,
    ready,
    busy,
    error,
    notice,
    recoveryRequired,
    signIn,
    signUp,
    resetPassword,
    changePassword,
    signOut,
    clearFeedback,
  } = useAuthStore();
  const favorites = useCommerceStore((state) => state.favorites);
  const cart = useCommerceStore((state) => state.cart);
  const designs = useDesignStore((state) => state.designs);
  const hapticsEnabled = useAppStore((state) => state.hapticsEnabled);
  const setHapticsEnabled = useAppStore((state) => state.setHapticsEnabled);
  const { products } = useCatalogue();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordFormOpen, setPasswordFormOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileState>(emptyProfile);
  const [profileRetry, setProfileRetry] = useState(0);
  const [profileSaving, setProfileSaving] = useState(false);
  const profileSaveLock = useRef(false);
  const [preferenceSync, setPreferenceSync] = useState<PreferenceSyncState>(emptyPreferenceSync);
  const [preferenceSyncBusy, setPreferenceSyncBusy] = useState(false);
  const preferenceSyncLock = useRef(false);
  const [designSync, setDesignSync] = useState<DesignSyncState>(emptyDesignSync);
  const [designSyncBusy, setDesignSyncBusy] = useState(false);
  const designSyncLock = useRef(false);

  const latestDesign = designs[0];
  const latestCap = useMemo(
    () => products.find((cap) => cap.slug === latestDesign?.capSlug),
    [latestDesign?.capSlug, products],
  );
  const recentFavorites = products.filter((cap) => favorites.includes(cap.id)).slice(0, 3);
  const copy = modeCopy[mode];
  const memberInitials = initialsFor(
    user && profile.owner === user.id && profile.status === "ready"
      ? profile.displayName || user.email
      : user?.email,
  );
  const currentPreferenceSync =
    user && preferenceSync.owner === user.id ? preferenceSync : null;
  const currentDesignSync = user && designSync.owner === user.id ? designSync : null;

  useEffect(() => {
    const owner = user?.id;
    if (!owner) {
      setProfile(emptyProfile);
      return;
    }

    let active = true;
    setProfile({ owner, status: "loading", displayName: "", error: null, notice: null });
    if (!supabase) {
      setProfile({
        owner,
        status: "error",
        displayName: "",
        error: "El perfil remoto no está disponible en esta compilación.",
        notice: null,
      });
      return () => {
        active = false;
      };
    }

    void fetchProfileDisplayName(supabase, owner).then(
      (displayName) => {
        if (active) {
          setProfile({ owner, status: "ready", displayName, error: null, notice: null });
        }
      },
      (cause: unknown) => {
        if (active) {
          setProfile({
            owner,
            status: "error",
            displayName: "",
            error: profileErrorMessage(cause, "load"),
            notice: null,
          });
        }
      },
    );

    return () => {
      active = false;
    };
  }, [user?.id, profileRetry]);

  const changeMode = (next: Mode) => {
    if (next === mode || busy) return;
    haptics.select();
    clearFeedback();
    setMode(next);
    setPassword("");
    setConfirmPassword("");
  };

  const submit = async () => {
    if (busy) return;
    haptics.tap();
    if (mode === "login") await signIn(email, password);
    else if (mode === "register") await signUp(email, password, confirmPassword);
    else await resetPassword(email);
  };

  const submitPasswordChange = async () => {
    if (busy) return;
    haptics.tap();
    const updated = await changePassword(newPassword, confirmNewPassword);
    if (updated) {
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordFormOpen(false);
    }
  };

  const submitSignOut = async () => {
    haptics.warning();
    await signOut();
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setPasswordFormOpen(false);
  };

  const submitProfile = async () => {
    const owner = user?.id;
    const currentProfile = owner && profile.owner === owner ? profile : null;
    if (
      !owner ||
      !supabase ||
      !currentProfile ||
      currentProfile.status !== "ready" ||
      profileSaveLock.current
    ) {
      return;
    }

    const displayName = normalizeProfileDisplayName(currentProfile.displayName);
    if (!displayName) {
      setProfile((current) =>
        current.owner === owner
          ? { ...current, error: "Escribe un nombre de perfil de hasta 80 caracteres.", notice: null }
          : current,
      );
      return;
    }

    profileSaveLock.current = true;
    setProfileSaving(true);
    setProfile((current) =>
      current.owner === owner ? { ...current, error: null, notice: null } : current,
    );
    try {
      const savedName = await saveProfileDisplayName(supabase, owner, displayName);
      if (useAuthStore.getState().user?.id !== owner) return;
      setProfile((current) =>
        current.owner === owner
          ? { ...current, status: "ready", displayName: savedName, error: null, notice: "Perfil actualizado." }
          : current,
      );
    } catch (cause) {
      if (useAuthStore.getState().user?.id === owner) {
        setProfile((current) =>
          current.owner === owner
            ? { ...current, error: profileErrorMessage(cause, "save"), notice: null }
            : current,
        );
      }
    } finally {
      profileSaveLock.current = false;
      setProfileSaving(false);
    }
  };

  const submitPreferenceSync = async (action: PreferenceSyncAction) => {
    const owner = user?.id;
    const currentAuth = useAuthStore.getState();
    if (
      !owner ||
      !supabase ||
      !canApplyPreferences(owner, currentAuth.ready, currentAuth.user?.id ?? null) ||
      preferenceSyncLock.current
    ) {
      return;
    }

    const ownerIsCurrent = () => {
      const auth = useAuthStore.getState();
      return canApplyPreferences(owner, auth.ready, auth.user?.id ?? null);
    };

    preferenceSyncLock.current = true;
    setPreferenceSyncBusy(true);
    setPreferenceSync({
      owner,
      action,
      status: "syncing",
      message: "Sincronizando favoritos y carrito…",
    });

    try {
      if (action === "backup") {
        const state = useCommerceStore.getState();
        const snapshot = normalizePreferenceSnapshot(
          state.favorites,
          state.cart,
          preferenceProductIds,
          preferenceSkus,
        );
        await backupPreferences(supabase, snapshot);
        if (!ownerIsCurrent()) {
          setPreferenceSync((current) =>
            current.owner === owner ? emptyPreferenceSync : current,
          );
          return;
        }
        setPreferenceSync({
          owner,
          action,
          status: "success",
          message: "Respaldo combinado. Favoritos se unen y se conserva la mayor cantidad por variante; las eliminaciones siguen locales.",
        });
        return;
      }

      const remote = await fetchRemotePreferences(
        supabase,
        owner,
        preferenceProductIds,
        preferenceSkus,
      );
      if (!ownerIsCurrent()) {
        setPreferenceSync((current) =>
          current.owner === owner ? emptyPreferenceSync : current,
        );
        return;
      }

      const local = useCommerceStore.getState();
      const localSnapshot = normalizePreferenceSnapshot(
        local.favorites,
        local.cart,
        preferenceProductIds,
        preferenceSkus,
      );
      const merged = mergePreferenceSnapshots(localSnapshot, remote);
      useCommerceStore.setState({ favorites: merged.favorites, cart: merged.cart });
      setPreferenceSync({
        owner,
        action,
        status: "success",
        message: "Recuperación combinada. Se conserva la mayor cantidad por variante; las eliminaciones siguen locales.",
      });
    } catch (cause) {
      if (ownerIsCurrent()) {
        setPreferenceSync({
          owner,
          action,
          status: "error",
          message: preferencesErrorMessage(cause, action),
        });
      } else {
        setPreferenceSync((current) =>
          current.owner === owner ? emptyPreferenceSync : current,
        );
      }
    } finally {
      preferenceSyncLock.current = false;
      setPreferenceSyncBusy(false);
    }
  };

  const submitDesignSync = async (action: DesignSyncAction) => {
    const owner = user?.id;
    const context = designSyncContext;
    const auth = useAuthStore.getState();
    if (
      !owner ||
      !supabase ||
      !context ||
      !canApplyDesignSync(owner, auth.ready, auth.user?.id ?? null) ||
      designSyncLock.current
    ) {
      return;
    }

    const ownerIsCurrent = () => {
      const currentAuth = useAuthStore.getState();
      return canApplyDesignSync(owner, currentAuth.ready, currentAuth.user?.id ?? null);
    };

    designSyncLock.current = true;
    setDesignSyncBusy(true);
    setDesignSync({
      owner,
      action,
      status: "syncing",
      message: action === "backup" ? "Revisando diseños compatibles…" : "Consultando tus diseños…",
    });

    let uploaded = 0;
    try {
      const remoteRows = await fetchRemoteDesigns(supabase, owner);
      if (!ownerIsCurrent()) {
        setDesignSync((current) => (current.owner === owner ? emptyDesignSync : current));
        return;
      }

      const localDesigns = useDesignStore.getState().designs;
      if (action === "backup") {
        const plan = planDesignBackup(localDesigns, remoteRows, context);
        if (plan.conflicts.length > 0) {
          setDesignSync({
            owner,
            action,
            status: "error",
            message: `${plan.conflicts.length} conflicto(s): ${plan.conflicts[0]!.reason} No se sobrescribió ningún diseño en conflicto.`,
          });
          return;
        }

        const designStore = useDesignStore.getState();
        for (const adopted of plan.adopted) {
          designStore.updateSyncMetadata(adopted.localId, adopted.metadata);
        }

        for (const upload of plan.uploads) {
          if (!ownerIsCurrent()) {
            setDesignSync((current) => (current.owner === owner ? emptyDesignSync : current));
            return;
          }
          const currentDesign = useDesignStore
            .getState()
            .designs.find((design) => design.id === upload.localId);
          if (!currentDesign) continue;

          const latestDocument = toWebDesign(currentDesign, upload.remoteId, context);
          if (
            !latestDocument.compatible ||
            stableDesignDocument(latestDocument.value) !== stableDesignDocument(upload.document) ||
            (currentDesign.remoteRevision ?? 0) !== upload.expectedRevision
          ) {
            setDesignSync({
              owner,
              action,
              status: "error",
              message: `Un diseño cambió durante el respaldo. No se sobrescribieron esos cambios; revisa y vuelve a intentar.${
                uploaded > 0 ? ` ${uploaded} diseño(s) anterior(es) ya se sincronizaron.` : ""
              }`,
            });
            return;
          }

          const store = useDesignStore.getState();
          const linked = store.updateSyncMetadata(upload.localId, {
            remoteId: upload.remoteId,
            remoteRevision: upload.expectedRevision,
            remoteUpdatedAt: currentDesign.remoteUpdatedAt,
            designName: upload.document.name,
          });
          if (!linked) continue;
          const revision = await saveVersionedDesign(supabase, upload.document, upload.expectedRevision);
          if (!ownerIsCurrent()) {
            setDesignSync((current) => (current.owner === owner ? emptyDesignSync : current));
            return;
          }
          useDesignStore.getState().updateSyncMetadata(upload.localId, {
            remoteId: upload.remoteId,
            remoteRevision: revision,
            remoteUpdatedAt: upload.document.updated,
            designName: upload.document.name,
          });
          uploaded += 1;
        }

        if (!ownerIsCurrent()) {
          setDesignSync((current) => (current.owner === owner ? emptyDesignSync : current));
          return;
        }
        const adoptedCount = plan.adopted.length;
        const unsupported = plan.incompatible.length;
        setDesignSync({
          owner,
          action,
          status: "success",
          message: `${uploaded} diseño(s) respaldado(s), ${adoptedCount} ya estaban sincronizados. ${unsupported} incompatible(s) permanecen solo en este dispositivo; no se eliminó ningún diseño remoto.`,
        });
        return;
      }

      const plan = planDesignRestore(localDesigns, remoteRows, context);
      if (plan.conflicts.length > 0) {
        setDesignSync({
          owner,
          action,
          status: "error",
          message: `${plan.conflicts.length} conflicto(s) de versión o identidad. No se aplicaron cambios locales; resuélvelos antes de reintentar.`,
        });
        return;
      }

      const knownIds = new Set(
        localDesigns.flatMap((design) => [design.remoteId, design.id].filter((id): id is string => Boolean(id))),
      );
      const restoredCount = plan.designs.filter(
        (design) => design.remoteId && !knownIds.has(design.remoteId),
      ).length;
      if (!useDesignStore.getState().applyRemoteDesigns(plan.designs)) {
        setDesignSync({
          owner,
          action,
          status: "error",
          message: `La recuperación excedería el límite de ${MAX_SAVED_DESIGNS} diseños. No se aplicaron cambios.`,
        });
        return;
      }
      if (!ownerIsCurrent()) {
        setDesignSync((current) => (current.owner === owner ? emptyDesignSync : current));
        return;
      }
      setDesignSync({
        owner,
        action,
        status: "success",
        message: `${restoredCount} diseño(s) recuperado(s), ${plan.unchanged} sin cambios y ${plan.localNewer} más recientes localmente. ${plan.incompatible} incompatibles se conservaron en Web; las eliminaciones locales no se propagan.`,
      });
    } catch (cause) {
      if (ownerIsCurrent()) {
        setDesignSync({
          owner,
          action,
          status: "error",
          message: `${designSyncErrorMessage(cause, action)}${
            uploaded > 0 ? ` ${uploaded} diseño(s) se sincronizaron antes del error; vuelve a consultar antes de reintentar.` : ""
          }`,
        });
      } else {
        setDesignSync((current) => (current.owner === owner ? emptyDesignSync : current));
      }
    } finally {
      designSyncLock.current = false;
      setDesignSyncBusy(false);
    }
  };

  const passwordUpdateForm = (
    <View style={[styles.form, styles.passwordForm]}>
      <View style={styles.formHead}>
        <AppText variant="h2">
          {recoveryRequired ? "Elige una contraseña nueva" : "Cambiar contraseña"}
        </AppText>
        <AppText variant="small">
          Usa al menos 8 caracteres. La sesión seguirá protegida en este dispositivo.
        </AppText>
      </View>
      <Field
        label="Nueva contraseña"
        icon="lock-closed-outline"
        value={newPassword}
        onChangeText={setNewPassword}
        placeholder="Mínimo 8 caracteres"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        editable={!busy}
        returnKeyType="next"
      />
      <Field
        label="Confirmar nueva contraseña"
        icon="lock-closed-outline"
        value={confirmNewPassword}
        onChangeText={setConfirmNewPassword}
        placeholder="Repite la contraseña"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        editable={!busy}
        returnKeyType="done"
        onSubmitEditing={() => void submitPasswordChange()}
      />
      <Button
        title="Actualizar contraseña"
        icon="checkmark"
        onPress={() => void submitPasswordChange()}
        loading={busy}
        fullWidth
      />
      {!recoveryRequired ? (
        <Button
          title="Cancelar"
          variant="ghost"
          onPress={() => {
            setPasswordFormOpen(false);
            setNewPassword("");
            setConfirmNewPassword("");
            clearFeedback();
          }}
          disabled={busy}
          fullWidth
        />
      ) : null}
    </View>
  );

  if (!ready) {
    return (
      <View style={styles.screen}>
        <TopBar title="CUENTA" />
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
          <AppText variant="small">Consultando tu sesión…</AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <TopBar title={user ? "MEMBER HUB" : "CUENTA"} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={insets.top + 24}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {user ? (
            <>
              <View style={styles.hero}>
                <Image source={heroImage} style={StyleSheet.absoluteFill} contentFit="cover" />
                <LinearGradient
                  colors={["rgba(5,5,5,0.2)", "rgba(5,5,5,0.72)", "#050505"]}
                  locations={[0, 0.6, 1]}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.heroContent}>
                  <Badge label="SESIÓN ACTIVA" tone="outline" />
                  <AppText style={styles.heroTitle}>
                    HOLA,{"\n"}
                    <AppText style={styles.heroAccent}>{memberInitials}.</AppText>
                  </AppText>
                  <AppText variant="small" style={styles.heroEmail}>
                    {user.email}
                  </AppText>
                </View>
                <View style={styles.avatar}>
                  <AppText style={styles.avatarText}>{memberInitials}</AppText>
                </View>
              </View>

              <View style={styles.statsRow}>
                <StatCard
                  icon="heart"
                  value={favorites.length}
                  label="FAVORITOS"
                  onPress={() => router.push("/favoritos")}
                />
                <StatCard
                  icon="layers"
                  value={designs.length}
                  label="DISEÑOS"
                  onPress={() => router.push("/mis-disenos")}
                />
                <StatCard
                  icon="bag-handle"
                  value={cartCount(cart)}
                  label="EN BOLSA"
                  onPress={() => router.push("/carrito")}
                />
              </View>

              <OrdersSection />

              {recoveryRequired || passwordFormOpen ? (
                passwordUpdateForm
              ) : (
                <Button
                  title="Cambiar contraseña"
                  variant="secondary"
                  icon="lock-closed-outline"
                  onPress={() => {
                    clearFeedback();
                    setPasswordFormOpen(true);
                  }}
                  fullWidth
                  style={styles.passwordButton}
                />
              )}

              {error || notice ? (
                <View
                  style={styles.feedback}
                  accessibilityLiveRegion="polite"
                  accessibilityRole={error ? "alert" : undefined}
                >
                  <Ionicons
                    name={error ? "alert-circle-outline" : "checkmark-circle-outline"}
                    size={16}
                    color={error ? colors.danger : colors.accent}
                  />
                  <AppText
                    variant="small"
                    tone={error ? "danger" : "silver"}
                    style={styles.feedbackText}
                  >
                    {error ?? notice}
                  </AppText>
                </View>
              ) : null}

              <View style={styles.section}>
                <View style={styles.sectionHead}>
                  <AppText variant="detail" style={styles.sectionKicker}>
                    MI PERFIL
                  </AppText>
                </View>
                {profile.owner !== user.id || profile.status === "loading" ? (
                  <View style={styles.profileLoading}>
                    <ActivityIndicator size="small" color={colors.accent} />
                    <AppText variant="small">Consultando tu perfil…</AppText>
                  </View>
                ) : profile.status === "error" ? (
                  <>
                    <AppText
                      variant="small"
                      style={styles.profileError}
                      accessibilityLiveRegion="polite"
                    >
                      {profile.error}
                    </AppText>
                    <Button
                      title="Reintentar"
                      variant="ghost"
                      icon="refresh"
                      onPress={() => setProfileRetry((attempt) => attempt + 1)}
                      fullWidth
                    />
                  </>
                ) : (
                  <>
                    <Field
                      label="Nombre de perfil"
                      value={profile.displayName}
                      onChangeText={(displayName) =>
                        setProfile((current) =>
                          current.owner === user.id && current.status === "ready"
                            ? { ...current, displayName, error: null, notice: null }
                            : current,
                        )
                      }
                      placeholder="Tu nombre"
                      hint="Se guarda en tu cuenta; tus datos locales no cambian."
                      maxLength={80}
                      autoCapitalize="words"
                      returnKeyType="done"
                      editable={!profileSaving}
                      onSubmitEditing={() => void submitProfile()}
                    />
                    {profile.error || profile.notice ? (
                      <AppText
                        variant="small"
                        style={profile.error ? styles.profileError : styles.profileNotice}
                        accessibilityLiveRegion="polite"
                      >
                        {profile.error ?? profile.notice}
                      </AppText>
                    ) : null}
                    <Button
                      title="Guardar nombre"
                      icon="checkmark"
                      onPress={() => void submitProfile()}
                      loading={profileSaving}
                      disabled={!profile.displayName.trim()}
                      fullWidth
                    />
                  </>
                )}
              </View>

              <View style={styles.section}>
                <View style={styles.sectionHead}>
                  <AppText variant="detail" style={styles.sectionKicker}>
                    TU ACTIVIDAD
                  </AppText>
                  <PressableScale
                    onPress={() => router.push("/mis-disenos")}
                    accessibilityLabel="Abrir mis diseños"
                  >
                    <AppText variant="label" tone="accent">
                      Ver todo ↗
                    </AppText>
                  </PressableScale>
                </View>

                {latestDesign && latestCap ? (
                  <View style={styles.designCard}>
                    <DesignPreview
                      cap={latestCap}
                      height={168}
                      finishHex={latestDesign.finishHex}
                      tintOpacity={latestDesign.finishId === "noir" ? 0 : 0.4}
                      embroidery={latestDesign.embroidery}
                      embroideryColor={latestDesign.embroideryColor}
                      patch={latestDesign.patch}
                    />
                    <View style={styles.designCopy}>
                      <View style={styles.flex}>
                        <AppText variant="bodyStrong" numberOfLines={1}>
                          {latestDesign.capName}
                        </AppText>
                        <AppText variant="small" numberOfLines={1}>
                          {latestDesign.finishName}
                          {latestDesign.embroidery ? ` · ${latestDesign.embroidery}` : ""}
                        </AppText>
                      </View>
                      <Badge label="LOCAL" tone="muted" />
                    </View>
                  </View>
                ) : (
                  <PressableScale
                    onPress={() => router.push("/lab")}
                    accessibilityLabel="Abrir Custom Lab"
                    style={styles.emptyCard}
                  >
                    <Ionicons name="color-wand-outline" size={20} color={colors.accent} />
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong">Tu primer diseño te espera</AppText>
                      <AppText variant="small">Abre el Custom Lab y firma tu gorra.</AppText>
                    </View>
                    <Ionicons name="arrow-forward" size={16} color={colors.accent} />
                  </PressableScale>
                )}

                <View style={styles.designSyncCard}>
                  <AppText variant="bodyStrong">Respaldo de diseños</AppText>
                  <AppText variant="small">
                    Sincronización explícita y versionada. Solo se respaldan diseños compatibles con Urban Cap Classic; los demás y sus datos locales permanecen intactos.
                  </AppText>
                  <View style={styles.preferenceSyncActions}>
                    <Button
                      title="Respaldar"
                      variant="secondary"
                      size="sm"
                      icon="cloud-upload-outline"
                      onPress={() => void submitDesignSync("backup")}
                      loading={designSyncBusy && currentDesignSync?.action === "backup"}
                      disabled={!ready || !supabase || designSyncBusy}
                      style={styles.preferenceSyncButton}
                    />
                    <Button
                      title="Recuperar"
                      variant="secondary"
                      size="sm"
                      icon="cloud-download-outline"
                      onPress={() => void submitDesignSync("restore")}
                      loading={designSyncBusy && currentDesignSync?.action === "restore"}
                      disabled={!ready || !supabase || designSyncBusy}
                      style={styles.preferenceSyncButton}
                    />
                  </View>
                  {currentDesignSync?.message ? (
                    <AppText
                      variant="small"
                      style={
                        currentDesignSync.status === "error"
                          ? styles.profileError
                          : currentDesignSync.status === "success"
                            ? styles.profileNotice
                            : undefined
                      }
                      accessibilityLiveRegion="polite"
                    >
                      {currentDesignSync.message}
                    </AppText>
                  ) : null}
                </View>

                {recentFavorites.length ? (
                  <View style={styles.favList}>
                    {recentFavorites.map((cap) => (
                      <PressableScale
                        key={cap.id}
                        onPress={() => router.push(`/producto/${cap.slug}`)}
                        accessibilityLabel={`Abrir ${cap.nombre}`}
                        style={styles.favRow}
                      >
                        <Image source={cap.localImage} style={styles.favImage} contentFit="contain" />
                        <View style={styles.flex}>
                          <AppText variant="bodyStrong" numberOfLines={1}>
                            {cap.nombre}
                          </AppText>
                          <AppText variant="detail" numberOfLines={1}>
                            {cap.edicion}
                          </AppText>
                        </View>
                        <Ionicons name="arrow-forward" size={15} color={colors.muted} />
                      </PressableScale>
                    ))}
                  </View>
                ) : null}
              </View>

              <View style={styles.section}>
                <AppText variant="detail" style={styles.sectionKicker}>
                  PREFERENCIAS
                </AppText>
                <View style={styles.settingRow}>
                  <View style={styles.settingIcon}>
                    <Ionicons name="pulse-outline" size={17} color={colors.accent} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">Respuesta háptica</AppText>
                    <AppText variant="small">Vibración sutil en cada interacción.</AppText>
                  </View>
                  <Switch
                    value={hapticsEnabled}
                    onValueChange={(value) => {
                      setHapticsEnabled(value);
                      if (value) haptics.select();
                    }}
                    trackColor={{ false: "#2B2F29", true: colors.accent }}
                    thumbColor={colors.white}
                    ios_backgroundColor="#2B2F29"
                    accessibilityLabel="Activar respuesta háptica"
                  />
                </View>
                <View style={styles.settingRow}>
                  <View style={styles.settingIcon}>
                    <Ionicons name="cloud-done-outline" size={17} color={colors.accent} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">Sincronización</AppText>
                    <AppText variant="small">
                      Respaldar o recuperar combina favoritos y carrito. Las eliminaciones siguen locales.
                    </AppText>
                  </View>
                </View>
                <View style={styles.preferenceSyncActions}>
                  <Button
                    title="Respaldar"
                    variant="secondary"
                    size="sm"
                    icon="cloud-upload-outline"
                    onPress={() => void submitPreferenceSync("backup")}
                    loading={
                      preferenceSyncBusy &&
                      currentPreferenceSync?.action === "backup"
                    }
                    disabled={!ready || !supabase || preferenceSyncBusy}
                    style={styles.preferenceSyncButton}
                  />
                  <Button
                    title="Recuperar"
                    variant="secondary"
                    size="sm"
                    icon="cloud-download-outline"
                    onPress={() => void submitPreferenceSync("restore")}
                    loading={
                      preferenceSyncBusy &&
                      currentPreferenceSync?.action === "restore"
                    }
                    disabled={!ready || !supabase || preferenceSyncBusy}
                    style={styles.preferenceSyncButton}
                  />
                </View>
                {currentPreferenceSync?.message ? (
                  <AppText
                    variant="small"
                    style={
                      currentPreferenceSync.status === "error"
                        ? styles.profileError
                        : currentPreferenceSync.status === "success"
                          ? styles.profileNotice
                          : undefined
                    }
                    accessibilityLiveRegion="polite"
                  >
                    {currentPreferenceSync.message}
                  </AppText>
                ) : null}
              </View>

              <Button
                title="Cerrar sesión"
                variant="secondary"
                icon="log-out-outline"
                onPress={() => void submitSignOut()}
                loading={busy}
                fullWidth
                style={styles.signOut}
              />
            </>
          ) : (
            <>
              <View style={styles.authHero}>
                <LinearGradient
                  colors={["#161C0E", "#0A0D07", "#050505"]}
                  style={StyleSheet.absoluteFill}
                />
                <View style={styles.authGlow} />
                <View style={styles.authHeroContent}>
                  <Badge label={supabaseEnabled ? "MEMBER HUB" : "MODO LOCAL"} tone="outline" />
                  <AppText style={styles.authTitle}>
                    TU IDENTIDAD{"\n"}TIENE CUENTA.
                  </AppText>
                  <AppText variant="small" style={styles.authCopy}>
                    Favoritos, diseños y preferencias a un paso. Sin ruido, sin
                    complicaciones.
                  </AppText>
                </View>
                <Image
                  source={products[5]?.localImage ?? products[0]!.localImage}
                  style={styles.authCap}
                  contentFit="contain"
                  accessibilityElementsHidden
                />
              </View>

              {!supabaseEnabled ? (
                <View style={styles.localCard}>
                  <View style={styles.localHead}>
                    <Ionicons name="wifi-outline" size={18} color={colors.warning} />
                    <AppText variant="bodyStrong">Cuenta aún sin activar</AppText>
                  </View>
                  <AppText variant="small">
                    Esta compilación no tiene credenciales públicas de Supabase.
                    Tus favoritos y diseños siguen guardándose en este
                    dispositivo.
                  </AppText>
                  <View style={styles.localActions}>
                    <Button
                      title="Mis diseños"
                      variant="secondary"
                      size="sm"
                      onPress={() => router.push("/mis-disenos")}
                    />
                    <Button
                      title="Favoritos"
                      variant="ghost"
                      size="sm"
                      onPress={() => router.push("/favoritos")}
                    />
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.modes} accessibilityRole="tablist">
                    {(["login", "register"] as const).map((item) => (
                      <PressableScale
                        key={item}
                        onPress={() => changeMode(item)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: mode === item }}
                        style={[styles.mode, mode === item && styles.modeActive]}
                      >
                        <AppText
                          variant="label"
                          style={[styles.modeText, mode === item && styles.modeTextActive]}
                        >
                          {item === "login" ? "Iniciar sesión" : "Crear cuenta"}
                        </AppText>
                      </PressableScale>
                    ))}
                  </View>

                  <View style={styles.form}>
                    <View style={styles.formHead}>
                      <AppText variant="h2">{copy.title}</AppText>
                      <AppText variant="small">{copy.description}</AppText>
                    </View>

                    <Field
                      label="Correo electrónico"
                      icon="mail-outline"
                      value={email}
                      onChangeText={setEmail}
                      placeholder="tu@correo.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      textContentType="emailAddress"
                      editable={!busy}
                      returnKeyType="next"
                    />
                    {mode !== "recover" ? (
                      <Field
                        label="Contraseña"
                        icon="lock-closed-outline"
                        value={password}
                        onChangeText={setPassword}
                        placeholder={mode === "register" ? "Mínimo 8 caracteres" : "Tu contraseña"}
                        secureTextEntry
                        autoCapitalize="none"
                        autoComplete={mode === "register" ? "new-password" : "current-password"}
                        textContentType={mode === "register" ? "newPassword" : "password"}
                        hint={mode === "register" ? "Mínimo 8 caracteres." : undefined}
                        editable={!busy}
                        returnKeyType="done"
                        onSubmitEditing={() => void submit()}
                      />
                    ) : null}
                    {mode === "register" ? (
                      <Field
                        label="Confirmar contraseña"
                        icon="lock-closed-outline"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        placeholder="Repite tu contraseña"
                        secureTextEntry
                        autoCapitalize="none"
                        autoComplete="new-password"
                        textContentType="newPassword"
                        editable={!busy}
                        returnKeyType="done"
                        onSubmitEditing={() => void submit()}
                      />
                    ) : null}

                    <Button
                      title={copy.action}
                      icon={mode === "recover" ? "paper-plane-outline" : "arrow-forward"}
                      onPress={() => void submit()}
                      loading={busy}
                      fullWidth
                    />

                    {mode === "login" ? (
                      <PressableScale
                        onPress={() => changeMode("recover")}
                        accessibilityLabel="Recuperar contraseña"
                        style={styles.textLink}
                      >
                        <AppText variant="small" tone="accent">
                          ¿Olvidaste tu contraseña?
                        </AppText>
                      </PressableScale>
                    ) : (
                      <PressableScale
                        onPress={() => changeMode("login")}
                        accessibilityLabel="Volver a iniciar sesión"
                        style={styles.textLink}
                      >
                        <AppText variant="small" tone="silver">
                          ← Volver a iniciar sesión
                        </AppText>
                      </PressableScale>
                    )}

                    {error ? (
                      <View
                        style={styles.feedback}
                        accessibilityLiveRegion="polite"
                        accessibilityRole="alert"
                      >
                        <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                        <AppText variant="small" tone="danger" style={styles.feedbackText}>
                          {error}
                        </AppText>
                      </View>
                    ) : notice ? (
                      <View style={styles.feedback} accessibilityLiveRegion="polite">
                        <Ionicons name="checkmark-circle-outline" size={16} color={colors.accent} />
                        <AppText variant="small" style={styles.feedbackText}>
                          {notice}
                        </AppText>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.legal}>
                    <Ionicons name="shield-checkmark-outline" size={14} color={colors.muted} />
                    <AppText variant="detail" style={styles.legalText}>
                      USAMOS LA CLAVE PÚBLICA DE SUPABASE. TU CONTRASEÑA NUNCA SE
                      GUARDA EN EL DISPOSITIVO.
                    </AppText>
                  </View>
                </>
              )}
            </>
          )}
          <View style={styles.bottomSpace} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  flex: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  content: {
    paddingHorizontal: layout.screenPadding,
    maxWidth: layout.maxContent + layout.screenPadding * 2,
    alignSelf: "center",
    width: "100%",
    paddingTop: spacing.sm,
  },
  hero: {
    height: 260,
    borderRadius: radii.xl,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    justifyContent: "flex-end",
  },
  heroContent: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  heroTitle: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 34,
    lineHeight: 32,
    letterSpacing: -1.8,
    color: colors.white,
  },
  heroAccent: {
    color: colors.accent,
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 34,
  },
  heroEmail: {
    color: colors.silver,
  },
  avatar: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(5,5,5,0.4)",
  },
  avatarText: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 16,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  stat: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.03)",
    padding: spacing.md,
    gap: 2,
  },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  statValue: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 24,
    letterSpacing: -1.1,
    color: colors.white,
  },
  statLabel: {
    fontSize: 7,
    letterSpacing: 1.2,
  },
  section: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionKicker: {
    fontSize: 8,
    letterSpacing: 1.8,
    color: colors.muted,
  },
  profileLoading: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  profileError: {
    color: colors.danger,
  },
  profileNotice: {
    color: colors.accent,
  },
  preferenceSyncActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  preferenceSyncButton: {
    flex: 1,
  },
  designSyncCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  designCard: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  designCopy: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.accentLine,
    backgroundColor: colors.accentSoft,
  },
  favList: {
    gap: spacing.xs,
  },
  favRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 60,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  favImage: {
    width: 52,
    height: 44,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  signOut: {
    marginTop: spacing.xl,
  },
  passwordButton: {
    marginTop: spacing.md,
  },
  passwordForm: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.025)",
  },
  authHero: {
    height: 230,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.accentLine,
    overflow: "hidden",
    padding: spacing.lg,
    justifyContent: "flex-end",
  },
  authGlow: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(219,248,138,0.1)",
    top: -100,
    right: -70,
  },
  authHeroContent: {
    gap: spacing.xs,
    zIndex: 2,
  },
  authTitle: {
    fontFamily: "ArchivoBlack_400Regular",
    fontSize: 30,
    lineHeight: 29,
    letterSpacing: -1.6,
    color: colors.white,
  },
  authCopy: {
    maxWidth: 250,
    color: colors.silver,
  },
  authCap: {
    position: "absolute",
    width: 180,
    height: 132,
    right: -34,
    bottom: -8,
    transform: [{ rotate: "-9deg" }],
    opacity: 0.9,
  },
  localCard: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.03)",
    gap: spacing.sm,
  },
  localHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  localActions: {
    flexDirection: "row",
    gap: spacing.xs,
    flexWrap: "wrap",
  },
  modes: {
    flexDirection: "row",
    padding: 4,
    borderRadius: radii.pill,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    marginTop: spacing.lg,
  },
  mode: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  modeActive: {
    backgroundColor: colors.accent,
  },
  modeText: {
    fontSize: 10,
    letterSpacing: 1,
    color: colors.silver,
    textTransform: "none",
  },
  modeTextActive: {
    color: colors.ink,
  },
  form: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  formHead: {
    gap: 4,
  },
  textLink: {
    minHeight: 40,
    justifyContent: "center",
  },
  feedback: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  feedbackText: {
    flex: 1,
  },
  legal: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  legalText: {
    flex: 1,
    fontSize: 7,
    lineHeight: 12,
    letterSpacing: 0.8,
  },
  bottomSpace: {
    height: 118,
  },
});
