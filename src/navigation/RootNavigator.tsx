/**
 * Root navigator — the auth gate.
 *
 * If a staff session is present, the app opens on the staff board (the command
 * center). Otherwise the guest stack (tabs + detail + checkout). Logging in/out
 * swaps the tree without remounting the providers (they sit above us in App).
 *
 * A `ready` gate prevents a flash of guest UI while the stored token rehydrates
 * from SecureStore on launch.
 */
import React from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { useAuth } from "../lib/convex";
import { useTheme } from "../theme/ThemeContext";
import { GuestStack } from "./GuestStack";
import { StaffStack } from "./StaffStack";

export function RootNavigator() {
  const { user, ready } = useAuth();
  const theme = useTheme();

  if (!ready) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <NavigationContainer
      theme={{
        dark: theme.scheme === "dark",
        colors: {
          primary: theme.colors.accent,
          background: theme.colors.bg,
          card: theme.colors.surface,
          text: theme.colors.text,
          border: theme.colors.border,
          notification: theme.colors.accent,
        },
        fonts: {
          regular: { fontFamily: "System", fontWeight: "400" },
          medium: { fontFamily: "System", fontWeight: "500" },
          bold: { fontFamily: "System", fontWeight: "700" },
          heavy: { fontFamily: "System", fontWeight: "800" },
        },
      }}
    >
      {user ? <StaffStack /> : <GuestStack />}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
