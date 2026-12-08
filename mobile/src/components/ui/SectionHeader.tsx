import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";

interface Props {
  eyebrow?: string;
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
  accessory?: ReactNode;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export function SectionHeader({
  eyebrow,
  title,
  detail,
  actionLabel,
  onAction,
  accessory,
  style,
  compact,
}: Props) {
  return (
    <View style={[styles.wrapper, compact && styles.compact, style]}>
      <View style={styles.copy}>
        {eyebrow ? (
          <View style={styles.eyebrowRow}>
            <View style={styles.dot} />
            <AppText variant="detail" tone="accent" style={styles.eyebrow}>
              {eyebrow}
            </AppText>
          </View>
        ) : null}
        <View style={styles.titleRow}>
          <AppText variant={compact ? "h2" : "h1"}>{title}</AppText>
          {accessory}
        </View>
        {detail ? <AppText variant="small">{detail}</AppText> : null}
      </View>
      {actionLabel && onAction ? (
        <PressableScale onPress={onAction} accessibilityLabel={actionLabel} hitSlop={8} style={styles.action}>
          <AppText variant="label" tone="accent">
            {actionLabel}
          </AppText>
          <AppText variant="label" tone="accent">
            ↗
          </AppText>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  compact: {
    paddingVertical: spacing.md,
  },
  copy: {
    gap: spacing.xs,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  eyebrow: {
    fontSize: 9,
    letterSpacing: 1.8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 44,
    alignSelf: "flex-start",
  },
});
