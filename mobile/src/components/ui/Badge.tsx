import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";

type Tone = "accent" | "muted" | "danger" | "outline";

interface Props {
  label: string;
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
}

export function Badge({ label, tone = "accent", style }: Props) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.base,
        tone === "accent" && styles.accent,
        tone === "muted" && styles.muted,
        tone === "danger" && styles.danger,
        tone === "outline" && styles.outline,
        style,
      ]}
    >
      <AppText
        variant="detail"
        style={[
          styles.text,
          tone === "accent" && { color: colors.ink },
          tone === "danger" && { color: colors.danger },
        ]}
      >
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: "flex-start",
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  accent: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  muted: {
    backgroundColor: "rgba(183, 187, 196, 0.1)",
  },
  danger: {
    backgroundColor: colors.dangerSoft,
    borderColor: "rgba(255, 142, 127, 0.35)",
  },
  outline: {
    backgroundColor: colors.transparent,
    borderColor: colors.lineStrong,
  },
  text: {
    fontSize: 9,
    lineHeight: 12,
    letterSpacing: 1.1,
  },
});
