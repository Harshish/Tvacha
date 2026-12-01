import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import type { OccurrenceStatus, Routine } from '@/domain/types';
import { usePressMotion } from '@/motion';
import { usePalette } from '@/theme';
import { Copy, IconBadge, Pill, shared, type PressState } from '@/ui';

import { statusTone } from '../statusTone';

// A routine in a list: name, schedule, today's status when given, and its time.
export function RoutineRow({
  routine,
  schedule,
  status,
  onPress,
}: {
  routine: Routine;
  schedule: string;
  status?: OccurrenceStatus | 'Planned';
  onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.985);
  const [tone, icon] =
    status && status !== 'Planned' ? statusTone[status] : (['planned', 'clock'] as const);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel={routine.name}
        accessibilityHint={[schedule, status].filter(Boolean).join('. ')}
        onPress={onPress}
        style={({ pressed, hovered }: PressState) => [
          shared.listRow,
          (pressed || hovered) && { backgroundColor: t.fill },
        ]}
      >
        <IconBadge icon="routines" color={t.gold} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[shared.rowTitle, { color: t.ink }]}>{routine.name}</Text>
          <Copy small muted>
            {schedule}
          </Copy>
          {status && <Pill tone={tone} icon={icon} label={status} />}
        </View>
        <Text style={[s.time, { color: t.ink }]}>{routine.time}</Text>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  time: { fontSize: 16, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
