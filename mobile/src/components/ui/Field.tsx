import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import type { IoniconName } from "@/components/ui/Button";

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  hint?: string;
  icon?: IoniconName;
  containerStyle?: StyleProp<ViewStyle>;
}

export function Field({
  label,
  error,
  hint,
  icon,
  secureTextEntry,
  containerStyle,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <AppText variant="label" style={styles.label}>
        {label}
      </AppText>
      <View style={[styles.field, focused && styles.focused, error ? styles.invalid : null]}>
        {icon ? <Ionicons name={icon} size={18} color={colors.muted} /> : null}
        <TextInput
          {...rest}
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          keyboardAppearance="dark"
          autoCorrect={false}
          secureTextEntry={hidden}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={styles.input}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden((current) => !current)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Mostrar contraseña" : "Ocultar contraseña"}
            hitSlop={10}
          >
            <Ionicons
              name={hidden ? "eye-outline" : "eye-off-outline"}
              size={19}
              color={colors.silver}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="small" tone="danger" style={styles.feedback} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="detail" style={styles.feedback}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  label: {
    color: colors.silver,
  },
  field: {
    minHeight: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.035)",
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  focused: {
    borderColor: colors.accentLine,
    backgroundColor: "rgba(219,248,138,0.055)",
  },
  invalid: {
    borderColor: "rgba(255, 142, 127, 0.55)",
  },
  input: {
    flex: 1,
    color: colors.white,
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 15,
    paddingVertical: 14,
  },
  feedback: {
    paddingHorizontal: 2,
  },
});
