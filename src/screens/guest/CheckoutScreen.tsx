/**
 * Checkout — pay and submit. The money path, end to end.
 *
 * The guest's cart is local-only (see lib/cart.tsx). Here we write to the
 * server in the ONE sequence the contract requires, so all four order types
 * share one path and a typed order never coexists with a stray dine_in one:
 *
 *   1. createOrder(shape)   — establishes the correctly-typed active order
 *                              (dine_in for table guests; preorder/delivery/
 *                              retail validated by the domain shape rules).
 *   2. addItemToOrder × n   — the local tray becomes the order of record.
 *   3. [pay]                — non-dine-in types require payment BEFORE the
 *                              kitchen starts (requiresPaymentBeforePrepare).
 *                              We create a Stripe PaymentIntent via Convex,
 *                              confirm it with the RN SDK; the webhook marks
 *                              it paid. dine_in pays later at the table.
 *   4. submitOrder          — re-prices every line from the DB and stamps the
 *                              daily number. Server totals are authoritative
 *                              (CANON law 4 / D7).
 *
 * On success we reset to the guest tabs; the tracker (Track tab) reads the
 * latest order for this session.
 */
import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { useRoute, type RouteProp, useNavigation } from "@react-navigation/native";
import { getSessionId } from "../../lib/session";
import { useCart } from "../../lib/cart";
import {
  useCreateOrder,
  useAddItem,
  useSubmitOrder,
  useCreatePaymentIntent,
} from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { useT } from "../../i18n";
import { requiresPaymentBeforePrepare } from "../../domain/orderType";
import type { RootStackParamList } from "../../navigation/types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

type RouteP = RouteProp<RootStackParamList, "Checkout">;
type Nav = NativeStackNavigationProp<RootStackParamList>;

type Stage = "idle" | "creating" | "adding" | "paying" | "submitting" | "error";

export function CheckoutScreen() {
  const theme = useTheme();
  const { t } = useT();
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteP>();
  const { items, clear } = useCart();
  const { orderType, tableNumber, contact } = route.params;

  const createOrderMut = useCreateOrder();
  const addItemMut = useAddItem();
  const submitMut = useSubmitOrder();
  const createPI = useCreatePaymentIntent();

  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);

  const needsPayment = requiresPaymentBeforePrepare(orderType);
  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const busy = stage !== "idle" && stage !== "error";

  async function onConfirm() {
    setError(null);
    let sessionId: string;
    try {
      sessionId = await getSessionId();

      // 1. Establish the typed active order.
      setStage("creating");
      const orderId = (await createOrderMut({
        sessionId,
        orderType,
        tableNumber,
        contact,
      })) as unknown as string;
      if (!orderId) throw new Error(t("order.orderSubmitError"));

      // 2. Write the local tray as the order of record.
      setStage("adding");
      for (const item of items) {
        const { imageUrl: _imageUrl, isAvailable: _isAvailable, ...line } = item;
        await addItemMut({ sessionId, item: line });
      }

      // 3. Pay now if the type demands it (preorder/delivery/retail).
      if (needsPayment) {
        setStage("paying");
        let confirmPayment: (secret: string, opts: any) => Promise<unknown>;
        try {
          confirmPayment = await loadStripeConfirm();
        } catch (e: any) {
          setError(e?.message ?? t("order.orderPayNotConfigured"));
          setStage("error");
          return;
        }
        const { clientSecret } = (await createPI({ orderId })) as unknown as {
          clientSecret: string;
        };
        if (!clientSecret) {
          setError(t("order.orderPayCouldNotStart"));
          setStage("error");
          return;
        }
        const { error: payErr } = (await confirmPayment(clientSecret, {
          paymentMethodType: "Card",
        })) as { error?: { message?: string } };
        if (payErr) {
          setError(payErr?.message ?? t("order.orderPayFailed"));
          setStage("error");
          return;
        }
        // Webhook marks paid asynchronously; proceed to submit.
      }

      // 4. Submit — server re-prices and claims the daily number.
      setStage("submitting");
      await submitMut({ sessionId });

      clear();
      // Back to the tabs; the Track tab surfaces the just-submitted order.
      navigation.reset({ index: 0, routes: [{ name: "Guest" }] });
    } catch (e: any) {
      setError(e?.message ?? t("order.orderSubmitError"));
      setStage("error");
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.bg, padding: theme.space(4) }]}>
      <Text
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.serif("bold"),
          fontSize: theme.text["2xl"],
          lineHeight: theme.text["2xl"] * theme.leading["2xl"],
          marginBottom: 16,
        }}
      >
        {t("order.orderCheckout")}
      </Text>

      <View
        style={[
          styles.summary,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.md },
        ]}
      >
        {items.map((i, idx) => (
          <View key={`${i.menuItemId}-${idx}`} style={styles.line}>
            <Text style={{ color: theme.colors.text, fontFamily: theme.font.serif("semibold"), fontSize: theme.text.base }}>
              {i.quantity}× {i.name}
            </Text>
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
            {total} Kč
          </Text>
        </View>
      </View>

      {needsPayment ? (
        <Text style={{ color: theme.colors.textMuted, marginTop: theme.space(3) }}>
          {t("order.orderPayBefore")} · {t("tender.stripe")}
        </Text>
      ) : (
        <Text style={{ color: theme.colors.textMuted, marginTop: theme.space(3) }}>
          {t("order.orderPayAfter")}
        </Text>
      )}

      {error ? <Text style={{ color: theme.colors.unavailable, marginTop: theme.space(2) }}>{error}</Text> : null}

      <Pressable
        onPress={onConfirm}
        disabled={busy || items.length === 0}
        style={[
          styles.btn,
          {
            backgroundColor: busy ? theme.colors.textMuted : theme.colors.accent,
            borderRadius: theme.radius.md,
            marginTop: theme.space(5),
          },
        ]}
      >
        {busy ? (
          <ActivityIndicator color={theme.colors.accentText} />
        ) : (
          <Text
            style={{
              color: theme.colors.accentText,
              fontFamily: theme.font.sans("semibold"),
              fontSize: theme.text.base,
              letterSpacing: theme.tracking.wide,
            }}
          >
            {needsPayment ? t("order.orderPayConfirm") : t("order.orderCheckout")}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

/**
 * Lazy-resolve the RN Stripe `confirmPayment`. We don't init here — the app
 * calls `initStripe(publishableKey)` once at boot — we only confirm the
 * PaymentIntent the server created. Throws if the SDK is unavailable so the
 * caller shows the "not configured" message.
 */
async function loadStripeConfirm(): Promise<(secret: string, opts: any) => Promise<unknown>> {
  const mod = await import("@stripe/stripe-react-native");
  const confirmPayment = (mod as any).confirmPayment;
  if (typeof confirmPayment !== "function") throw new Error("Stripe SDK unavailable");
  return confirmPayment;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { marginBottom: 16 },
  summary: { borderWidth: 1, padding: 14 },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  totalLine: { borderTopWidth: 1, marginTop: 8, paddingTop: 8 },
  btn: { minHeight: 52, alignItems: "center", justifyContent: "center" },
});
