import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePressMotion, useTween } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Feather, Icon } from '@/ui';

import { destinations, type Tab } from '../routes';

/**
 * Bottom tab bar for phones. Thumb-reach destinations with icon + label. The current tab sits in a solid
 * peacock-teal pill, its icon lit with a gold accent (the sun's disc, the diya's flame, the paste in the mortar)
 * and its label in teal. A selection haptic on change, and the home-indicator inset painted in the bar colour.
 * Tapping the current tab returns to its root, as native tab bars do.
 */
export function TabBar({ active, open }: { active: Tab; open: (tab: Tab) => void }) {
  const t = usePalette();
  const insets = useSafeAreaInsets();
  // Optimistic selection: the pill moves on the urgent render; `open` renders the screen as a transition.
  // It clears once `active` catches up.
  const [pending, setPending] = useState<Tab>();
  const [settled, setSettled] = useState(active);
  if (settled !== active) {
    setSettled(active);
    setPending(undefined);
  }
  const shown = pending ?? active;
  const select = (tab: Tab) => {
    setPending(tab);
    open(tab);
  };
  // Painted in the page's own paper with no top border; a soft feather fades the content into it.
  return (
    <View
      accessibilityRole="tablist"
      style={[
        s.bar,
        {
          backgroundColor: t.canvas,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <Feather id="tabbar-feather" color={t.canvas} toward="up" height={20} />
      {destinations.map(([tab, label]) => (
        <TabItem
          key={tab}
          tab={tab}
          label={label}
          current={shown === tab}
          onPress={() => select(tab)}
        />
      ))}
    </View>
  );
}

function TabItem({
  tab,
  label,
  current,
  onPress,
}: {
  tab: Tab;
  label: string;
  current: boolean;
  onPress: () => void;
}) {
  const t = usePalette();
  const [hovered, setHovered] = useState(false);
  const on = useTween(current ? 1 : 0, { duration: 200, mount: false });
  const { scale, ...events } = usePressMotion();
  return (
    <Pressable
      {...events}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      accessibilityRole="tab"
      accessibilityLabel={label}
      aria-selected={current}
      accessibilityState={{ selected: current }}
      onPress={onPress}
      style={s.tab}
    >
      <Animated.View
        style={[
          s.icon,
          { transform: [{ scale }] },
          hovered && !current && { backgroundColor: tint(t.accent, t.dark ? 0.14 : 0.08) },
        ]}
      >
        <Animated.View
          aria-hidden
          style={[
            StyleSheet.absoluteFill,
            s.pill,
            {
              backgroundColor: t.accent,
              opacity: on,
              transform: [
                { scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
              ],
            },
          ]}
        />
        {/* A view, so the icon stacks above the absolutely placed pill on the web. */}
        <View>
          <Icon
            name={tab}
            size={22}
            color={current ? t.onInk : t.muted}
            duo={current ? t.gold : undefined}
            strokeWidth={current ? 2 : 1.75}
          />
        </View>
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[
          s.label,
          { color: current ? t.accentText : t.muted, fontWeight: current ? '700' : '500' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', paddingTop: 6 },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 },
  icon: {
    width: 60,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { borderRadius: 16 },
  label: { fontSize: 11.5, lineHeight: 14, letterSpacing: 0.1 },
});
