/**
 * Reveal — the one orchestrated motion.
 *
 * impeccable.md principle 4: one well-timed reveal beats scattered
 * micro-interactions. Every surface entry fades in and rises 16px with an
 * ease-out, staggered by index so a list reads as a gentle wave top-to-bottom,
 * not a wall popping in at once. That's the only motion system in the app —
 * everything else is still.
 *
 * Uses core `Animated` (not reanimated) so it works without a babel plugin and
 * runs on the native driver. Each instance self-triggers on mount; `index` sets
 * its place in the stagger. A revealed child stays put on re-render (no replay).
 */
import React, { useEffect, useRef } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";

interface RevealProps {
  index?: number;
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function Reveal({ index = 0, delay = 80, duration = 420, style, children }: RevealProps) {
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      delay: index * delay,
      duration,
      useNativeDriver: true,
    }).start();
  }, [v, index, delay, duration]);

  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
