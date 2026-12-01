import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { usePop, usePressMotion } from '@/motion';
import { tint, usePalette } from '@/theme';
import { GlyphBadge, hidden, Icon, shared, type PressState } from '@/ui';

import { plural, totalMinutes } from '../chain';
import { routineGlyph } from '../glyphs';
import { dayNames, formatTime, reminds, scheduleLabel, week } from '../schedule';
import type { Routine, Weekday } from '../store';

// Ticking off a routine on Today: whether it is done, the energy it earns, and the toggle.
export type RoutineCheck = { done: boolean; energy: number; onToggle: () => void };

// A routine in a list: a picture of when it happens, its name, length and days. With `check`, a tick button earns
// its energy; with `onStart`, a play button runs it.
export function RoutineRow({
  routine,
  onPress,
  onStart,
  check,
}: {
  routine: Routine;
  onPress: () => void;
  onStart?: () => void;
  check?: RoutineCheck;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.985);
  const minutes = totalMinutes(routine.steps);
  const length = `${plural(routine.steps.length, 'step')}${minutes ? ` · ${minutes} min` : ''}`;
  const when = scheduleLabel(routine.schedule);
  const glyph = routineGlyph(routine);
  return (
    <Animated.View style={[s.row, { transform: [{ scale }] }]}>
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel={routine.name}
        accessibilityHint={when ? `${length} · ${when}` : length}
        onPress={onPress}
        style={({ pressed, hovered }: PressState) => [
          shared.listRow,
          s.main,
          (pressed || hovered) && { backgroundColor: t.fill },
        ]}
      >
        <GlyphBadge name={glyph} size={56} glyph={36} radius={20} />
        <View style={s.text}>
          <Text
            numberOfLines={1}
            style={[
              s.title,
              { color: t.ink },
              check?.done && { textDecorationLine: 'line-through', color: t.muted },
            ]}
          >
            {routine.name}
          </Text>
          {check ? (
            // On Today the day is known: just when, and how long.
            <View style={s.meta}>
              <Icon name="clock" size={13} color={t.muted} />
              <Text style={[s.metaText, { color: t.muted }]} numberOfLines={1}>
                {reminds(routine.schedule) && (
                  <Text style={{ color: t.accentText }}>
                    {formatTime(routine.schedule.hour, routine.schedule.minute)} ·{' '}
                  </Text>
                )}
                {minutes ? `${minutes} min` : length}
              </Text>
            </View>
          ) : (
            <View style={s.meta}>
              <Icon name="clock" size={13} color={t.muted} />
              <Text style={[s.metaText, { color: t.muted }]}>{length}</Text>
            </View>
          )}
          {check ? null : reminds(routine.schedule) ? (
            <View style={s.meta}>
              <WeekStrip days={routine.schedule.days} />
              <Text style={[s.metaText, { color: t.accentText }]}>
                {formatTime(routine.schedule.hour, routine.schedule.minute)}
              </Text>
            </View>
          ) : (
            <Text style={[s.metaText, { color: t.muted }]}>Any day</Text>
          )}
        </View>
        {check ? (
          <View style={[s.energyPill, { backgroundColor: t.dark ? t.gold : tint(t.gold, 0.4) }]}>
            <Text style={[s.energy, { color: t.dark ? t.onInk : t.ink }]}>+{check.energy}</Text>
          </View>
        ) : (
          !onStart && <Icon name="arrow" size={18} color={t.muted} />
        )}
      </Pressable>
      {check && <TickButton name={routine.name} {...check} />}
      {!check && onStart && <PlayButton name={routine.name} onPress={onStart} />}
    </Animated.View>
  );
}

// Mon to Sun as small letters, the chosen days filled in.
function WeekStrip({ days }: { days: Weekday[] }) {
  const t = usePalette();
  return (
    <View {...hidden} style={s.week}>
      {week.map(day => {
        const on = days.includes(day);
        return (
          <View
            key={day}
            style={[s.weekDay, on && { backgroundColor: t.dark ? t.gold : tint(t.gold, 0.5) }]}
          >
            <Text
              style={[s.weekText, { color: on ? (t.dark ? t.onInk : t.ink) : tint(t.ink, 0.35) }]}
            >
              {dayNames[day].slice(0, 1)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function PlayButton({ name, onPress }: { name: string; onPress: () => void }) {
  const t = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Start ${name}`}
      onPress={onPress}
      hitSlop={6}
      style={s.tickArea}
    >
      {({ pressed, hovered }: PressState) => (
        <View style={[s.play, { backgroundColor: pressed || hovered ? t.ink : tint(t.ink, 0.08) }]}>
          <Icon name="play" size={18} color={pressed || hovered ? t.onInk : t.ink} />
        </View>
      )}
    </Pressable>
  );
}

function TickButton({ name, done, onToggle }: { name: string } & RoutineCheck) {
  const t = usePalette();
  const pop = usePop(done);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`Done: ${name}`}
      accessibilityState={{ checked: done }}
      onPress={onToggle}
      hitSlop={6}
      style={s.tickArea}
    >
      <Animated.View
        style={[
          s.tick,
          { transform: [{ scale: pop }] },
          done
            ? { backgroundColor: t.sage, borderColor: t.sage }
            : { backgroundColor: t.surface, borderColor: tint(t.ink, 0.18) },
        ]}
      >
        <Icon
          name="check"
          size={22}
          color={done ? '#1d3b24' : tint(t.ink, 0.3)}
          strokeWidth={2.6}
        />
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, alignItems: 'center' },
  text: { flex: 1, minWidth: 0, gap: 4 },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '700', letterSpacing: -0.2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontSize: 13, lineHeight: 18, fontWeight: '600', fontVariant: ['tabular-nums'] },
  week: { flexDirection: 'row', gap: 2 },
  weekDay: {
    width: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekText: { fontSize: 10, fontWeight: '800' },
  play: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  energy: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  energyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    height: 24,
    borderRadius: 12,
  },
  tickArea: { paddingRight: 16 },
  tick: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
