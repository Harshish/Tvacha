import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { usePressMotion } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Icon, shared, type PressState } from '@/ui';

import { nodeStyles, ordinal } from './styles';

// Placeholder for the next node in the chain. Tapping it appends a step; pulling the node above does the same.
export function AddNode({
  position,
  disabled,
  onPress,
}: {
  position: number;
  disabled: boolean;
  onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion();
  return (
    <Animated.View style={{ width: '100%', transform: [{ scale }] }}>
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel="Add step"
        accessibilityHint={`Adds step ${position} at the end`}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed, hovered }: PressState) => [
          nodeStyles.node,
          s.add,
          pressed || hovered
            ? { borderColor: t.ink, backgroundColor: tint(t.sky, t.dark ? 0.2 : 0.16) }
            : { borderColor: t.border, backgroundColor: 'transparent' },
          disabled && shared.disabled,
        ]}
      >
        <View style={[nodeStyles.number, { backgroundColor: t.ink }]}>
          <Icon name="plus" size={18} color={t.onInk} strokeWidth={2.2} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[nodeStyles.title, { color: t.ink }]}>Add step</Text>
          <Text style={[s.hint, { color: t.muted }]}>
            {position === 1 ? 'Or pull down on Start' : 'Or pull down on the step above'}
          </Text>
        </View>
        <Text aria-hidden style={[nodeStyles.numberText, { color: t.muted }]}>
          {ordinal(position)}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  add: { borderWidth: 1.5, borderStyle: 'dashed' },
  hint: { fontSize: 13, lineHeight: 18 },
});
