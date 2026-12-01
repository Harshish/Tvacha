import { StyleSheet, Text, View } from 'react-native';

import { clock, timerLabel } from '@/domain/timer';
import type { Timer } from '@/domain/types';
import { radius, tint, usePalette } from '@/theme';
import { Button, Label, Row } from '@/ui';

import { useStepTimer } from '../useStepTimer';

// In-app timer for one step while following a routine.
export function StepTimer({ name, timer }: { name: string; timer: Timer }) {
  const t = usePalette();
  const { state, running, started, progress, start, pause, skip, reset } = useStepTimer(timer);
  const done = state.phase === 'done';
  const status = done
    ? 'Timer done'
    : `Rep ${state.rep} of ${timer.reps} · ${state.phase === 'on' ? 'On' : 'Rest'} · ${clock(Math.ceil(state.left))}`;
  const color = state.phase === 'rest' ? t.sky : done ? t.sage : t.accent;
  return (
    <View style={[s.panel, { backgroundColor: t.fill }]}>
      <Label icon="clock">{`Timer · ${timerLabel(timer)}`}</Label>
      {started && (
        <>
          <Text accessibilityLiveRegion="polite" style={[s.status, { color: t.ink }]}>
            {status}
          </Text>
          <View aria-hidden style={[s.track, { backgroundColor: tint(color, 0.25) }]}>
            <View
              style={[s.bar, { width: `${Math.round(progress * 100)}%`, backgroundColor: color }]}
            />
          </View>
        </>
      )}
      <Row>
        {!started && (
          <Button
            label="Start"
            icon="clock"
            variant="solid"
            accessibilityLabel={`Start ${name} timer`}
            onPress={start}
          />
        )}
        {running && (
          <Button label="Pause" accessibilityLabel={`Pause ${name} timer`} onPress={pause} />
        )}
        {started && !running && !done && (
          <Button
            label="Resume"
            variant="solid"
            accessibilityLabel={`Resume ${name} timer`}
            onPress={start}
          />
        )}
        {started && !done && (
          <Button
            label="Skip"
            icon="skip"
            accessibilityLabel={`Skip ${name} timer phase`}
            onPress={skip}
          />
        )}
        {started && !running && (
          <Button
            label="Reset"
            variant="ghost"
            accessibilityLabel={`Reset ${name} timer`}
            onPress={reset}
          />
        )}
      </Row>
    </View>
  );
}

const s = StyleSheet.create({
  panel: { gap: 10, padding: 14, borderRadius: radius.lg },
  status: { fontSize: 22, lineHeight: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
});
