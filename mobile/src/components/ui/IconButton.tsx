import type { StyleProp, ViewStyle } from "react-native";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, layout, radii } from "@/theme";
import { AppText } from "@/components/ui/AppText";
import { PressableScale } from "@/components/ui/PressableScale";
import type { IoniconName } from "@/components/ui/Button";

interface Props {
  icon: IoniconName;
  label: string;
  onPress: () => void;
  badge?: number;
  accent?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: number;
}

export function IconButton({
  icon,
  label,
  onPress,
  badge = 0,
  accent = false,
  style,
  size = layout.hitSize,
}: Props) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={badge > 0 ? `${label}, ${badge}` : label}
      hitSlop={6}
      style={[
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        accent && styles.accent,
        style,
      ]}
    >
      <Ionicons name={icon} size={20} color={accent ? colors.ink : colors.white} />
      {badge > 0 ? (
        <View style={styles.badge}>
          <AppText variant="detail" style={styles.badgeText}>
            {badge > 9 ? "9+" : badge}
          </AppText>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(20, 23, 19, 0.72)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  accent: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  badge: {
    position: "absolute",
    top: 1,
    right: 0,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.ink,
  },
  badgeText: {
    color: colors.ink,
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 0,
    fontFamily: "SpaceGrotesk_700Bold",
  },
});
