import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { goals, type SkinGoal } from '@/domain/library';
import { usePressMotion } from '@/motion';
import { radius, tint, usePalette } from '@/theme';
import { Blob, IconBadge } from '@/ui';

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
            backgroundColor: selected ? tint(color, t.dark ? 0.3 : 0.42) : t.surface,
            borderColor: selected ? t.ink : 'transparent',
            boxShadow: selected ? undefined : t.shadow,
          },
        ]}
      >
        <Blob
          color={color}
          size={96}
          variant={goal === 'dry-feel' ? 2 : 0}
          opacity={selected ? 0.55 : t.dark ? 0.2 : 0.35}
          style={{ right: -28, top: -30 }}
        />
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
