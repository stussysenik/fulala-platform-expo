/**
 * Menu — the guest's front door, and the editorial centerpiece of the app.
 *
 * Not a generic e-commerce grid (that's the anti-reference). This is a single-
 * column editorial list — the rhythm of a well-set menu. Each row is a dish:
 * a square of food photography on the left, a Cormorant headline, the Chinese
 * name in italic, a one-line description, dietary notes, and a DM Mono price
 * flush right. Generous whitespace does the breathing; one staggered Reveal
 * wave does the motion; everything else is still.
 *
 * Availability is graceful, not shouting: an unavailable dish dims to a muted
 * clay-rose with a small "currently unavailable" note — never a 🔴 SOLD OUT
 * overlay. We never trust a client price: the row shows the DB price, and the
 * cart sends only item id + quantity (CANON law 4).
 *
 * The data is a live Convex query — if the kitchen 86's an item it dims here
 * within a second, before the guest can add it.
 */
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useFullMenu, type Category, type MenuItem } from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { useT } from "../../i18n";
import { Reveal } from "../../components/Reveal";
import { ItemImage } from "../../components/ItemImage";
import { allergenLabel } from "../../domain/allergens";
import type { GuestTabParamList, RootStackParamList } from "../../navigation/types";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

type TabNav = BottomTabScreenProps<GuestTabParamList>["navigation"];
type RootNav = NativeStackNavigationProp<RootStackParamList>;

const LANGS = [
  { id: "cs", label: "CS" },
  { id: "en", label: "EN" },
  { id: "zh", label: "中" },
] as const;

export function MenuScreen({ navigation }: { navigation: TabNav }) {
  const rootNav = navigation.getParent() as unknown as RootNav | null;
  const theme = useTheme();
  const { t, setLang, lang } = useT();
  const categories = useFullMenu();
  const [active, setActive] = useState<string | null>(null);

  if (categories === undefined) {
    return (
      <Centered>
        <ActivityIndicator color={theme.colors.accent} />
        <Text
          style={{
            color: theme.colors.textMuted,
            marginTop: theme.space(3),
            fontFamily: theme.font.sans(),
            fontSize: theme.text.sm,
          }}
        >
          {t("common.loading")}
        </Text>
      </Centered>
    );
  }

  const list = categories ?? [];
  const activeCategory = active ?? list[0]?._id ?? null;
  const items = activeCategory ? itemsInCategory(activeCategory, list) : [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.bg }} contentContainerStyle={{ paddingBottom: theme.space(8) }}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={{ paddingHorizontal: theme.space(4), paddingTop: theme.space(6) }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: theme.colors.text,
                fontFamily: theme.font.serif("bold"),
                fontSize: theme.text.display,
                lineHeight: theme.text.display * theme.leading.display,
                letterSpacing: theme.tracking.tight,
              }}
            >
              Fulala
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontFamily: theme.font.serif("regular"),
                fontStyle: "italic",
                fontSize: theme.text.lg,
                lineHeight: theme.text.lg * theme.leading.lg,
                marginTop: theme.space(1),
              }}
            >
              {t("menu.subtitle")}
            </Text>
          </View>

          {/* Language toggle — restrained segmented control. CS · EN now;
              ZH lands with the i18n slice (Task 5). */}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: theme.colors.surfaceSunken,
              borderRadius: theme.radius.full,
              padding: 3,
            }}
          >
            {LANGS.map((l) => {
              const selected = lang === l.id;
              return (
                <Pressable
                  key={l.id}
                  onPress={() => setLang(l.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Language ${l.label}`}
                  accessibilityState={{ selected }}
                  style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radius.full }}
                >
                  <Text
                    style={{
                      color: selected ? theme.colors.accent : theme.colors.textMuted,
                      fontFamily: theme.font.sans(selected ? "semibold" : "medium"),
                      fontSize: theme.text.xs,
                      letterSpacing: theme.tracking.wide,
                    }}
                  >
                    {l.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Text
          style={{
            color: theme.colors.textMuted,
            fontFamily: theme.font.sans(),
            fontSize: theme.text.xs,
            marginTop: theme.space(2),
          }}
        >
          {t("common.pricesNote")}
        </Text>
      </View>

      {/* ── Category chips ──────────────────────────────────────────────── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginTop: theme.space(5) }}
        contentContainerStyle={{
          paddingHorizontal: theme.space(4),
          gap: theme.space(2),
          paddingRight: theme.space(4),
        }}
      >
        {list.map((c) => {
          const selected = c._id === activeCategory;
          return (
            <Pressable
              key={c._id}
              onPress={() => setActive(c._id)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              style={{
                paddingHorizontal: theme.space(3),
                paddingVertical: theme.space(2),
                borderRadius: theme.radius.full,
                backgroundColor: selected ? theme.colors.text : theme.colors.surface,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: selected ? theme.colors.text : theme.colors.border,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  color: selected ? theme.colors.surface : theme.colors.text,
                  fontFamily: theme.font.sans(selected ? "semibold" : "medium"),
                  fontSize: theme.text.sm,
                  letterSpacing: theme.tracking.wide,
                }}
              >
                {c.displayName}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* ── Items ───────────────────────────────────────────────────────── */}
      <View style={{ paddingHorizontal: theme.space(4), marginTop: theme.space(4) }}>
        {items.length === 0 ? (
          <Reveal index={0}>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontFamily: theme.font.serif("regular"),
                fontStyle: "italic",
                fontSize: theme.text.lg,
                paddingVertical: theme.space(6),
                textAlign: "center",
              }}
            >
              {t("board.empty")}
            </Text>
          </Reveal>
        ) : (
          items.map((item, i) => (
            <DishRow
              key={item._id}
              item={item}
              index={i}
              onPress={() => rootNav?.navigate("ItemDetail", { itemId: item._id })}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}

function itemsInCategory(categoryId: string, categories: Category[]): MenuItem[] {
  // getFullMenu returns categories with their items embedded at runtime; the
  // TS type doesn't model the join, so we reach through `any` (the data is
  // trusted — it's our own Convex documents).
  const cat = categories.find((c) => c._id === categoryId);
  return (cat as any)?.items ?? [];
}

function DishRow({ item, index, onPress }: { item: MenuItem; index: number; onPress: () => void }) {
  const theme = useTheme();
  const { t } = useT();
  const available = item.isAvailable !== false;

  const dietary: string[] = [];
  if (item.isFeatured) dietary.push(t("common.featured"));
  if (item.isSweet) dietary.push(t("common.sweet"));
  if (item.isGlutenFree) dietary.push(t("common.glutenFree"));

  const a11yLabel = [
    item.name,
    item.nameChinese ?? "",
    `${item.price} Kč`,
    available ? "" : t("menu.itemUnavailable"),
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Reveal index={index}>
      <Pressable
        onPress={available ? onPress : undefined}
        disabled={!available}
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        accessibilityState={{ disabled: !available }}
        style={{ opacity: available ? 1 : 0.5, paddingVertical: theme.space(3) }}
      >
        <View style={{ flexDirection: "row", alignItems: "stretch", gap: theme.space(3) }}>
          <ItemImage
            uri={item.imageUrl}
            style={{
              width: 88,
              height: 88,
              borderRadius: theme.radius.lg,
            }}
          />

          <View style={{ flex: 1, justifyContent: "space-between" }}>
            <View>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: theme.space(2) }}>
                <Text
                  numberOfLines={2}
                  style={{
                    color: theme.colors.text,
                    fontFamily: theme.font.serif("semibold"),
                    fontSize: theme.text.lg,
                    lineHeight: theme.text.lg * theme.leading.lg,
                    flexShrink: 1,
                  }}
                >
                  {item.name}
                </Text>
                {item.signatureEmoji ? (
                  <Text style={{ fontSize: theme.text.sm, color: theme.colors.textMuted }}>{item.signatureEmoji}</Text>
                ) : null}
              </View>

              {item.nameChinese ? (
                <Text
                  numberOfLines={1}
                  style={{
                    color: theme.colors.textMuted,
                    fontFamily: theme.font.serif("regular"),
                    fontStyle: "italic",
                    fontSize: theme.text.sm,
                  }}
                >
                  {item.nameChinese}
                </Text>
              ) : null}

              {item.description ? (
                <Text
                  numberOfLines={2}
                  style={{
                    color: theme.colors.textMuted,
                    fontFamily: theme.font.sans(),
                    fontSize: theme.text.sm,
                    lineHeight: theme.text.sm * theme.leading.sm,
                    marginTop: 2,
                  }}
                >
                  {item.description}
                </Text>
              ) : null}
            </View>

            {dietary.length > 0 || (item.allergenNumbers?.length ?? 0) > 0 ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.space(2), marginTop: theme.space(1) }}>
                {dietary.map((label) => (
                  <Text
                    key={label}
                    style={{
                      color: theme.colors.textMuted,
                      fontFamily: theme.font.sans("medium"),
                      fontSize: theme.text.xs,
                      letterSpacing: theme.tracking.wide,
                    }}
                  >
                    {label.toUpperCase()}
                  </Text>
                ))}
                {item.allergenNumbers?.map((n) => (
                  <View
                    key={n}
                    style={{
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: theme.radius.sm,
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: theme.colors.border,
                    }}
                  >
                    <Text
                      style={{
                        color: theme.colors.textMuted,
                        fontFamily: theme.font.mono("regular"),
                        fontSize: 10,
                      }}
                    >
                      {n}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          {/* Price column — DM Mono, flush right. */}
          <View style={{ alignItems: "flex-end", justifyContent: "space-between" }}>
            <Text
              style={{
                color: theme.colors.accent,
                fontFamily: theme.font.mono("medium"),
                fontSize: theme.text.lg,
                lineHeight: theme.text.lg * theme.leading.lg,
              }}
            >
              {item.price}
              <Text style={{ fontSize: theme.text.sm }}> Kč</Text>
            </Text>
            {!available ? (
              <Text
                style={{
                  color: theme.colors.unavailable,
                  fontFamily: theme.font.sans("medium"),
                  fontSize: theme.text.xs,
                  letterSpacing: theme.tracking.wide,
                }}
              >
                {t("menu.itemUnavailable")}
              </Text>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Reveal>
  );
}

/** Resolve an item's allergen numbers to a readable list (for the legend/help). */
export function allergenSummary(nums: number[] | undefined, lang: "en" | "cs" | "zh"): string {
  if (!nums?.length) return "";
  return nums.map((n) => `${n} ${allergenLabel(n, lang)}`).join(", ");
}

function Centered({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.bg }}>
      {children}
    </View>
  );
}
