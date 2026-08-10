/**
 * ItemImage — food imagery with a graceful fallback.
 *
 * If an item has no image (or it fails to load), we show a warm sunken block
 * instead of a broken-icon or a gray placeholder — the dish card still reads as
 * intentional editorial chrome. The image covers its frame; the placeholder is
 * the same shape, so layout never jumps between the two.
 *
 * No expo-image dep: core RN `Image` keeps the bundle lean. Used by the menu
 * rows and (later) the detail screen, so the placeholder logic lives once.
 */
import React, { useState } from "react";
import { Image, View, type ImageStyle, type StyleProp } from "react-native";
import { useTheme } from "../theme/ThemeContext";

interface Props {
  uri?: string;
  style?: StyleProp<ImageStyle>;
}

export function ItemImage({ uri, style }: Props) {
  const theme = useTheme();
  const [errored, setErrored] = useState(false);

  if (!uri || errored) {
    return <View style={[style as any, { backgroundColor: theme.colors.surfaceSunken }]} />;
  }

  return (
    <Image
      source={{ uri }}
      onError={() => setErrored(true)}
      style={style}
      resizeMode="cover"
    />
  );
}
