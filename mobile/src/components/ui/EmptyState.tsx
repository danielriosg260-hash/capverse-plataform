import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, spacing } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { Button, type IoniconName } from "@/components/ui/Button";

interface Props {
  icon?: IoniconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon = "sparkles-outline", title, description, actionLabel, onAction }: Props) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.orb}>
        <Ionicons name={icon} size={28} color={colors.accent} />
      </View>
      <AppText variant="h2" align="center">
        {title}
      </AppText>
      <AppText variant="body" align="center" style={styles.description}>
        {description}
      </AppText>
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="secondary" style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  orb: {
    width: 72,
    height: 72,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.accentLine,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  description: {
    maxWidth: 300,
  },
  action: {
    marginTop: spacing.md,
    minWidth: 200,
  },
});
