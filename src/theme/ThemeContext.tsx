/**
 * Bridges the device color scheme to the theme module, and gates the first
 * paint on our type families being ready.
 *
 * `useTheme()` gives every component the current `Theme` (light/dark). The
 * initial scheme follows the OS; a future settings screen can force one. The
 * context also exposes `useScheme()` for components that only need to know
 * "are we dark" (e.g. picking an icon color).
 *
 * Fonts: `useAppFonts()` loads the Cormorant/Inter/DM Mono families once. The
 * `FontGate` below blocks first paint until they're ready — "typography is the
 * interface," so a flash of the system font before ours lands would undercut
 * the whole craft premise. A failed load falls through (RN falls back per-family)
 * rather than blanking the screen.
 */
import React, { createContext, useContext, useMemo } from "react";
import { useColorScheme } from "react-native";
import { ActivityIndicator, View } from "react-native";
import { makeTheme, type Theme, type Scheme } from "./index";
import { useAppFonts } from "./fonts";

const ThemeContext = createContext<Theme>(makeTheme("light"));

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme: Scheme = useColorScheme() === "dark" ? "dark" : "light";
  const theme = useMemo(() => makeTheme(scheme), [scheme]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export function useScheme(): Scheme {
  return useContext(ThemeContext).scheme;
}

/** Blocks first paint until the type families load. Mounted once at the root. */
export function FontGate({ children }: { children: React.ReactNode }) {
  const ready = useAppFonts();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F7F3EC" }}>
        <ActivityIndicator color="#B5653F" />
      </View>
    );
  }
  return <>{children}</>;
}
