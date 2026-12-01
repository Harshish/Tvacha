import { useState } from 'react';
import { Animated, Text, View } from 'react-native';

import type { AnyRecipe, Step } from '@/domain/types';
import { useGrow, usePressMotion } from '@/motion';
import { haptics } from '@/services/haptics';
import { tint, usePalette } from '@/theme';
import { Copy } from '@/ui';

import { StepSummary } from '../StepSummary';
import { PullNode } from './PullNode';
import { nodeStyles, ordinal } from './styles';

const longPressMs = 350;

// One step in the graph. Tap shows its note; hold opens its menu; pull down adds a step below.
// `grow` springs it in when it was just added.
export function StepNode({
  position,
  step,
  recipe,
  grow,
  disabled,
  hold,
  add,
}: {
  position: number;
  step?: Step;
  recipe?: AnyRecipe;
  grow?: number;
  disabled: boolean;
  hold: () => void;
  add: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.96);
  const pop = useGrow(grow);
  const [hint, setHint] = useState(false);
  const name = step?.name ?? 'Missing step';
  return (
    <Animated.View
      style={{
        width: '100%',
        transform: [
          {
            scale: Animated.multiply(
              scale,
              pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
            ),
          },
        ],
        opacity: pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1] }),
      }}
    >
      <PullNode
        {...events}
        add={add}
        accessibilityRole="button"
        accessibilityLabel={`Step ${position}: ${name}`}
        accessibilityHint="Hold to edit, move or remove"
        accessibilityActions={[{ name: 'longpress', label: 'Edit, move or remove' }]}
        onAccessibilityAction={() => hold()}
        disabled={disabled}
        delayLongPress={longPressMs}
        onLongPress={() => {
          haptics.selection();
          hold();
        }}
        onPress={() => setHint(!hint)}
        style={({ pressed }) => [
          nodeStyles.node,
          {
            backgroundColor: pressed ? tint(t.sky, 0.14) : t.surface,
            boxShadow: t.shadow,
            borderColor: t.dark ? t.line : 'transparent',
          },
        ]}
      >
        <View style={[nodeStyles.number, { backgroundColor: tint(t.accent, t.wash) }]}>
          <Text style={[nodeStyles.numberText, { color: t.ink }]}>{ordinal(position)}</Text>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[nodeStyles.title, { color: t.ink }]}>{name}</Text>
          {step && <StepSummary step={step} recipe={recipe} />}
          {hint && (
            <Copy small muted>
              {step?.note || 'Hold to edit, move or remove.'}
            </Copy>
          )}
        </View>
      </PullNode>
    </Animated.View>
  );
}
