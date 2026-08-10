/**
 * Fonts — the typography half of "typography is the interface."
 *
 * React Native loads each weight as its own family name (no weight synthesis
 * across files the way the web does), so every Cormorant/Inter/DM Mono weight
 * is a distinct string. We load them once at boot with `useFonts` and expose the
 * family-name maps here. Components never hardcode a font string — they ask the
 * theme: `theme.font.fontFamily("serif", "bold")`.
 *
 * The pairing (impeccable.md):
 *   serif  → Cormorant Garamond   — editorial headlines, the voice of the brand
 *   sans   → Inter                — body, UI, the workhorse
 *   mono   → DM Mono              — prices, the one place numbers get a typeface
 */
import { useFonts } from "expo-font";
import {
  CormorantGaramond_400Regular,
  CormorantGaramond_500Medium,
  CormorantGaramond_600SemiBold,
  CormorantGaramond_700Bold,
} from "@expo-google-fonts/cormorant-garamond";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { DMMono_400Regular, DMMono_500Medium } from "@expo-google-fonts/dm-mono";

export type SerifWeight = "regular" | "medium" | "semibold" | "bold";
export type SansWeight = "regular" | "medium" | "semibold" | "bold";
export type MonoWeight = "regular" | "medium";

export type FontFamily = "serif" | "sans" | "mono";
export type WeightFor<F extends FontFamily> = F extends "serif"
  ? SerifWeight
  : F extends "mono"
    ? MonoWeight
    : SansWeight;

/** The concrete family name strings RN will resolve, keyed by weight. */
export const SERIF: Record<SerifWeight, string> = {
  regular: "CormorantGaramond_400Regular",
  medium: "CormorantGaramond_500Medium",
  semibold: "CormorantGaramond_600SemiBold",
  bold: "CormorantGaramond_700Bold",
};

export const SANS: Record<SansWeight, string> = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
};

export const MONO: Record<MonoWeight, string> = {
  regular: "DMMono_400Regular",
  medium: "DMMono_500Medium",
};

const FONT_ENTRIES = {
  ...SERIF,
  ...SANS,
  ...MONO,
} as const;

export type FontEntryKey = keyof typeof FONT_ENTRIES;

/**
 * Loads every weight we use. Mount once near the root (see App.tsx). Returns
 * true once all families are ready — the app gates on this so the user never
 * sees a flash of the system font before ours lands.
 */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts({
    CormorantGaramond_400Regular,
    CormorantGaramond_500Medium,
    CormorantGaramond_600SemiBold,
    CormorantGaramond_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    DMMono_400Regular,
    DMMono_500Medium,
  });
  // If a family fails to load we still render — RN falls back to the system
  // font per-family rather than blanking the screen. Log once for diagnostics.
  if (error) console.warn("Font load error:", error);
  return loaded;
}

/** Resolve a family + weight to the RN fontFamily string. */
export function fontFamily<F extends FontFamily>(
  family: F,
  weight: WeightFor<F> = "regular" as WeightFor<F>,
): string {
  const table = family === "serif" ? SERIF : family === "mono" ? MONO : SANS;
  return (table as Record<string, string>)[weight] ?? table.regular;
}
