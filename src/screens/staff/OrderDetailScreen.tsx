/**
 * OrderDetail — one ticket, end to end.
 *
 * Drills in from the board. Shows the full order of record (items, modifiers,
 * notes, prices — server-authoritative), where it goes (table / address / contact),
 * and how money stands. The action rail below is the role-gated control surface:
 *
 *   kitchen+  → Start / Ready / Serve / Complete   (kds:advance, kds:complete)
 *   manager+  → Cancel (reason → ledger)            (orders:cancelOrder)
 *   manager+  → Refund (paid only, reason → ledger) (payments:refundOrder)
 *
 * Every button is gated on the staff user's role (client hint — the server
 * re-enforces its own tier), and the action maps to the kitchen state machine so
 * a ticket can only move forward: submitted→preparing→ready→served→completed.
 * The live query re-renders the instant any role advances the ticket elsewhere.
 */
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "../../theme/ThemeContext";
import { useT } from "../../i18n";
import { useAuth } from "../../lib/convex";
import { useOrder } from "../../lib/api";
import { useAdvance, useComplete, useCancelOrder, useRefund } from "../../lib/api";
import { projectStatus, type KdsStatus } from "../../domain/orderStateMachine";
import type { StaffStackParamList } from "../../navigation/staffTypes";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

type Props = NativeStackScreenProps<StaffStackParamList, "OrderDetail">;

type Rail = "none" | "advancing" | "completing" | "cancelling" | "refunding";

export function OrderDetailScreen({ route }: Props) {
  const theme = useTheme();
  const { t } = useT();
  const { user, token } = useAuth();
  const { orderId } = route.params;
  const order = useOrder(orderId);

  const advanceMut = useAdvance();
  const completeMut = useComplete();
  const cancelMut = useCancelOrder();
  const refundMut = useRefund();

  const [reason, setReason] = useState("");
  const [reasonAction, setReasonAction] = useState<"cancel" | "refund" | null>(null);
  const [rail, setRail] = useState<Rail>("none");
  const [error, setError] = useState<string | null>(null);

  if (order === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }
  if (!order) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <Text style={{ color: theme.colors.textMuted }}>{t("board.empty")}</Text>
      </View>
    );
  }

  const role = user?.role;
  const canKitchen = role === "kitchen" || role === "manager" || role === "owner";
  const canManager = role === "manager" || role === "owner";

  // The board projects status from (status, kdsStatus); replicate it here so the
  // action rail matches what the board column showed. kdsStatus lives on the row.
  const kdsStatus = (order as any).kdsStatus as KdsStatus | null | undefined;
  const state = projectStatus(order.status, kdsStatus);

  const paid = order.paymentStatus === "paid";

  // The single forward action for the current kitchen state.
  const forward = state === "submitted" ? "preparing" : state === "preparing" ? "ready" : state === "ready" ? "served" : null;
  const forwardLabel =
    state === "submitted" ? t("board.btnStart") : state === "preparing" ? t("board.btnReady") : state === "ready" ? t("board.btnServe") : null;

  async function doAdvance() {
    if (!forward) return;
    setError(null);
    setRail("advancing");
    try {
      await advanceMut({ token, orderId, to: forward });
    } catch (e: any) {
      setError(e?.message ?? "Could not advance");
    } finally {
      setRail("none");
    }
  }

  async function doComplete() {
    setError(null);
    setRail("completing");
    try {
      await completeMut({ token, orderId });
    } catch (e: any) {
      setError(e?.message ?? "Could not complete");
    } finally {
      setRail("none");
    }
  }

  function openReason(action: "cancel" | "refund") {
    setReason("");
    setReasonAction(action);
  }

  async function submitReason() {
    const action = reasonAction;
    const trimmed = reason.trim();
    setReasonAction(null);
    if (!action || !trimmed) return;
    setError(null);
    setRail(action === "cancel" ? "cancelling" : "refunding");
    try {
      if (action === "cancel") await cancelMut({ token, orderId, reason: trimmed });
      else await refundMut({ orderId, reason: trimmed });
    } catch (e: any) {
      setError(e?.message ?? "Action failed");
    } finally {
      setRail("none");
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bg }} contentContainerStyle={{ padding: theme.space(4), paddingBottom: 120 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: theme.colors.text, fontFamily: theme.font.serif("bold"),
            fontSize: theme.text["2xl"],
            lineHeight: theme.text["2xl"] * theme.leading["2xl"] }}>
          #{order.dailyNumber ?? "—"}
        </Text>
        <View
          style={[
            styles.badge,
            { backgroundColor: paid ? theme.colors.available : theme.colors.surfaceSunken, borderRadius: theme.radius.full },
          ]}
        >
          <Text style={{ color: paid ? "#FFFFFF" : theme.colors.textMuted, fontSize: 12, fontWeight: theme.weight.semibold }}>
            {paid ? t("order.orderPaidBadge") : t(`payment.${order.paymentStatus ?? "unpaid"}`)}
          </Text>
        </View>
      </View>

      <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans(), fontSize: theme.text.sm, marginTop: 2 }}>
        {t(`order.type.${order.orderType}`)}
        {order.tableNumber ? ` · ${t("board.table")} ${order.tableNumber}` : ""}
        {order.contact?.name ? ` · ${order.contact.name}` : ""}
        {order.address ? ` · ${order.address.line1}, ${order.address.city}` : ""}
      </Text>

      <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.md, marginTop: theme.space(4) }]}>
        {order.items.map((i, idx) => (
          <View key={`${i.menuItemId}-${idx}`} style={[styles.line, { borderColor: theme.colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.colors.text, fontFamily: theme.font.serif("semibold"), fontSize: theme.text.base }}>
                {i.quantity}× {i.name}
              </Text>
              {i.selectedModifiers ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                  {Object.values(i.selectedModifiers).filter(Boolean).join(" · ")}
                </Text>
              ) : null}
              {i.note ? (
                <Text style={{ color: theme.colors.warning, fontSize: 12 }}>“{i.note}”</Text>
              ) : null}
            </View>
            <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.mono("regular"), fontSize: theme.text.sm }}>
              {i.unitPrice * i.quantity} Kč
            </Text>
          </View>
        ))}
        <View style={[styles.line, styles.totalLine, { borderColor: theme.colors.border }]}>
          <Text style={{ color: theme.colors.text, fontFamily: theme.font.sans("semibold"), fontSize: theme.text.base }}>
            {t("common.total")}
          </Text>
          <Text style={{ color: theme.colors.accent, fontFamily: theme.font.mono("medium"), fontSize: theme.text.xl }}>
            {order.total} Kč
          </Text>
        </View>
      </View>

      {error ? <Text style={{ color: theme.colors.unavailable, marginTop: theme.space(3) }}>{error}</Text> : null}

      {canKitchen && forwardLabel ? (
        <Action label={forwardLabel} onPress={doAdvance} busy={rail === "advancing"} primary theme={theme} />
      ) : null}
      {canKitchen && state === "served" ? (
        <Action label={t("board.btnComplete")} onPress={doComplete} busy={rail === "completing"} theme={theme} />
      ) : null}

      {canManager ? (
        <Action label={t("board.btnCancel")} onPress={() => openReason("cancel")} busy={rail === "cancelling"} danger theme={theme} />
      ) : null}
      {canManager && paid ? (
        <Action label={t("board.btnRefund")} onPress={() => openReason("refund")} busy={rail === "refunding"} danger theme={theme} />
      ) : null}

      <Modal visible={reasonAction !== null} transparent animationType="fade" onRequestClose={() => setReasonAction(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.lg }]}>
            <Text style={{ color: theme.colors.text, fontWeight: theme.weight.bold, fontSize: 16 }}>
              {reasonAction === "cancel" ? t("board.cancelTitle") : t("board.btnRefund")}
            </Text>
            <Text style={{ color: theme.colors.textMuted, marginTop: 6, marginBottom: 12 }}>
              {reasonAction === "cancel" ? t("board.cancelBody") : t("board.cancelReason")}
            </Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder={t("board.cancelReason")}
              placeholderTextColor={theme.colors.textMuted}
              autoFocus
              style={[styles.input, { color: theme.colors.text, borderColor: theme.colors.border, borderRadius: theme.radius.md }]}
            />
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
              <Pressable onPress={() => setReasonAction(null)}>
                <Text style={{ color: theme.colors.textMuted, fontWeight: theme.weight.semibold, padding: 8 }}>
                  {t("board.cancelBack")}
                </Text>
              </Pressable>
              <Pressable onPress={submitReason} disabled={!reason.trim()}>
                <Text
                  style={{
                    color: reason.trim() ? theme.colors.unavailable : theme.colors.textMuted,
                    fontWeight: theme.weight.bold,
                    padding: 8,
                  }}
                >
                  {reasonAction === "cancel" ? t("board.btnCancel") : t("board.btnRefund")}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function Action({
  label,
  onPress,
  busy,
  primary,
  danger,
  theme,
}: {
  label: string;
  onPress: () => void;
  busy: boolean;
  primary?: boolean;
  danger?: boolean;
  theme: ReturnType<typeof useTheme>;
}) {
  const bg = danger ? theme.colors.unavailable : primary ? theme.colors.accent : theme.colors.surfaceSunken;
  const fg = danger || primary ? "#FFFFFF" : theme.colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      style={[styles.action, { backgroundColor: busy ? theme.colors.textMuted : bg, borderRadius: theme.radius.md, marginTop: theme.space(3) }]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={{ color: fg, fontFamily: theme.font.sans("semibold"), fontSize: theme.text.base, letterSpacing: theme.tracking.wide }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  badge: { paddingHorizontal: 12, paddingVertical: 4 },
  card: { borderWidth: 1, padding: 14 },
  line: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, paddingVertical: 8, borderBottomWidth: 1 },
  totalLine: { borderBottomWidth: 0, borderTopWidth: 1, marginTop: 6, paddingTop: 10 },
  action: { minHeight: 50, alignItems: "center", justifyContent: "center" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 24 },
  modalCard: { borderWidth: 1, padding: 18 },
  input: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, minHeight: 44 },
});
