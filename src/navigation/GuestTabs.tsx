/**
 * Guest tab navigator — the three things a guest does.
 *
 *  Menu   — browse categories + items, add to cart.
 *  Cart   — review the tray, choose order type, go to checkout.
 *  Track  — live status of the guest's latest order (the tracker).
 *
 * Icons are Ionicons line weights — restrained, single-weight strokes that read
 * as editorial chrome, never the 🍜🧾⏱️ emoji the brand brief calls out as the
 * anti-reference. Active tab tints the accent clay; inactive fades to warm gray.
 */
import React from "react";
import { StyleSheet } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeContext";
import { useT } from "../i18n";
import { MenuScreen } from "../screens/guest/MenuScreen";
import { CartScreen } from "../screens/guest/CartScreen";
import { TrackerScreen } from "../screens/guest/TrackerScreen";

const Tab = createBottomTabNavigator();

const ICON = {
  Menu: "restaurant-outline",
  Cart: "receipt-outline",
  Track: "time-outline",
} as const;

export function GuestTabs() {
  const theme = useTheme();
  const { t } = useT();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.accent,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={ICON[route.name as keyof typeof ICON]} size={size} color={color} />
        ),
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: theme.font.sans("medium"),
          fontSize: 11,
          letterSpacing: theme.tracking.wide,
          textTransform: "uppercase",
        },
      })}
    >
      <Tab.Screen name="Menu" component={MenuScreen} options={{ tabBarLabel: t("order.orderPageTitle") }} />
      <Tab.Screen name="Cart" component={CartScreen} options={{ tabBarLabel: t("order.orderCartTitle") }} />
      <Tab.Screen name="Track" component={TrackerScreen} options={{ tabBarLabel: t("order.orderProgressAria") }} />
    </Tab.Navigator>
  );
}
