/**
 * Theme — the single source of visual truth for the native app.
 *
 * The law of the look-and-feel lives in the web repo's impeccable.md; this file
 * is its native expression. A token is defined once here; components never
 * hardcode a color, space, font, or size — they ask `theme`.
 *
 * ── Warm editorial palette ─────────────────────────────────────────────────
 * Cold neutral grays are out. The surface reads as cream and clay, the accent
 * as a restrained terracotta — appetizing, warm, precise. Text is a deep warm
 * charcoal, never pure black. Every color earns the appetite or gets out of the
 * way (impeccable.md principle 5: food is the art).
 *
 * ── Typography is the interface ───────────────────────────────────────────
 * Cormorant Garamond for editorial headlines (the brand voice), Inter for body
 * and UI (the workhorse), DM Mono for prices (the one place numbers get a
 * typeface). Strong scale contrast, generous line height, tracked-out labels —
 * editorial rhythm, not a document.
 */
import { SERIF, SANS, MONO, fontFamily } from "./fonts";
import type { FontFamily, WeightFor, SerifWeight, SansWeight, MonoWeight } from "./fonts";

export type Scheme = "light" | "dark";

export interface ColorTokens {
  text: string;
  textMuted: string;
  bg: string;
  surface: string;
  surfaceSunken: string;
  border: string;
  accent: string;
  accentText: string;
  available: string;
  unavailable: string;
  warning: string;
  /** Kitchen-stage tint — one per projected state so a ticket reads at a glance. */
  preparing: string;
  ready: string;
  served: string;
}

/** Named editorial line heights keyed to the text scale (unitless = rn multiplies by fontSize). */
export type LeadingKey = "display" | "3xl" | "2xl" | "xl" | "lg" | "base" | "sm" | "xs";

export interface Theme {
  colors: ColorTokens;
  /** Incremental spacing: space(1) = 6px. Generous multipliers do the breathing. */
  space: (n: number) => number;
  /** Named editorial gaps for moments that need a named rhythm, not a multiple. */
  gap: { xs: number; sm: number; md: number; lg: number; xl: number; xxl: number };
  radius: { sm: number; md: number; lg: number; xl: number; full: number };
  text: { xs: number; sm: number; base: number; lg: number; xl: number; "2xl": number; "3xl": number; display: number };
  /** Line-height multipliers per text size — generous for editorial breathing. */
  leading: Record<LeadingKey, number>;
  /** Letter-spacing in px per use case. */
  tracking: { tight: number; normal: number; wide: number };
  weight: { regular: "400"; medium: "500"; semibold: "600"; bold: "700" };
  shadow: { sm: object; md: object };
  scheme: Scheme;
  /** Typography API: the single seam every component uses to pick a typeface. */
  font: {
    family: <F extends FontFamily>(family: F, weight?: WeightFor<F>) => string;
    serif: (weight?: SerifWeight) => string;
    sans: (weight?: SansWeight) => string;
    mono: (weight?: MonoWeight) => string;
    /** The raw family-name maps (for StyleSheet.create, which can't call fns). */
    face: { serif: typeof SERIF; sans: typeof SANS; mono: typeof MONO };
  };
}

const SPACE_UNIT = 6;

// ── Warm light palette (the default — warm, inviting, not cold) ───────────────
const lightColors: ColorTokens = {
  text: "#2A241E", // deep warm charcoal, not pure black
  textMuted: "#8A7E70", // warm gray
  bg: "#F7F3EC", // warm cream
  surface: "#FFFFFF", // clean card white
  surfaceSunken: "#F0EBE4", // sunken warm
  border: "#E5DDD2", // warm light border
  accent: "#B5653F", // restrained terracotta/clay — appetizing, not loud
  accentText: "#FFFFFF",
  available: "#5C7A56", // muted sage — "in stock" without shouting
  unavailable: "#B8736B", // muted clay-rose — graceful mute, not alarm red
  warning: "#C98A3A", // warm amber
  preparing: "#C98A3A", // amber — hot, in progress
  ready: "#3D7A8C", // muted teal — the one cool note, "ready" pops
  served: "#5C7A56", // sage — settled, done
};

// ── Dark palette (kept for OS-follow; light is the brand) ─────────────────────
const darkColors: ColorTokens = {
  text: "#F2EDE6",
  textMuted: "#A89F93",
  bg: "#16130F",
  surface: "#201C17",
  surfaceSunken: "#2A251E",
  border: "#332D25",
  accent: "#D0805C",
  accentText: "#16130F",
  available: "#7DA077",
  unavailable: "#C98F87",
  warning: "#D9A25C",
  preparing: "#D9A25C",
  ready: "#6BA0B3",
  served: "#7DA077",
};

const radius = { sm: 6, md: 10, lg: 16, xl: 24, full: 999 };

const text = { xs: 11, sm: 13, base: 15, lg: 17, xl: 21, "2xl": 28, "3xl": 36, display: 44 };

// Generous editorial line heights — breathing room is a feature.
const leading: Record<LeadingKey, number> = {
  display: 1.1,
  "3xl": 1.15,
  "2xl": 1.2,
  xl: 1.3,
  lg: 1.35,
  base: 1.45,
  sm: 1.4,
  xs: 1.35,
};

const tracking = { tight: -0.2, normal: 0, wide: 0.12 } as const;

const weight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
} as const;

const shadow = {
  sm: { shadowColor: "#2A241E", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 1 },
  md: { shadowColor: "#2A241E", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 },
} as const;

const gap = { xs: 4, sm: 8, md: 12, lg: 20, xl: 28, xxl: 40 };

function buildTheme(scheme: Scheme): Theme {
  const colors = scheme === "dark" ? darkColors : lightColors;
  return {
    colors,
    space: (n: number) => n * SPACE_UNIT,
    gap,
    radius,
    text,
    leading,
    tracking,
    weight,
    shadow,
    scheme,
    font: {
      family: fontFamily,
      serif: (w) => fontFamily("serif", w),
      sans: (w) => fontFamily("sans", w),
      mono: (w) => fontFamily("mono", w),
      face: { serif: SERIF, sans: SANS, mono: MONO },
    },
  };
}

export function makeTheme(scheme: Scheme): Theme {
  return buildTheme(scheme);
}

export const lightTheme = makeTheme("light");
export const darkTheme = makeTheme("dark");
