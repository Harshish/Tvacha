import type { ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { usePop, usePressMotion } from '@/motion';
import { colors, radius, tint, usePalette } from '@/theme';

import { Icon } from './Icon';

// Selectable chip. `round` is a day toggle. Selection always shows a tick. `lead` goes before the label;
// `checkbox` suits chips that toggle independently of each other.
export function Chip({
  label,
  accessibilityLabel = label,
  selected,
  onPress,
  round,
  lead,
  role = 'button',
}: {
  label: string;
  accessibilityLabel?: string;
  selected: boolean;
  onPress: () => void;
  round?: boolean;
  lead?: ReactNode;
  role?: 'button' | 'checkbox';
}) {
  const { scale, ...events } = usePressMotion();
  const pop = usePop(selected);
  const t = usePalette();
  return (
    <Animated.View
      style={[
        round && { flex: 1, maxWidth: 56 },
        { transform: [{ scale: Animated.multiply(scale, pop) }] },
      ]}
    >
      <Pressable
        {...events}
        accessibilityRole={role}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={role === 'checkbox' ? { checked: selected } : { selected }}
        onPress={onPress}
        style={({ pressed }) => [
          s.chip,
          round && s.round,
          { backgroundColor: selected ? t.ink : pressed ? tint(t.sky, 0.2) : t.fill },
        ]}
      >
        {lead}
        {selected && !round && <Icon name="check" size={15} color={t.onInk} strokeWidth={2.2} />}
        <Text style={[s.text, round && s.roundText, { color: selected ? t.onInk : t.ink }]}>
          {label}
        </Text>
        {selected && round && (
          <View
            aria-hidden
            style={[s.roundTick, { backgroundColor: t.accent, borderColor: t.surface }]}
          >
            <Icon name="check" size={10} color={colors['pure-white']} strokeWidth={3} />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
  },
  text: { fontSize: 14, fontWeight: '600' },
  round: { height: 46, paddingHorizontal: 0, justifyContent: 'center' },
  roundText: { fontSize: 12 },
  roundTick: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
