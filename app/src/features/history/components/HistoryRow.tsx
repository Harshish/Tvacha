import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Occurrence } from '@/domain/types';
import { statusTone } from '@/features/routines/statusTone';
import { tint, usePalette } from '@/theme';
import { Copy, Pill, shared, type PressState } from '@/ui';

// One recorded occurrence in the history list. `first` and `last` round the list's ends.
export function HistoryRow({
  item,
  first,
  last,
  onPress,
}: {
  item: Occurrence;
  first: boolean;
  last: boolean;
  onPress: () => void;
}) {
  const t = usePalette();
  const [tone, icon] = statusTone[item.status];
  const day = new Date(`${item.date}T00:00:00`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.status}`}
      accessibilityHint={`${item.date} at ${item.time}`}
      onPress={onPress}
      style={({ pressed, hovered }: PressState) => [
        shared.listRow,
        { backgroundColor: pressed || hovered ? tint(t.sky, 0.1) : t.surface },
        first && s.first,
        last && s.last,
        (first || last) && { boxShadow: t.shadow },
      ]}
    >
      <View aria-hidden style={[s.date, { backgroundColor: tint(t.sand, t.wash + 0.1) }]}>
        <Text style={[s.dateNum, { color: t.ink }]}>{day.getDate()}</Text>
        <Text style={[s.dateMonth, { color: t.ink }]}>
          {day.toLocaleString(undefined, { month: 'short' })}
        </Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[shared.rowTitle, { color: t.ink }]}>{item.name}</Text>
        <Copy small muted>
          {item.date} · {item.time}
        </Copy>
      </View>
      <Pill tone={tone} icon={icon} label={item.status} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  first: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  last: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  date: { width: 44, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dateNum: { fontSize: 17, lineHeight: 20, fontWeight: '700' },
  dateMonth: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
});
