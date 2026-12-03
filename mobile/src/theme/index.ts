import { Platform, type TextStyle, type ViewStyle } from "react-native";

export const colors = {
  ink: "#050505",
  black: "#080A07",
  surface: "#0E100D",
  surfaceRaised: "#151814",
  surfaceGlass: "rgba(17, 20, 16, 0.82)",
  accent: "#DBF88A",
  accentDeep: "#B9E455",
  accentSoft: "rgba(219, 248, 138, 0.12)",
  accentLine: "rgba(219, 248, 138, 0.34)",
  white: "#F5F6FA",
  silver: "#B7BBC4",
  muted: "#7E857A",
  line: "rgba(221, 228, 240, 0.14)",
  lineStrong: "rgba(221, 228, 240, 0.28)",
  danger: "#FF8E7F",
  dangerSoft: "rgba(255, 142, 127, 0.12)",
  warning: "#F5C96A",
  success: "#DBF88A",
  transparent: "transparent",
} as const;

export const fonts = {
  display: "ArchivoBlack_400Regular",
  regular: "SpaceGrotesk_400Regular",
  medium: "SpaceGrotesk_500Medium",
  semibold: "SpaceGrotesk_600SemiBold",
  bold: "SpaceGrotesk_700Bold",
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const radii = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const layout = {
  screenPadding: 20,
  gutter: 20,
  maxContent: 760,
  tabBarHeight: 68,
  headerHeight: 56,
  hitSize: 46,
} as const;

export const motion = {
  fast: 160,
  base: 260,
  slow: 420,
  spring: { damping: 18, stiffness: 180, mass: 0.9 },
  softSpring: { damping: 22, stiffness: 120, mass: 0.9 },
} as const;

export const shadow = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#000000",
      shadowOpacity: 0.42,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 12 },
    },
    android: { elevation: 8 },
    default: {},
  }),
  float: Platform.select<ViewStyle>({
    ios: {
      shadowColor: "#000000",
      shadowOpacity: 0.6,
      shadowRadius: 28,
      shadowOffset: { width: 0, height: 18 },
    },
    android: { elevation: 14 },
    default: {},
  }),
  lime: Platform.select<ViewStyle>({
    ios: {
      shadowColor: colors.accent,
      shadowOpacity: 0.22,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: 10 },
    },
    android: { elevation: 4 },
    default: {},
  }),
} as const;

export const typography = {
  display: {
    fontFamily: fonts.display,
    fontSize: 52,
    lineHeight: 48,
    letterSpacing: -2.2,
    color: colors.white,
  } satisfies TextStyle,
  displaySmall: {
    fontFamily: fonts.display,
    fontSize: 38,
    lineHeight: 36,
    letterSpacing: -1.6,
    color: colors.white,
  } satisfies TextStyle,
  h1: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 32,
    letterSpacing: -1.2,
    color: colors.white,
  } satisfies TextStyle,
  h2: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 28,
    letterSpacing: -0.9,
    color: colors.white,
  } satisfies TextStyle,
  h3: {
    fontFamily: fonts.semibold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
    color: colors.white,
  } satisfies TextStyle,
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 23,
    color: colors.silver,
  } satisfies TextStyle,
  bodyStrong: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: colors.white,
  } satisfies TextStyle,
  small: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.silver,
  } satisfies TextStyle,
  label: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.7,
    textTransform: "uppercase",
    color: colors.silver,
  } satisfies TextStyle,
  detail: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 1.2,
    color: colors.muted,
  } satisfies TextStyle,
  price: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.2,
    color: colors.white,
  } satisfies TextStyle,
} as const;

export type TypographyVariant = keyof typeof typography;
export type ColorTone = "white" | "silver" | "muted" | "accent" | "ink" | "danger" | "warning";
