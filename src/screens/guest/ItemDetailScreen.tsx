/**
 * Item detail — modifiers, a kitchen note, and add-to-cart.
 *
 * The guest can customize a bowl (noodle type, spice level, …) and leave a
 * note ("no peanuts"). We send only structured modifiers + note to the server;
 * the price is always the DB price, shown here for transparency but never sent.
 *
 * On add we call the cart's optimistic `add`, which mirrors to Convex and pops
 * back to the menu so the guest keeps browsing — the tray count on the Cart tab
 * updates live.
 */
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import { useFullMenu, type MenuItem } from "../../lib/api";
import { useCart } from "../../lib/cart";
import { useTheme } from "../../theme/ThemeContext";
import { useT } from "../../i18n";
import { ItemImage } from "../../components/ItemImage";
import type { RootStackParamList } from "../../navigation/types";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

type Props = NativeStackScreenProps<RootStackParamList, "ItemDetail">;

export function ItemDetailScreen({ navigation }: Props) {
  const theme = useTheme();
  const { t } = useT();
  const { add } = useCart();
  const { params } = useRoute<RouteProp<RootStackParamList, "ItemDetail">>();
  const categories = useFullMenu();

  const item = useMemo<MenuItem | null>(() => {
    if (!categories) return null;
    for (const c of categories) {
      const found = (c as any)?.items?.find((i: MenuItem) => i._id === params.itemId);
      if (found) return found;
    }
    return null;
  }, [categories, params.itemId]);

  // Selected modifier values, keyed by option group key.
  const [mods, setMods] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);

  if (categories === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  }
  if (!item) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <Text style={{ color: theme.colors.textMuted }}>{t("menu.itemUnavailable")}</Text>
      </View>
    );
  }

  const available = item.isAvailable !== false;
  // Snapshot into consts so the async closure sees non-nullable values (TS
  // would otherwise widen `item` back to its nullable declared type).
  const itemId = item._id;
  const itemName = item.name;
  const itemPrice = item.price;
  const itemImage = item.imageUrl;

  async function onAdd() {
    setAdding(true);
    await add({
      menuItemId: itemId,
      name: itemName,
      quantity: 1,
      unitPrice: itemPrice,
      selectedModifiers: mods,
      note: note.trim() || undefined,
      imageUrl: itemImage,
      isAvailable: available,
    });
    setAdding(false);
    navigation.goBack();
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bg }} contentContainerStyle={{ paddingBottom: theme.space(8) }}>
      <ItemImage
        uri={item.imageUrl}
        style={{ width: "100%", aspectRatio: 16 / 10, borderRadius: theme.radius.lg, backgroundColor: theme.colors.surfaceSunken }}
      />
      <View style={{ paddingHorizontal: theme.space(4), paddingTop: theme.space(4) }}>
      <Text
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.serif("bold"),
          fontSize: theme.text["2xl"],
          lineHeight: theme.text["2xl"] * theme.leading["2xl"],
        }}
      >
        {item.name}
      </Text>
      {item.description ? (
        <Text style={{ color: theme.colors.textMuted, fontFamily: theme.font.sans(), fontSize: theme.text.base, marginTop: 4 }}>
          {item.description}
        </Text>
      ) : null}
      <Text
        style={{
          color: theme.colors.accent,
          fontFamily: theme.font.mono("medium"),
          fontSize: theme.text.xl,
          lineHeight: theme.text.xl * theme.leading.xl,
          marginTop: theme.space(2),
        }}
      >
        {item.price} Kč
      </Text>

      {(item.optionGroups ?? []).map((group) => (
        <View key={group.key} style={{ marginTop: theme.space(4) }}>
          <Text style={{ color: theme.colors.text, fontFamily: theme.font.sans("semibold"), fontSize: theme.text.sm }}>
            {group.label ?? group.key}
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.space(2), marginTop: theme.space(2) }}>
            {group.values.map((v) => {
              const selected = mods[group.key] === v;
              return (
                <Pressable
                  key={v}
                  onPress={() => setMods((prev) => ({ ...prev, [group.key]: v }))}
                  style={[
                    styles.mod,
                    {
                      backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
                      borderColor: selected ? theme.colors.accent : theme.colors.border,
                      borderRadius: theme.radius.full,
                    },
                  ]}
                >
                  <Text style={{ color: selected ? theme.colors.accentText : theme.colors.text }}>
                    {v}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      <View style={{ marginTop: theme.space(5) }}>
        <Text style={{ color: theme.colors.text, fontFamily: theme.font.sans("semibold"), fontSize: theme.text.sm }}>
          {t("order.orderItemNotePlaceholder")}
        </Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          multiline
          placeholder={t("order.orderItemNotePlaceholder")}
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.note,
            {
              color: theme.colors.text,
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.md,
            },
          ]}
        />
      </View>

      <Pressable
        onPress={onAdd}
        disabled={!available || adding}
        style={[
          styles.addBtn,
          {
            backgroundColor: available ? theme.colors.accent : theme.colors.textMuted,
            borderRadius: theme.radius.md,
            marginTop: theme.space(6),
            opacity: adding ? 0.7 : 1,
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
          {adding ? t("common.loading") : `${t("order.orderIncreaseQty")} · ${item.price} Kč`}
        </Text>
      </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  name: {},
  price: { fontSize: 18 },
  groupLabel: { fontSize: 15 },
  mod: { paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1 },
  note: { borderWidth: 1, padding: 12, minHeight: 60, textAlignVertical: "top", marginTop: 8 },
  addBtn: { minHeight: 52, alignItems: "center", justifyContent: "center" },
  addText: { fontSize: 16 },
});
