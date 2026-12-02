import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { usePressMotion } from '@/motion';
import { radius, usePalette } from '@/theme';
import { IconBadge } from '@/ui';

import { goals, type SkinGoal } from '../library';
import { goalColor, goalIcon } from './goalStyle';

// A skin goal to filter the library by. Pressing the selected goal clears the filter.
export function GoalTile({
  goal,
  count,
  selected,
  onPress,
}: {
  goal: SkinGoal;
  count: number;
  selected: boolean;
  onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.975);
  const color = goalColor(t, goal);
  return (
    <Animated.View style={{ flex: 1, minWidth: 150, alignSelf: 'stretch', transform: [{ scale }] }}>
      <Pressable
        {...events}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={goals[goal].label}
        accessibilityHint={`${count} recipes`}
        style={[
          s.goal,
          {
            backgroundColor: selected ? t.fill : t.surface,
            borderColor: selected ? t.accentText : t.dark ? t.line : 'transparent',
            boxShadow: selected ? undefined : t.shadow,
          },
        ]}
      >
        <View style={{ marginBottom: 6 }}>
          <IconBadge icon={goalIcon(goal)} color={color} size={38} solid={selected} />
        </View>
        <Text style={[s.title, { color: t.ink }]}>{goals[goal].label}</Text>
        <Text style={[s.hint, { color: t.muted }]}>{goals[goal].hint}</Text>
        <Text style={[s.count, { color: t.ink }]}>
          {count} {count === 1 ? 'recipe' : 'recipes'}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  goal: {
    flex: 1,
    minHeight: 132,
    padding: 16,
    gap: 4,
    borderRadius: radius.card,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  hint: { fontSize: 13, lineHeight: 18 },
  count: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: 6,
  },
});
