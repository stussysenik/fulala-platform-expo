/**
 * Staff native stack — the command center and its drill-downs.
 *
 * The board is home. From it a role can open an order detail, and a manager can
 * reach history/settings. We use a native stack (not tabs) because staff flows
 * are hierarchical — you're on the board, you drill in, you come back — and a
 * swipe-back matches how staff actually works a busy service.
 */
import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "../theme/ThemeContext";
import { useT } from "../i18n";
import { BoardScreen } from "../screens/staff/BoardScreen";
import { OrderDetailScreen } from "../screens/staff/OrderDetailScreen";
import type { StaffStackParamList } from "./staffTypes";

const Stack = createNativeStackNavigator<StaffStackParamList>();

export function StaffStack() {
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
      <Stack.Screen
        name="Board"
        component={BoardScreen}
        options={{ title: t("board.title") }}
      />
      <Stack.Screen
        name="OrderDetail"
        component={OrderDetailScreen}
        options={{ title: t("order.orderPageTitle") }}
      />
    </Stack.Navigator>
  );
}
