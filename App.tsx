/**
 * App entry — wires the providers every screen depends on, then mounts the root
 * navigator.
 *
 * Order matters: FontGate (type families ready) → I18n → FulalaProvider (Convex
 * + staff auth) → CartProvider (guest cart, needs Convex) → Theme → Navigation.
 * The auth gate lives in the navigator, not here, so a staff session can be
 * acquired/released without remounting the whole tree.
 */
import "react-native-gesture-handler";
import React from "react";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { I18nProvider } from "./src/i18n";
import { FulalaProvider } from "./src/lib/convex";
import { CartProvider } from "./src/lib/cart";
import { ThemeProvider, FontGate } from "./src/theme/ThemeContext";
import { RootNavigator } from "./src/navigation/RootNavigator";

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <FontGate>
          <I18nProvider>
            <FulalaProvider>
              <CartProvider>
                <ThemeProvider>
                  <StatusBar style="auto" />
                  <RootNavigator />
                </ThemeProvider>
              </CartProvider>
            </FulalaProvider>
          </I18nProvider>
        </FontGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
