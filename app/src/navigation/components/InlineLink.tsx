import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { usePressMotion, useTween } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Icon } from '@/ui';

import type { Tab } from '../routes';

// Desktop uses the same icons and tonal selection as the phone tabs. No hover rotation or competing solid pills.
export function InlineLink({
  tab,
  label,
  compact,
  current,
  onPress,
}: {
  tab: Tab;
  label: string;
  compact: boolean;
  current: boolean;
  onPress: () => void;
}) {
  const t = usePalette();
  const [hovered, setHovered] = useState(false);
  const fill = useTween(current ? 1 : 0, { duration: 220 });
  const wash = useTween(hovered && !current ? 1 : 0, { duration: 180 });
  const { scale, ...events } = usePressMotion();
  const ink = current ? t.accentText : hovered ? t.ink : t.muted;
  return (
    <Pressable
      {...events}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="link"
      accessibilityLabel={`${label} section`}
      accessibilityState={{ selected: current }}
      onPress={onPress}
      style={[s.link, compact && s.compact]}
    >
      <Animated.View
        aria-hidden
        style={[
          StyleSheet.absoluteFill,
          s.pill,
          { backgroundColor: tint(t.accent, t.dark ? 0.16 : 0.1), opacity: wash },
        ]}
      />
      <Animated.View
        aria-hidden
        style={[
          StyleSheet.absoluteFill,
          s.pill,
          {
            backgroundColor: tint(t.accent, t.dark ? 0.18 : 0.12),
            opacity: fill,
            transform: [
              { scale: fill.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
            ],
          },
        ]}
      />
      <Animated.View style={[s.body, { transform: [{ scale }] }]}>
        <Icon
          name={tab}
          size={22}
          color={ink}
          duo={current ? t.gold : undefined}
          strokeWidth={1.8}
        />
        <Text
          numberOfLines={1}
          style={[
            s.text,
            compact && s.compactText,
            { color: ink, fontWeight: current ? '700' : '600' },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  link: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { paddingHorizontal: 10 },
  pill: { borderRadius: 22 },
  body: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  text: { fontSize: 15, lineHeight: 20 },
  compactText: { fontSize: 14 },
});
