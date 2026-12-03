import { useMemo, useState } from "react";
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
import { useAuthStore } from "@/features/auth/auth-store";
import { supabaseEnabled } from "@/lib/supabase";
import { useCommerceStore, cartCount } from "@/store/commerce-store";
import { useDesignStore } from "@/store/design-store";
import { useAppStore } from "@/store/app-store";
import { useCatalogue } from "@/features/catalogue/CatalogueProvider";
import { haptics } from "@/lib/haptics";
import heroImage from "../../../assets/images/hero.jpg";

type Mode = "login" | "register" | "recover";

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

  const latestDesign = designs[0];
  const latestCap = useMemo(
    () => products.find((cap) => cap.slug === latestDesign?.capSlug),
    [latestDesign?.capSlug, products],
  );
  const recentFavorites = products.filter((cap) => favorites.includes(cap.id)).slice(0, 3);
  const copy = modeCopy[mode];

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
                    <AppText style={styles.heroAccent}>{initialsFor(user.email)}.</AppText>
                  </AppText>
                  <AppText variant="small" style={styles.heroEmail}>
                    {user.email}
                  </AppText>
                </View>
                <View style={styles.avatar}>
                  <AppText style={styles.avatarText}>{initialsFor(user.email)}</AppText>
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
                      La sincronización entre dispositivos queda para una fase posterior.
                    </AppText>
                  </View>
                </View>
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
