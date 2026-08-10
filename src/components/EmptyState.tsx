/**
 * EmptyState — the graceful "nothing here yet."
 *
 * The anti-reference is an emoji (🧾⏱️) where words would do. This is the
 * editorial alternative: a thin Ionicons glyph on a warm sunken disc, a
 * Cormorant italic headline, an Inter subhead. One component, every empty
 * surface — cart, tracker, board — so nothing shouts and nothing repeats.
 */
import React from "react";
import { View, Text, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
}

export function EmptyState({ icon, title, subtitle, style }: Props) {
  const theme = useTheme();
  return (
    <View style={[{ alignItems: "center", justifyContent: "center", paddingHorizontal: theme.space(8) }, style]}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: theme.radius.full,
          backgroundColor: theme.colors.surfaceSunken,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: theme.space(4),
        }}
      >
        <Ionicons name={icon} size={26} color={theme.colors.textMuted} />
      </View>
      <Text
        style={{
          color: theme.colors.text,
          fontFamily: theme.font.serif("semibold"),
          fontStyle: "italic",
          fontSize: theme.text.lg,
          textAlign: "center",
        }}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          style={{
            color: theme.colors.textMuted,
            fontFamily: theme.font.sans(),
            fontSize: theme.text.sm,
            textAlign: "center",
            marginTop: theme.space(1),
          }}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
