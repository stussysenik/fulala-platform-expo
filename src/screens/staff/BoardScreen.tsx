/**
 * Board — the staff command center.
 *
 * A live Kanban of open orders grouped by kitchen stage (New / Preparing /
 * Ready / Served), most-urgent first. It is the single view every staff surface
 * projects from: a waiter sees the same tickets as the kitchen, just with
 * different actions (the role gates live server-side on the board query and the
 * advance/complete mutations).
 *
 * Tap a ticket → OrderDetail. The four columns map to the projected status;
 * `urgency` (computed server-side from dueAt + leadMinutes) drives sort and the
 * red overdue flag.
 */
import React from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { useAuth } from "../../lib/convex";
import { useBoardQuery, type BoardOrder } from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { useT } from "../../i18n";
import type { StaffStackParamList } from "../../navigation/staffTypes";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

type Props = NativeStackScreenProps<StaffStackParamList, "Board">;

const COLUMNS = [
  { key: "new", titleKey: "board.colNew", filter: (o: BoardOrder) => o.state === "submitted" },
  { key: "preparing", titleKey: "board.colPreparing", filter: (o: BoardOrder) => o.state === "preparing" },
  { key: "ready", titleKey: "board.colReady", filter: (o: BoardOrder) => o.state === "ready" },
  { key: "served", titleKey: "board.colServed", filter: (o: BoardOrder) => o.state === "served" },
] as const;

export function BoardScreen({ navigation }: Props) {
  const theme = useTheme();
  const { t } = useT();
  const { token } = useAuth();
  const feed = useBoardQuery(token) as any;

  if (!feed || !token) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <ActivityIndicator color={theme.colors.accent} />
        <Text style={{ color: theme.colors.textMuted, marginTop: theme.space(3) }}>
          {t("board.loading")}
        </Text>
      </View>
    );
  }

  const orders: BoardOrder[] = feed.orders ?? [];

  if (orders.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <Text style={{ color: theme.colors.textMuted, textAlign: "center", paddingHorizontal: 32 }}>
          {t("board.empty")}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={{ padding: theme.space(3), gap: theme.space(3) }}
    >
      {COLUMNS.map((col) => {
        const rows = orders.filter(col.filter);
        return (
          <View key={col.key} style={[styles.column, { backgroundColor: theme.colors.surfaceSunken, borderColor: theme.colors.border, borderRadius: theme.radius.md }]}>
            <View style={[styles.colHeader, { borderColor: theme.colors.border }]}>
              <Text style={{ color: theme.colors.text, fontFamily: theme.font.sans("bold"), fontSize: theme.text.sm, letterSpacing: theme.tracking.wide }}>
                {t(col.titleKey)}
              </Text>
              <View style={[styles.badge, { backgroundColor: theme.colors.accent, borderRadius: theme.radius.full }]}>
                <Text style={{ color: theme.colors.accentText, fontFamily: theme.font.mono("medium"), fontSize: theme.text.xs }}>
                  {rows.length}
                </Text>
              </View>
            </View>
            <ScrollView contentContainerStyle={{ padding: theme.space(2), gap: theme.space(2) }}>
              {rows.length === 0 ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>—</Text>
              ) : (
                rows.map((o) => <Ticket key={o._id} order={o} onPress={() => navigation.navigate("OrderDetail", { orderId: o._id })} />)
              )}
            </ScrollView>
          </View>
        );
      })}
    </ScrollView>
  );
}

function Ticket({ order, onPress }: { order: BoardOrder; onPress: () => void }) {
  const theme = useTheme();
  const { t } = useT();
  const overdue = order.urgency === "overdue";
  const urgent = order.urgency === "now";

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.ticket,
        {
          backgroundColor: theme.colors.surface,
          borderColor: overdue ? theme.colors.unavailable : urgent ? theme.colors.warning : theme.colors.border,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={{ color: theme.colors.text, fontFamily: theme.font.mono("medium"), fontSize: theme.text.sm }}>
          #{order.dailyNumber ?? "—"}
        </Text>
        {order.tableNumber ? (
          <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans(), fontSize: theme.text.xs }}>
            {t("board.table")} {order.tableNumber}
          </Text>
        ) : order.contact ? (
          <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans(), fontSize: theme.text.xs }} numberOfLines={1}>
            {order.contact.name}
          </Text>
        ) : null}
      </View>
      <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans(), fontSize: theme.text.xs, marginTop: 2 }}>
        {order.itemCount}× · {order.total} Kč
      </Text>
      {overdue ? (
        <Text
          style={{
            color: theme.colors.unavailable,
            fontFamily: theme.font.sans("semibold"),
            fontSize: 10,
            letterSpacing: theme.tracking.wide,
            marginTop: theme.space(1),
          }}
        >
          {t("board.overdue")}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  column: { width: 240, borderWidth: 1 },
  colHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 10, borderBottomWidth: 1 },
  badge: { minWidth: 22, height: 22, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  ticket: { borderWidth: 1, padding: 10 },
});
