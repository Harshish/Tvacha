import { StyleSheet, Text, View } from 'react-native';

import { dateKey, days } from '@/domain/calendar';
import { weekSummary, type DayState, type DaySummary } from '@/domain/history';
import type { Occurrence, Routine } from '@/domain/types';
import { tint, usePalette } from '@/theme';
import { Icon } from '@/ui';

const longDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});
const doneInk = '#1d3b24';

const spoken = ({ state, done, scheduled }: DaySummary) =>
  ({
    done: 'all done',
    partial: `${done} of ${scheduled} done`,
    skipped: 'skipped',
    planned: `${scheduled} planned`,
    missed: 'not recorded',
    free: 'nothing scheduled',
  })[state];

// This week, Monday first, with a mark per day for what was done.
export function WeekStrip({
  routines,
  history,
  now,
}: {
  routines: Routine[];
  history: Occurrence[];
  now: Date;
}) {
  const t = usePalette();
  const todayKey = dateKey(now);
  return (
    <View style={s.week}>
      {weekSummary(routines, history, now).map(day => {
        const today = day.key === todayKey;
        const label = `${longDate.format(day.date)}${today ? ', today' : ''}: ${spoken(day)}`;
        return (
          <View
            key={day.key}
            accessible
            accessibilityLabel={label}
            style={[s.day, today && { backgroundColor: t.ink }]}
          >
            <Text style={[s.name, { color: today ? t.onInk : t.muted }]}>
              {days[day.date.getDay()].slice(0, 1)}
            </Text>
            <Text style={[s.number, { color: today ? t.onInk : t.ink }]}>{day.date.getDate()}</Text>
            <DayMark state={day.state} onInk={today} />
          </View>
        );
      })}
    </View>
  );
}

function DayMark({ state, onInk }: { state: DayState; onInk: boolean }) {
  const t = usePalette();
  switch (state) {
    case 'done':
      return (
        <View style={[s.mark, { backgroundColor: t.sage }]}>
          <Icon name="check" size={10} color={doneInk} strokeWidth={3} />
        </View>
      );
    case 'partial':
      return <View style={[s.mark, { borderColor: t.sage, borderWidth: 2 }]} />;
    case 'skipped':
      return (
        <View style={[s.mark, { backgroundColor: tint(t.sand, 0.7) }]}>
          <View style={[s.dash, { backgroundColor: t.ink }]} />
        </View>
      );
    case 'planned':
      return (
        <View
          style={[
            s.mark,
            { borderColor: onInk ? t.gold : t.border, borderStyle: 'dashed', borderWidth: 1.5 },
          ]}
        />
      );
    case 'missed':
      return <View style={[s.mark, { borderColor: t.line, borderWidth: 1.5 }]} />;
    default:
      return (
        <View style={s.mark}>
          <View style={[s.dot, { backgroundColor: onInk ? t.onInk : t.line }]} />
        </View>
      );
  }
}

const s = StyleSheet.create({
  week: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 18,
    maxWidth: 52,
  },
  name: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  number: { fontSize: 16, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  mark: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 4, height: 4, borderRadius: 2 },
  dash: { width: 7, height: 1.6, borderRadius: 1 },
});
