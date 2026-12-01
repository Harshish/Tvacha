import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { usePressMotion, useTween } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Icon } from '@/ui';

import type { Tab } from '../routes';

// Top link for wide windows: the section's icon and label. Hover washes in peacock teal and lifts and tips the icon;
// the current section sits in a solid teal pill with a bold label and the icon's gold accent lit, as in the tab bar.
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
  const tip = useTween(hovered && !current ? 1 : 0, { duration: 180 });
  const { scale, ...events } = usePressMotion(0.94);
  const ink = current ? t.onInk : hovered ? t.ink : t.muted;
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
            backgroundColor: t.accent,
            opacity: fill,
            transform: [
              { scale: fill.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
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
            color={ink}
            duo={current ? t.gold : undefined}
            strokeWidth={current ? 2 : 1.7}
          />
        </Animated.View>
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
});
