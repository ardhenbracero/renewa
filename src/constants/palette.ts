const light = {
  background: "#FAF9F6",
  surface: "#FFFFFF",
  backgroundElement: "#FFFFFF", // what ThemedView type="backgroundElement" uses
  surfaceMuted: "#F3F4F6",
  surfaceWarm: "#F3F1EC",
  border: "#E5E7EB",
  divider: "#F3F4F6",

  text: "#111827",
  textSecondary: "#6B7280",
  textTertiary: "#9CA3AF",
  onAccent: "#163300", // the lime accent is light, so text on it is dark

  accent: "#9EE770", // button and fill color
  accentText: "#3F7D1C", // green text, icons and outlines on a surface (lime is too light to read)
  accentSoft: "#ECFBE0", // tinted badge backgrounds

  amberSoft: "#FEF3C7",
  amberBorder: "#FDE68A",
  amberText: "#B45309",
  redSoft: "#FEE2E2",
  redBorder: "#FECACA",
  redText: "#DC2626",
  // "Positive" states (paid, active, local only) use the brand greens
  greenSoft: "#ECFBE0",
  greenBorder: "#C5F59E",
  greenText: "#3F7D1C",

  overlay: "rgba(0,0,0,0.4)",
  shadowOpacity: 0.06,
  cardBorder: "transparent",
  cardElevation: 2,
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  background: "#0C0C12",
  surface: "#17171F",
  backgroundElement: "#17171F",
  surfaceMuted: "#22222C",
  surfaceWarm: "#1F1F28",
  border: "#2B2B38",
  divider: "#242430",

  text: "#F5F5F8",
  textSecondary: "#A3A3B5",
  textTertiary: "#77778A",
  onAccent: "#163300",

  accent: "#9EE770",
  accentText: "#9EE770",
  accentSoft: "#22301A",

  amberSoft: "#3A2C0E",
  amberBorder: "#5C4513",
  amberText: "#FBBF24",
  redSoft: "#3F1A1A",
  redBorder: "#6B2626",
  redText: "#F87171",
  greenSoft: "#22301A",
  greenBorder: "#3A5A22",
  greenText: "#9EE770",

  overlay: "rgba(0,0,0,0.6)",
  shadowOpacity: 0,
  cardBorder: "#2B2B38", // shadows disappear on dark, so cards get a thin border
  cardElevation: 0,
};

export const palette = { light, dark };

// Brand gradient for hero cards, Pro and the launch animation (same in light
// and dark). It is light, so text and icons on it use ON_BRAND, not white.
export const BRAND_GRADIENT = ["#C5F59E", "#9EE770", "#7ACC4A"] as const;
export const ON_BRAND = "#163300";
export const onBrand = (opacity: number) => `rgba(22,51,0,${opacity})`;
