import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { Companion, type Mood } from '@/brand/Companion';
import { usePressMotion } from '@/motion';
import { reminderTime } from '@/play/stats';
import { plural, totalMinutes } from '@/routines/chain';
import { routineGlyph, stepGlyph } from '@/routines/glyphs';
import type { Routine } from '@/routines/store';
import { tint, useHandwriting, usePalette, type Theme } from '@/theme';
import { Card, Glyph, GlyphBadge, Icon, type PressState } from '@/ui';

// What to do now: the next routine with a big Start, or a calm note when the day is done or empty.
export function UpNextCard({
  routine,
  state,
  onStart,
  onCreate,
}: {
  routine?: Routine;
  state: 'next' | 'done' | 'free' | 'empty';
  onStart: (routine: Routine) => void;
  onCreate: () => void;
}) {
  const t = usePalette();
  const handwriting = useHandwriting();
  if (state === 'next' && routine) {
    const time = reminderTime(routine);
    const minutes = totalMinutes(routine.steps);
    const glyphs = [...new Set(routine.steps.map(step => stepGlyph(step.name)))].slice(0, 5);
    return (
      <Card style={s.card}>
        <View style={s.head}>
          <View style={[s.dot, { backgroundColor: t.accent }]} />
          <Text style={[s.eyebrow, { color: t.accentText }]}>
            Up next{time ? ` · ${time}` : ''}
          </Text>
        </View>
        <View style={s.row}>
          <GlyphBadge name={routineGlyph(routine)} size={68} glyph={46} radius={24} />
          <View style={s.text}>
            <Text style={[s.name, handwriting, { color: t.ink }]} numberOfLines={1}>
              {routine.name}
            </Text>
            <Text style={[s.meta, { color: t.muted }]}>
              {plural(routine.steps.length, 'step')}
              {minutes ? ` · ${minutes} min` : ''}
            </Text>
          </View>
        </View>
        {glyphs.length > 0 && (
          <View style={s.steps}>
            {glyphs.map((glyph, i) => (
              <View
                key={glyph}
                style={[
                  s.stepChip,
                  { backgroundColor: t.surface, borderColor: t.line, marginLeft: i ? -8 : 0 },
                ]}
              >
                <Glyph name={glyph} size={22} />
              </View>
            ))}
            <Text style={[s.stepsText, { color: t.muted }]} numberOfLines={1}>
              {routine.steps
                .slice(0, 3)
                .map(step => step.name)
                .join(', ')}
              {routine.steps.length > 3 ? '…' : ''}
            </Text>
          </View>
        )}
        <StartButton
          label="Start"
          accessibilityLabel={`Start ${routine.name}`}
          icon="play"
          onPress={() => onStart(routine)}
        />
      </Card>
    );
  }
  // Quiet states bring Mor out: content when the day is done, resting on a free day, calm before the first routine.
  const quiet: Record<'done' | 'free' | 'empty', [Mood, string, string]> = {
    done: ['happy', 'Ritual complete', 'Everything for today is done. Rest easy.'],
    free: ['rest', 'A free day', 'No routines are set for today.'],
    empty: ['calm', 'Begin your ritual', 'Make a routine with its days, steps and timers.'],
  };
  const [mood, title, body] = quiet[state === 'next' ? 'empty' : state];
  return (
    <Card style={[s.card, s.quiet, { backgroundColor: quietWash(t, mood) }]}>
      <View style={s.row}>
        <View style={[s.perch, { backgroundColor: tint(t.surface, t.dark ? 0.08 : 0.7) }]}>
          <Companion size={92} mood={mood} unfurl={mood === 'happy'} />
        </View>
        <View style={s.text}>
          <Text style={[s.name, handwriting, { color: t.ink }]}>{title}</Text>
          <Text style={[s.meta, { color: t.muted }]}>{body}</Text>
        </View>
      </View>
      {state === 'empty' && (
        <StartButton
          label="Create a routine"
          accessibilityLabel="Create my routine"
          icon="plus"
          onPress={onCreate}
        />
      )}
    </Card>
  );
}

// Soft pastel card behind Mor, like a corner of the garden: jade when done, sky at rest, gold to begin.
const quietWash = (t: Theme, mood: Mood) =>
  tint({ happy: t.sage, rest: t.sky, calm: t.gold }[mood], t.dark ? 0.12 : 0.22);

function StartButton({
  label,
  accessibilityLabel,
  icon,
  onPress,
}: {
  label: string;
  accessibilityLabel: string;
  icon: 'play' | 'plus';
  onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion();
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }: PressState) => [
          s.start,
          { backgroundColor: t.ink, opacity: pressed ? 0.9 : 1 },
        ]}
      >
        <View style={[s.startIcon, { backgroundColor: tint(t.onInk, 0.18) }]}>
          <Icon name={icon} size={16} color={t.onInk} strokeWidth={2.4} />
        </View>
        <Text style={[s.startText, { color: t.onInk }]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: { gap: 16 },
  quiet: { borderWidth: 0 },
  perch: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  text: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  meta: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  steps: { flexDirection: 'row', alignItems: 'center' },
  stepChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepsText: { flex: 1, marginLeft: 10, fontSize: 13, fontWeight: '600' },
  start: {
    height: 54,
    borderRadius: 27,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  startIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: { fontSize: 17, fontWeight: '700' },
});
