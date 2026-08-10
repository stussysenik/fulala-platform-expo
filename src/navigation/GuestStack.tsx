/**
 * Guest native stack — wraps the tab navigator and the screens a tab pushes.
 *
 * A tab can only push onto its OWN parent stack, so ItemDetail and Checkout
 * live here alongside the tabs (not on the root stack). The tabs are the home
 * screen; detail/checkout push on top and swipe back. Login is presented as a
 * modal from here too (a staff session swaps the whole tree at the root).
 */
import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "../theme/ThemeContext";
import { useT } from "../i18n";
import { GuestTabs } from "./GuestTabs";
import { ItemDetailScreen } from "../screens/guest/ItemDetailScreen";
import { CheckoutScreen } from "../screens/guest/CheckoutScreen";
import { LoginScreen } from "../screens/staff/LoginScreen";
import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function GuestStack() {
  const theme = useTheme();
  const { t } = useT();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontWeight: theme.weight.bold },
        contentStyle: { backgroundColor: theme.colors.bg },
      }}
    >
      <Stack.Screen name="Guest" component={GuestTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="ItemDetail"
        component={ItemDetailScreen}
        options={{ title: t("order.orderPageTitle") }}
      />
      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{ title: t("order.orderCheckout") }}
      />
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ presentation: "modal", title: t("auth.loginTitle") }}
      />
    </Stack.Navigator>
  );
}
