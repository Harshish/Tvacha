import { StyleSheet, Text, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { dayNames } from '@/routines/schedule';
import { colors, tint, useHandwriting, usePalette } from '@/theme';
import { Card, Glyph, ProgressRing, type GlyphName } from '@/ui';

import type { WeekDay } from './stats';

// The week at a glance: today's energy as a ring, each day of the week as a small ring of routines done,
// and three running totals underneath.
export function RitualStats({
  earned,
  goal,
  complete,
  routineCount,
  week,
  streak,
  minutes,
  done,
}: {
  earned: number;
  goal: number;
  complete: boolean;
  routineCount?: number;
  week: WeekDay[];
  streak: number;
  minutes: number;
  done: number;
}) {
  const t = usePalette();
  const handwriting = useHandwriting();
  const share = goal ? earned / goal : 0;
  const caption =
    routineCount === 0
      ? 'Add a routine, then finish it here to earn energy.'
      : goal === 0
        ? 'Nothing is set for today. A day to rest.'
        : complete
          ? 'Every routine is done today. Lovely.'
          : earned
            ? 'Keep going. Each routine fills the ring a little more.'
            : 'Finish a routine to start filling the ring.';
  return (
    <Card style={s.card}>
      <View style={s.today}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Today's energy"
          accessibilityValue={{ min: 0, max: Math.max(goal, 1), now: earned }}
        >
          <ProgressRing
            size={108}
            stroke={11}
            fraction={share}
            color={complete ? t.accent : t.gold}
            track={tint(t.ink, t.dark ? 0.14 : 0.07)}
          >
            <Text style={[s.percent, { color: t.ink }]}>{Math.round(share * 100)}%</Text>
            <Text style={[s.ringLabel, { color: t.muted }]}>today</Text>
          </ProgressRing>
        </View>
        <View style={s.todayText}>
          <Text style={[s.eyebrow, { color: t.accentText }]}>{"Today's energy"}</Text>
          <Text style={[s.energy, handwriting, { color: t.ink }]}>
            {earned}
            <Text style={[s.energyGoal, { color: t.muted }]}> / {goal}</Text>
          </Text>
          <Text style={[s.caption, { color: t.muted }]}>{caption}</Text>
        </View>
      </View>

      <View style={[s.rule, { backgroundColor: t.line }]} />

      <View style={s.week}>
        {week.map((day, i) => (
          <DayRing key={day.day} day={day} delay={120 + i * 50} />
        ))}
      </View>

      <View style={[s.tiles, { backgroundColor: t.fill }]}>
        <Tile glyph="diya" value={streak} label="day streak" />
        <View style={[s.tileRule, { backgroundColor: tint(t.ink, 0.1) }]} />
        <Tile glyph="stopwatch" value={minutes} label="min this week" />
        <View style={[s.tileRule, { backgroundColor: tint(t.ink, 0.1) }]} />
        <Tile glyph="lotus" value={done} label={done === 1 ? 'routine done' : 'routines done'} />
      </View>
    </Card>
  );
}

// One day of the week: its letter, and its date in a ring that fills as its routines are done.
function DayRing({ day, delay }: { day: WeekDay; delay: number }) {
  const t = usePalette();
  const name = dayNames[day.day];
  const all = day.due > 0 && day.done === day.due;
  const label = day.future
    ? `${name} ${day.date.getDate()}: still to come`
    : day.due === 0
      ? `${name} ${day.date.getDate()}: nothing set`
      : `${name} ${day.date.getDate()}: ${day.done} of ${day.due} done`;
  return (
    <View accessible accessibilityLabel={day.today ? `Today, ${label}` : label} style={s.day}>
      <Text
        style={[
          s.dayLetter,
          { color: day.today ? t.accentText : t.muted },
          day.today && { fontWeight: '800' },
        ]}
      >
        {name.slice(0, 1)}
      </Text>
      <View
        style={[
          s.dayRing,
          day.today && {
            borderColor: tint(t.accent, 0.5),
            backgroundColor: t.dark ? tint(t.accent, 0.1) : tint(t.gold, 0.12),
          },
        ]}
      >
        <ProgressRing
          size={36}
          stroke={4}
          fraction={day.due ? day.done / day.due : 0}
          color={all ? t.accent : t.gold}
          track={tint(t.ink, day.future ? 0.2 : t.dark ? 0.14 : 0.08)}
          dashed={day.future}
          delay={delay}
        >
          {all ? (
            <DayFeather />
          ) : (
            <Text
              style={[s.dayDate, { color: day.future || day.due === 0 ? tint(t.ink, 0.4) : t.ink }]}
            >
              {day.date.getDate()}
            </Text>
          )}
        </ProgressRing>
      </View>
    </View>
  );
}

// A finished day earns a peacock feather: teal vane, gold rim, an indigo eye.
function DayFeather() {
  return (
    <Svg width={18} height={22} viewBox="-14 -40 28 42">
      <Path
        d="M0 0 C-11 -12 -13 -28 0 -38 C13 -28 11 -12 0 0 Z"
        fill={colors['peacock-teal']}
        stroke={colors['honey-gold']}
        strokeWidth={2.2}
      />
      <Ellipse cx={0} cy={-25} rx={5.6} ry={7.4} fill={colors['honey-gold']} />
      <Ellipse cx={0} cy={-24} rx={3.2} ry={4.4} fill="#24489a" />
    </Svg>
  );
}

function Tile({ glyph, value, label }: { glyph: GlyphName; value: number; label: string }) {
  const t = usePalette();
  return (
    <View accessible accessibilityLabel={`${value} ${label}`} style={s.tile}>
      <Glyph name={glyph} size={30} />
      <Text style={[s.tileValue, { color: t.ink }]}>{value}</Text>
      <Text style={[s.tileLabel, { color: t.muted }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { gap: 18 },
  today: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  percent: { fontSize: 24, lineHeight: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  ringLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  todayText: { flex: 1, minWidth: 0, gap: 2 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  energy: { fontSize: 34, lineHeight: 42, fontVariant: ['tabular-nums'] },
  energyGoal: { fontSize: 20 },
  caption: { fontSize: 14, lineHeight: 20 },
  rule: { height: StyleSheet.hairlineWidth },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 6 },
  dayLetter: { fontSize: 12, fontWeight: '700' },
  dayRing: { padding: 3, borderRadius: 24, borderWidth: 1.5, borderColor: 'transparent' },
  dayDate: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  tiles: { flexDirection: 'row', alignItems: 'stretch', borderRadius: 18, paddingVertical: 14 },
  tile: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 4 },
  tileRule: { width: StyleSheet.hairlineWidth },
  tileValue: { fontSize: 22, lineHeight: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 12, fontWeight: '600' },
});
