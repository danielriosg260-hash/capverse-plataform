import { Text, type TextProps } from "react-native";
import { colors, typography, type ColorTone, type TypographyVariant } from "@/theme";

interface Props extends TextProps {
  variant?: TypographyVariant;
  tone?: ColorTone;
  align?: "left" | "center" | "right";
  uppercase?: boolean;
}

export function AppText({
  variant = "body",
  tone,
  align,
  uppercase,
  style,
  maxFontSizeMultiplier = 1.55,
  ...rest
}: Props) {
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        typography[variant],
        tone ? { color: colors[tone] } : null,
        align ? { textAlign: align } : null,
        uppercase ? { textTransform: "uppercase" } : null,
        style,
      ]}
    />
  );
}
