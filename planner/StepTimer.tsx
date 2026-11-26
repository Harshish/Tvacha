import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { radius, tint, usePalette } from './brand';
import { clock, timerAt, timerLabel, type Timer } from './planner';
import { Button, Label, Row } from './ui';

// In-app timer for one step. Elapsed time comes from the wall clock, so it stays right after the app is backgrounded.
export default function StepTimer({ name, timer }: { name: string; timer: Timer }) {
  const t = usePalette();
  const [run, setRun] = useState<{ banked: number; since?: number }>({ banked: 0 });
  const [now, setNow] = useState(Date.now);
  const elapsed = run.banked + (run.since === undefined ? 0 : (now - run.since) / 1000);
  const state = timerAt(timer, elapsed);
  const running = run.since !== undefined && state.phase !== 'done';
  const started = run.since !== undefined || run.banked > 0;

  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [running]);

  // A buzz at each change between on, rest and done.
  const phase = `${state.rep}:${state.phase}`;
  const last = useRef(phase);
  useEffect(() => {
    if (last.current === phase) return;
    last.current = phase;
    if (!started) return;
    void (state.phase === 'done' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)).catch(() => {});
  }, [phase, started, state.phase]);

  const at = () => {
    const current = Date.now();
    setNow(current);
    return { current, elapsed: run.banked + (run.since === undefined ? 0 : (current - run.since) / 1000) };
  };
  const start = () => setRun(prev => ({ banked: prev.banked, since: at().current }));
  const pause = () => setRun({ banked: at().elapsed });
  const skip = () => {
    const { current, elapsed: e } = at();
    const banked = e + timerAt(timer, e).left;
    setRun(prev => ({ banked, since: prev.since === undefined ? undefined : current }));
  };
  const reset = () => setRun({ banked: 0 });

  const span = state.phase === 'on' ? timer.on : state.phase === 'rest' ? timer.rest : 1;
  const progress = state.phase === 'done' ? 1 : span ? 1 - state.left / span : 1;
  const status = state.phase === 'done' ? 'Timer done'
    : `Rep ${state.rep} of ${timer.reps} · ${state.phase === 'on' ? 'On' : 'Rest'} · ${clock(Math.ceil(state.left))}`;
  const color = state.phase === 'rest' ? t.sky : state.phase === 'done' ? t.sage : t.accent;
  return <View style={[s.panel, { backgroundColor: t.fill }]}>
    <Label icon="clock">{`Timer · ${timerLabel(timer)}`}</Label>
    {started && <>
      <Text accessibilityLiveRegion="polite" style={[s.status, { color: t.ink }]}>{status}</Text>
      <View aria-hidden style={[s.track, { backgroundColor: tint(color, 0.25) }]}>
        <View style={[s.bar, { width: `${Math.round(progress * 100)}%`, backgroundColor: color }]} />
      </View>
    </>}
    <Row>
      {!started && <Button label="Start" icon="clock" variant="solid" accessibilityLabel={`Start ${name} timer`} onPress={start} />}
      {running && <Button label="Pause" accessibilityLabel={`Pause ${name} timer`} onPress={pause} />}
      {started && !running && state.phase !== 'done' && <Button label="Resume" variant="solid" accessibilityLabel={`Resume ${name} timer`} onPress={start} />}
      {started && state.phase !== 'done' && <Button label="Skip" icon="skip" accessibilityLabel={`Skip ${name} timer phase`} onPress={skip} />}
      {started && !running && <Button label="Reset" variant="ghost" accessibilityLabel={`Reset ${name} timer`} onPress={reset} />}
    </Row>
  </View>;
}

const s = StyleSheet.create({
  panel: { gap: 10, padding: 14, borderRadius: radius.lg },
  status: { fontSize: 22, lineHeight: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
});
