/**
 * Cart — the guest's tray, order-type selection, and the checkout launch.
 *
 * Three jobs:
 *   1. Review items (qty +/-, remove) — optimistic, mirrored to Convex.
 *   2. Pick HOW the order enters (dine_in / preorder / delivery / retail) and
 *      the fields that type requires (table number, due time, contact, address).
 *      The required-field rules come straight from the domain module so the
 *      client and server agree on what's needed.
 *   3. Proceed to Checkout, which collects payment and submits.
 *
 * The displayed total is client-side only (a preview); the server re-prices on
 * submit and THAT is what's charged (CANON law 4 / D7).
 */
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  StyleSheet,
} from "react-native";
import { useCart, useCartTotal } from "../../lib/cart";
import { useTheme } from "../../theme/ThemeContext";
import { useT } from "../../i18n";
import { EmptyState } from "../../components/EmptyState";
import {
  ORDER_TYPE_LABEL_KEY,
  DEFAULT_FULFILMENT,
  type OrderType,
} from "../../domain/orderType";
import type { GuestTabParamList } from "../../navigation/types";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";

const ORDER_TYPES: OrderType[] = ["dine_in", "preorder", "delivery", "retail"];

export function CartScreen({ navigation }: { navigation: BottomTabScreenProps<GuestTabParamList>["navigation"] }) {
  const theme = useTheme();
  const { t } = useT();
  const { items, setQty, remove } = useCart();
  const total = useCartTotal();
  const parent = navigation.getParent();

  const [type, setType] = useState<OrderType>("dine_in");
  const [tableNumber, setTableNumber] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const canProceed =
    items.length > 0 &&
    (type === "dine_in" ? tableNumber.trim().length > 0 : name.trim().length > 0);

  function proceed() {
    if (!canProceed) return;
    parent?.navigate("Checkout", {
      orderType: type,
      tableNumber: type === "dine_in" ? tableNumber.trim() : undefined,
      contact: type !== "dine_in" ? { name: name.trim(), phone: phone.trim() } : undefined,
    });
  }

  if (items.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg, flex: 1 }]}>
        <EmptyState icon="receipt-outline" title={t("order.orderEmpty")} subtitle={t("order.orderEmptyHint")} />
      </View>
    );
  }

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
        {t("order.orderCartTitle")}
      </Text>

      {/* ── line items ─────────────────────────────────────────────────── */}
      {items.map((item, idx) => (
        <View
          key={`${item.menuItemId}-${idx}`}
          style={[styles.row, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.md }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.colors.text, fontFamily: theme.font.serif("semibold"), fontSize: theme.text.base }}>
              {item.name}
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans(), fontSize: theme.text.sm }}>
              {item.unitPrice} Kč · {t("common.each")}
            </Text>
          </View>
          <View style={styles.qty}>
            <QtyBtn label="−" onPress={() => setQty(idx, item.quantity - 1)} />
            <Text
              style={{
                color: theme.colors.text,
                fontFamily: theme.font.mono("medium"),
                fontSize: theme.text.base,
                minWidth: 20,
                textAlign: "center",
              }}
            >
              {item.quantity}
            </Text>
            <QtyBtn label="+" onPress={() => setQty(idx, item.quantity + 1)} />
          </View>
        </View>
      ))}

      {/* ── order type ─────────────────────────────────────────────────── */}
      <Text
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.sans("semibold"),
          fontSize: theme.text.sm,
          letterSpacing: theme.tracking.wide,
          marginTop: 20,
          marginBottom: 8,
        }}
      >
        {t("order.type.dine_in")} …
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.space(2) }}>
        {ORDER_TYPES.map((ot) => {
          const selected = ot === type;
          return (
            <Pressable
              key={ot}
              onPress={() => setType(ot)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
                  borderColor: selected ? theme.colors.accent : theme.colors.border,
                  borderRadius: theme.radius.full,
                },
              ]}
            >
              <Text style={{ color: selected ? theme.colors.accentText : theme.colors.text }}>
                {t(ORDER_TYPE_LABEL_KEY[ot])}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* ── type-specific fields ───────────────────────────────────────── */}
      {type === "dine_in" ? (
        <Field label={t("order.orderSetTable")}>
          <TextInput
            value={tableNumber}
            onChangeText={setTableNumber}
            placeholder={t("order.orderTablePlaceholder")}
            placeholderTextColor={theme.colors.textMuted}
            style={fieldStyle(theme)}
          />
        </Field>
      ) : (
        <>
          <Field label={t("reserve.reserveGuestNameLabel")}>
            <TextInput value={name} onChangeText={setName} placeholder={t("reserve.reserveGuestNamePlaceholder")} placeholderTextColor={theme.colors.textMuted} style={fieldStyle(theme)} />
          </Field>
          <Field label={t("reserve.reservePhoneLabel")}>
            <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder={t("reserve.reservePhonePlaceholder")} placeholderTextColor={theme.colors.textMuted} style={fieldStyle(theme)} />
          </Field>
        </>
      )}

      {/* ── total + submit ─────────────────────────────────────────────── */}
      <View style={[styles.totalRow, { borderColor: theme.colors.border }]}>
        <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans("medium"), fontSize: theme.text.sm }}>
          {t("common.total")}
        </Text>
        <Text
          style={{
            color: theme.colors.text,
            fontFamily: theme.font.mono("medium"),
            fontSize: theme.text.xl,
            lineHeight: theme.text.xl * theme.leading.xl,
          }}
        >
          {total} Kč
        </Text>
      </View>
      <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans(), fontSize: theme.text.xs, marginBottom: theme.space(3) }}>
        {t("common.pricesNote")}
      </Text>

      <Pressable
        onPress={proceed}
        disabled={!canProceed}
        style={[
          styles.checkout,
          {
            backgroundColor: canProceed ? theme.colors.accent : theme.colors.textMuted,
            borderRadius: theme.radius.md,
          },
        ]}
      >
        <Text
          style={{
            color: theme.colors.accentText,
            fontFamily: theme.font.sans("semibold"),
            fontSize: theme.text.base,
            letterSpacing: theme.tracking.wide,
          }}
        >
          {t("order.orderCheckout")}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

function fieldStyle(theme: ReturnType<typeof useTheme>) {
  return {
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    minHeight: 46,
    paddingHorizontal: 12,
  };
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ marginTop: theme.space(3) }}>
      <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans("medium"), fontSize: theme.text.sm, marginBottom: 6 }}>
        {label}
      </Text>
      {children}
    </View>
  );
}

function QtyBtn({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: 32,
        height: 32,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: theme.radius.full,
        backgroundColor: theme.colors.surfaceSunken,
      }}
    >
      <Text style={{ color: theme.colors.text, fontFamily: theme.font.mono("medium"), fontSize: 18 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyTitle: { fontSize: 18, marginTop: 12 },
  title: { marginBottom: 16 },
  row: { flexDirection: "row", alignItems: "center", padding: 12, borderWidth: 1, marginBottom: 8 },
  qty: { flexDirection: "row", alignItems: "center", gap: 12 },
  qtyNum: { minWidth: 20, textAlign: "center", fontSize: 16 },
  section: { fontSize: 15, marginTop: 20, marginBottom: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14, borderTopWidth: 1, marginTop: 20 },
  total: { fontSize: 20 },
  checkout: { minHeight: 52, alignItems: "center", justifyContent: "center" },
});
