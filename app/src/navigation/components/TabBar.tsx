import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePressMotion, useTween } from '@/motion';
import { haptics } from '@/services/haptics';
import { tint, usePalette } from '@/theme';
import { Feather, Icon } from '@/ui';

import { destinations, type Tab } from '../routes';

/**
 * Bottom tab bar for phones. Thumb-reach destinations with icon + label, a tonal pill on the current tab
 * in the tab's accent (a strong wash under ink on paper; a faint wash under the bright accent itself on midnight),
 * a selection haptic on change, and the home-indicator inset painted in the bar colour.
 * Tapping the current tab returns to its root, as native tab bars do.
 */
export function TabBar({
  active,
  open,
  disabled,
}: {
  active: Tab;
  open: (tab: Tab) => void;
  disabled: boolean;
}) {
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
    if (tab !== shown) haptics.selection();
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
      {destinations.map(([tab, label, accent]) => (
        <TabItem
          key={tab}
          tab={tab}
          label={label}
          color={t[accent]}
          current={shown === tab}
          disabled={disabled}
          onPress={() => select(tab)}
        />
      ))}
    </View>
  );
}

function TabItem({
  tab,
  label,
  color,
  current,
  disabled,
  onPress,
}: {
  tab: Tab;
  label: string;
  color: string;
  current: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const t = usePalette();
  const on = useTween(current ? 1 : 0, { duration: 180, mount: false });
  const { scale, ...events } = usePressMotion();
  // Paper: indigo ink on a strong wash. Midnight: the bright dark-palette accent on a faint wash of itself,
  // since a strong wash of gold or orange over midnight turns muddy.
  const selected = t.dark ? color : t.ink;
  return (
    <Pressable
      {...events}
      accessibilityRole="tab"
      accessibilityLabel={label}
      aria-selected={current}
      accessibilityState={{ selected: current, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={s.tab}
    >
      <Animated.View style={[s.icon, { transform: [{ scale }] }]}>
        <Animated.View
          aria-hidden
          style={[
            StyleSheet.absoluteFill,
            s.pill,
            {
              backgroundColor: tint(color, t.dark ? 0.22 : t.wash + 0.25),
              opacity: on,
              transform: [
                { scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) },
              ],
            },
          ]}
        />
        <Icon
          name={tab}
          size={22}
          color={current ? selected : t.muted}
          strokeWidth={current ? 2 : 1.75}
        />
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[
          s.label,
          { color: current ? selected : t.muted, fontWeight: current ? '700' : '500' },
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
  icon: { width: 56, height: 30, alignItems: 'center', justifyContent: 'center' },
  pill: { borderRadius: 15 },
  label: { fontSize: 11.5, lineHeight: 14, letterSpacing: 0.1 },
});
