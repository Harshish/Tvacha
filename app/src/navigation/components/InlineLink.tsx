import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { usePressMotion, useTween } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Icon } from '@/ui';

import type { Tab } from '../routes';

// Top link for wide windows: the section's icon and label. Hover washes in the section's colour and lifts and tips
// the icon; the current section keeps the wash, a bold label and an accent rule beneath.
export function InlineLink({
  tab,
  label,
  color,
  compact,
  current,
  disabled,
  onPress,
}: {
  tab: Tab;
  label: string;
  color: string;
  compact: boolean;
  current: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const t = usePalette();
  const [hovered, setHovered] = useState(false);
  const wash = useTween(current ? 1 : hovered ? 0.6 : 0, { duration: 220 });
  const tip = useTween(hovered && !current ? 1 : 0, { duration: 180 });
  const rule = useTween(current ? 1 : 0, { duration: 320 });
  const { scale, ...events } = usePressMotion(0.94);
  const on = current || hovered;
  return (
    <Pressable
      {...events}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="link"
      accessibilityLabel={`${label} section`}
      accessibilityState={{ selected: current, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[s.link, compact && s.compact]}
    >
      <Animated.View
        aria-hidden
        style={[
          StyleSheet.absoluteFill,
          s.pill,
          {
            backgroundColor: tint(color, t.dark ? 0.2 : t.wash + 0.12),
            opacity: wash,
            transform: [
              { scale: wash.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
            ],
          },
        ]}
      />
      <Animated.View style={[s.body, { transform: [{ scale }] }]}>
        <Animated.View
          style={{
            transform: [
              { translateY: tip.interpolate({ inputRange: [0, 1], outputRange: [0, -1] }) },
              { rotate: tip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-3deg'] }) },
            ],
          }}
        >
          <Icon
            name={tab}
            size={18}
            color={on ? (t.dark ? color : t.ink) : t.muted}
            strokeWidth={current ? 2 : 1.7}
          />
        </Animated.View>
        <Text
          numberOfLines={1}
          style={[
            s.text,
            compact && s.compactText,
            { color: on ? t.ink : t.muted, fontWeight: current ? '700' : '600' },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
      <Animated.View
        aria-hidden
        style={[
          s.rule,
          { backgroundColor: t.dark ? color : t.accent, transform: [{ scaleX: rule }] },
        ]}
      />
    </Pressable>
  );
}

const s = StyleSheet.create({
  link: {
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 9,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { paddingHorizontal: 10 },
  pill: { borderRadius: 20 },
  body: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  text: { fontSize: 15, lineHeight: 20 },
  compactText: { fontSize: 14 },
  rule: { position: 'absolute', bottom: 2, height: 2, width: 16, borderRadius: 1 },
});
