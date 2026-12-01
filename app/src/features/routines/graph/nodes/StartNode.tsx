import { Animated, StyleSheet, Text, View } from 'react-native';

import { scheduleLabel } from '@/domain/routines';
import type { Routine } from '@/domain/types';
import { usePressMotion } from '@/motion';
import { radius, tint, usePalette } from '@/theme';
import { Icon } from '@/ui';

import { PullNode } from './PullNode';

// The graph's first node: the routine's schedule. Tapping opens its settings; pulling adds the first step.
export function StartNode({
  routine,
  disabled,
  onPress,
  add,
}: {
  routine: Routine;
  disabled: boolean;
  onPress: () => void;
  add: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.96);
  return (
    <Animated.View style={{ transform: [{ scale }], alignSelf: 'center' }}>
      <PullNode
        {...events}
        add={add}
        accessibilityRole="button"
        accessibilityLabel={`Start: ${routine.name}`}
        accessibilityHint="Opens routine settings"
        disabled={disabled}
        onPress={onPress}
        style={[s.start, { backgroundColor: t.ink, boxShadow: t.shadow }]}
      >
        <View style={[s.dot, { backgroundColor: t.gold }]}>
          <Icon name="routines" size={18} color={t.deep} strokeWidth={1.8} />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text style={[s.label, { color: tint(t.onInk, 0.75) }]}>START</Text>
          <Text style={[s.title, { color: t.onInk }]}>{scheduleLabel(routine)}</Text>
        </View>
        <Icon name="edit" size={16} color={t.onInk} />
      </PullNode>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 18,
    borderRadius: radius.pill,
    maxWidth: 340,
  },
  dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, letterSpacing: 1.6, fontWeight: '700' },
  title: { fontSize: 15, fontWeight: '600' },
});
