/**
 * Tracker — live status of the guest's latest order.
 *
 * Reads the most recent order for this session (submitted or beyond) and shows
 * the stage pipeline (submitted → preparing → ready → served → completed) with
 * the current step highlighted. A live Convex query means the screen updates the
 * instant the kitchen advances the ticket — no pull-to-refresh, no polling.
 *
 * For dine_in the guest watches the food progress. For preorder/delivery it
 * also tells them when to come in / when it's out for delivery. The payment
 * badge shows whether money has moved.
 */
import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { getSessionId } from "../../lib/session";
import { useLatestOrder, type CustomerOrder } from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { useT } from "../../i18n";
import { EmptyState } from "../../components/EmptyState";
import { projectStatus, type OrderStatus } from "../../domain/orderStateMachine";

const STAGES: OrderStatus[] = ["submitted", "preparing", "ready", "served", "completed"];

export function TrackerScreen() {
  const theme = useTheme();
  const { t } = useT();
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    getSessionId().then(setSessionId);
  }, []);

  const order = useLatestOrder(sessionId) as CustomerOrder | null | undefined;

  if (sessionId === null || order === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg, flex: 1 }]}>
        <EmptyState icon="time-outline" title={t("order.orderLoading")} />
      </View>
    );
  }

  const current = projectStatus(order.status);
  const reached = (s: OrderStatus) => STAGES.indexOf(current) >= STAGES.indexOf(s);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: theme.space(4) }}>
      <Text
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.serif("bold"),
          fontSize: theme.text["2xl"],
          lineHeight: theme.text["2xl"] * theme.leading["2xl"],
        }}
      >
        {t("order.orderProgressAria")}
      </Text>
      <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans(), fontSize: theme.text.sm, marginTop: 2 }}>
        {t("order.orderReceiptOrderNo")} #{order.dailyNumber ?? "—"}
      </Text>

      {order.paymentStatus === "paid" ? (
        <View
          style={{
            backgroundColor: theme.colors.surfaceSunken,
            borderColor: theme.colors.available,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            padding: theme.space(3),
            marginTop: theme.space(4),
            alignSelf: "flex-start",
          }}
        >
          <Text style={{ color: theme.colors.available, fontFamily: theme.font.sans("semibold"), fontSize: theme.text.sm }}>
            {t("order.orderPaidBadge")}
          </Text>
        </View>
      ) : null}

      <View style={{ marginTop: theme.space(4) }}>
        {STAGES.map((s, i) => {
          const done = reached(s);
          const active = current === s;
          return (
            <View key={s} style={styles.step}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: done ? theme.colors.accent : theme.colors.surface,
                    borderColor: active ? theme.colors.accent : theme.colors.border,
                    borderWidth: active ? 3 : 1,
                  },
                ]}
              >
                {done ? <Text style={{ color: theme.colors.accentText, fontWeight: theme.weight.bold }}>✓</Text> : null}
              </View>
              {i < STAGES.length - 1 ? (
                <View style={[styles.rail, { backgroundColor: reached(s) ? theme.colors.accent : theme.colors.border }]} />
              ) : null}
              <Text
                style={{
                  color: done ? theme.colors.text : theme.colors.textMuted,
                  fontFamily: theme.font.serif(active ? "semibold" : "regular"),
                  fontSize: theme.text.lg,
                  lineHeight: theme.text.lg * theme.leading.lg,
                  marginLeft: 14,
                }}
              >
                {t(`order.status.${s}`)}
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { fontSize: 15 },
  title: { marginBottom: 4 },
  paid: { borderWidth: 1, padding: 12, marginTop: 12, alignItems: "center" },
  step: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  rail: { position: "absolute", left: 13, top: 30, width: 2, height: 24 },
  stepLabel: { fontSize: 16, marginLeft: 14 },
});
