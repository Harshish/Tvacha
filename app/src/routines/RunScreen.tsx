import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Companion } from '@/brand/Companion';
import { Reveal, usePressMotion } from '@/motion';
import { useNavigator } from '@/navigation/routes';
import { dayKey, energyFor, markDone } from '@/play/progress';
import { loadDoneLog, saveDoneLog } from '@/play/store';
import { tint, useHandwriting, usePalette } from '@/theme';
import {
  Button,
  Card,
  ChapterTitle,
  Copy,
  Glyph,
  Heading,
  hidden,
  Icon,
  List,
  Notice,
  Row,
  shared,
  type IconName,
  type PressState,
} from '@/ui';

import { useAlarm } from './alarm';
import { plural, totalMinutes } from './chain';
import {
  addTime,
  formatClock,
  pause,
  paused,
  resume,
  spokenClock,
  startClock,
  timeLeft,
  type Clock,
} from './clock';
import { stepGlyph } from './glyphs';
import { askForAlerts, cancelStepAlarm, scheduleStepAlarm } from './reminders';
import { scheduleLabel } from './schedule';
import { loadRoutines, type Routine, type Step } from './store';

// Past this, a timer that ran out while the app was away doesn't ring on return: its notification already did.
const lateAfter = 5000;
const minute = 60_000;

// Sets the background alert to match the clock: due when it runs out, none while paused.
const armAlert = (routine: Routine, step: Step, clock: Clock) =>
  void (
    paused(clock)
      ? cancelStepAlarm()
      : scheduleStepAlarm(routine, step.name, timeLeft(clock, Date.now()) / 1000)
  ).catch(() => {});

// Runs a routine: each step's timer starts on its own and rings when it runs out. Move to the next step, or
// mark the routine complete, at any time.
export function RunScreen({ id }: { id: string }) {
  const t = usePalette();
  const handwriting = useHandwriting();
  const { go, back } = useNavigator();
  const alarm = useAlarm();
  // Undefined while loading; null when the routine has gone.
  const [routine, setRoutine] = useState<Routine | null>();
  const [index, setIndex] = useState(0);
  const [clock, setClock] = useState<Clock>();
  // The full length of the current timer, for the ring.
  const [length, setLength] = useState(minute);
  const [now, setNow] = useState(() => Date.now());
  const [ringing, setRinging] = useState(false);
  const [earned, setEarned] = useState<number>();
  const [error, setError] = useState('');

  useEffect(() => {
    loadRoutines().then(
      routines => {
        const found = routines.find(item => item.id === id) ?? null;
        setRoutine(found);
        const first = found?.steps[0];
        if (found && first) {
          const start = Date.now();
          const next = startClock(first.minutes, start);
          setClock(next);
          setLength(first.minutes * minute);
          setNow(start);
          armAlert(found, first, next);
        }
      },
      () => setRoutine(null),
    );
    void askForAlerts();
    return () => void cancelStepAlarm().catch(() => {});
  }, [id]);

  const finished = earned !== undefined;
  const steps = routine?.steps ?? [];
  const step = steps[index];
  const last = index === steps.length - 1;

  // Ticks while the clock runs, and rings once it runs out.
  useEffect(() => {
    if (!clock || paused(clock) || finished || !step) return;
    const { endsAt } = clock;
    const timer = setInterval(() => {
      const at = Date.now();
      setNow(at);
      if (at < endsAt) return;
      clearInterval(timer);
      if (at - endsAt > lateAfter) return;
      alarm.ring();
      setRinging(true);
      AccessibilityInfo.announceForAccessibility(
        last ? `Time's up. ${step.name} was the last step.` : `Time's up for ${step.name}.`,
      );
    }, 250);
    return () => clearInterval(timer);
  }, [clock, finished, step, last, alarm]);

  const silence = () => {
    alarm.stop();
    setRinging(false);
  };
  const change = (next: Clock, nextLength = length) => {
    silence();
    setClock(next);
    setLength(nextLength);
    setNow(Date.now());
    if (routine && step) armAlert(routine, step, next);
  };

  if (routine === undefined) return <Copy muted>Opening your routine…</Copy>;
  if (routine === null) {
    return (
      <>
        <Notice>This routine is no longer here.</Notice>
        <Row>
          <Button label="Back" icon="back" onPress={back} />
        </Row>
      </>
    );
  }

  const left = clock ? timeLeft(clock, now) : 0;
  const up = !!clock && left === 0;
  const stopped = !!clock && paused(clock);

  const togglePause = () => {
    if (!clock) return;
    const at = Date.now();
    change(stopped ? resume(clock, at) : pause(clock, at));
  };
  const addMinute = () => {
    if (!clock) return;
    change(addTime(clock, minute, Date.now()), up ? minute : length + minute);
  };
  const nextStep = () => {
    const following = steps[index + 1];
    if (!following) return;
    const start = startClock(following.minutes, Date.now());
    silence();
    setIndex(index + 1);
    setClock(start);
    setLength(following.minutes * minute);
    setNow(Date.now());
    armAlert(routine, following, start);
  };
  const complete = async () => {
    silence();
    void cancelStepAlarm().catch(() => {});
    try {
      const today = dayKey(new Date());
      await saveDoneLog(markDone(await loadDoneLog(), today, routine.id));
      setEarned(energyFor(routine));
    } catch {
      setError('Could not mark the routine complete.');
    }
  };

  const title = (
    <ChapterTitle
      title={routine.name}
      hindi="दिनचर्या"
      eyebrow={finished ? 'Complete' : step ? `Step ${index + 1} of ${steps.length}` : 'Routine'}
      color={t.accent}
      pose={finished ? undefined : 'time'}
      detail={scheduleLabel(routine.schedule)}
    />
  );

  if (finished) {
    return (
      <>
        {title}
        <Reveal>
          <Card style={s.done}>
            <Companion size={148} mood="happy" unfurl />
            <Heading size="lg">Routine complete</Heading>
            <View style={[s.energy, { backgroundColor: t.dark ? t.gold : tint(t.gold, 0.4) }]}>
              <Icon name="sparkle" size={16} color={t.dark ? t.onInk : t.ink} />
              <Text style={[s.energyText, { color: t.dark ? t.onInk : t.ink }]}>
                +{earned} energy today
              </Text>
            </View>
            {index < steps.length - 1 && (
              <Copy muted>
                {index + 1} of {steps.length} steps done
              </Copy>
            )}
          </Card>
        </Reveal>
        <Row>
          <Button label="Done" variant="solid" icon="check" onPress={back} />
        </Row>
      </>
    );
  }

  // The big middle button does what the moment needs: pause, silence, or move on.
  const main: Control = ringing
    ? { label: 'Silence', a11y: 'Silence alarm', icon: 'bell', onPress: silence }
    : up
      ? last
        ? { label: 'Finish', a11y: 'Mark routine complete', icon: 'check', onPress: complete }
        : { label: 'Next', a11y: 'Next step', icon: 'skip', onPress: nextStep }
      : stopped
        ? { label: 'Resume', a11y: 'Resume', icon: 'play', onPress: togglePause }
        : { label: 'Pause', a11y: 'Pause', icon: 'pause', onPress: togglePause };
  const showNext = !last && main.a11y !== 'Next step';
  const showComplete = main.a11y !== 'Mark routine complete';
  const status = up ? "Time's up" : stopped ? 'Paused' : 'Now';

  return (
    <>
      {title}
      {step ? (
        <Reveal delay={60}>
          <Card style={s.stage}>
            <Progress steps={steps.length} index={index} />
            <TimerRing fraction={length ? left / length : 0} up={up} paused={stopped}>
              <Glyph name={stepGlyph(step.name)} size={52} />
              <Text style={[s.stepName, handwriting, { color: t.ink }]} numberOfLines={2}>
                {step.name}
              </Text>
              <Text
                accessibilityRole="timer"
                accessibilityLabel={`${spokenClock(left)} left`}
                style={[s.time, { color: up ? t.accentText : t.ink }]}
              >
                {formatClock(left)}
              </Text>
              <View
                style={[
                  s.status,
                  {
                    backgroundColor: up
                      ? tint(t.accent, 0.16)
                      : stopped
                        ? t.fill
                        : tint(t.sage, t.dark ? 0.2 : 0.35),
                  },
                ]}
              >
                <Text style={[s.statusText, { color: up ? t.accentText : t.ink }]}>{status}</Text>
              </View>
            </TimerRing>
            <View style={s.controls}>
              <RoundControl label="+1 min" a11y="Add a minute" icon="plus" onPress={addMinute} />
              <RoundControl {...main} large />
              {showNext ? (
                <RoundControl label="Next" a11y="Next step" icon="skip" onPress={nextStep} />
              ) : (
                <View style={s.controlSpace} />
              )}
            </View>
          </Card>
        </Reveal>
      ) : (
        <Notice>This routine has no steps yet. Add some to time them.</Notice>
      )}

      {!!error && <Notice>{error}</Notice>}
      {showComplete && (
        <Button
          label="Mark routine complete"
          icon="check"
          variant={step ? 'accent' : 'solid'}
          block
          onPress={complete}
        />
      )}

      {steps.length > 0 && (
        <Reveal delay={120} style={s.section}>
          <View style={s.sectionHead}>
            <Text accessibilityRole="header" style={[s.sectionTitle, { color: t.ink }]}>
              The steps
            </Text>
            <Text style={[s.sectionMeta, { color: t.muted }]}>
              {plural(steps.length, 'step')} · {totalMinutes(steps)} min
            </Text>
          </View>
          <List>
            {steps.map((item, i) => (
              <StepLine
                key={item.id}
                step={item}
                number={i + 1}
                state={i < index ? 'done' : i === index ? 'now' : 'next'}
              />
            ))}
          </List>
        </Reveal>
      )}
      <Row>
        <Button
          label="Edit routine"
          icon="edit"
          variant="ghost"
          onPress={() => go({ screen: 'routine', id: routine.id })}
        />
      </Row>
    </>
  );
}

type Control = { label: string; a11y: string; icon: IconName; onPress: () => void };

// A round media-style button with its name underneath.
function RoundControl({ label, a11y, icon, onPress, large }: Control & { large?: boolean }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion();
  const size = large ? 76 : 56;
  return (
    <View style={s.control}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          {...events}
          accessibilityRole="button"
          accessibilityLabel={a11y}
          onPress={onPress}
          style={({ pressed, hovered }: PressState) => [
            s.round,
            { width: size, height: size, borderRadius: size / 2 },
            large
              ? { backgroundColor: t.ink, opacity: pressed ? 0.88 : 1 }
              : { backgroundColor: pressed || hovered ? tint(t.sky, 0.25) : t.fill },
          ]}
        >
          <Icon
            name={icon}
            size={large ? 30 : 22}
            strokeWidth={2.2}
            color={large ? t.onInk : t.ink}
          />
        </Pressable>
      </Animated.View>
      <Text style={[s.controlLabel, { color: large ? t.ink : t.muted }]}>{label}</Text>
    </View>
  );
}

// One segment per step: done, now, and still to come.
function Progress({ steps, index }: { steps: number; index: number }) {
  const t = usePalette();
  return (
    <View {...hidden} style={s.progress}>
      {Array.from({ length: steps }, (_, i) => (
        <View
          key={i}
          style={[
            s.segment,
            {
              backgroundColor:
                i < index ? t.sage : i === index ? t.gold : tint(t.ink, t.dark ? 0.16 : 0.08),
            },
          ]}
        />
      ))}
    </View>
  );
}

const ringSize = 260;
const stroke = 14;

// The time left as a ring that empties, with a soft dial of minute ticks.
function TimerRing({
  fraction,
  up,
  paused: stopped,
  children,
}: {
  fraction: number;
  up: boolean;
  paused: boolean;
  children: ReactNode;
}) {
  const t = usePalette();
  const c = ringSize / 2;
  const r = c - stroke / 2;
  const around = 2 * Math.PI * r;
  const shown = Math.max(0, Math.min(1, fraction));
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * 2 * Math.PI;
    const inner = r - stroke / 2 - (i % 5 === 0 ? 9 : 5);
    const outer = r - stroke / 2 - 3;
    return `M${c + inner * Math.cos(a)} ${c + inner * Math.sin(a)}L${c + outer * Math.cos(a)} ${c + outer * Math.sin(a)}`;
  }).join('');
  return (
    <View style={s.ring}>
      <Svg {...hidden} width={ringSize} height={ringSize} style={s.ringSvg}>
        <Circle cx={c} cy={c} r={r - stroke} fill={tint(t.gold, t.dark ? 0.06 : 0.1)} />
        <Path d={ticks} stroke={tint(t.ink, 0.14)} strokeWidth={1.5} strokeLinecap="round" />
        <Circle
          cx={c}
          cy={c}
          r={r}
          stroke={up ? tint(t.accent, 0.4) : tint(t.ink, 0.08)}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={c}
          cy={c}
          r={r}
          stroke={stopped ? t.muted : t.gold}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${around} ${around}`}
          strokeDashoffset={around * (1 - shown)}
          fill="none"
        />
      </Svg>
      <View style={s.ringCenter}>{children}</View>
    </View>
  );
}

function StepLine({
  step,
  number,
  state,
}: {
  step: Step;
  number: number;
  state: 'done' | 'now' | 'next';
}) {
  const t = usePalette();
  return (
    <View
      accessible
      accessibilityLabel={`Step ${number}: ${step.name}, ${step.minutes} min${state === 'done' ? ', done' : state === 'now' ? ', now' : ''}`}
      style={[
        shared.listRow,
        state === 'now' && { backgroundColor: tint(t.gold, t.dark ? 0.12 : 0.18) },
      ]}
    >
      <View style={[s.lineGlyph, state === 'done' && { opacity: 0.5 }]}>
        <Glyph name={stepGlyph(step.name)} size={34} />
        {state === 'done' && (
          <View style={[s.lineCheck, { backgroundColor: t.sage, borderColor: t.surface }]}>
            <Icon name="check" size={11} color="#1d3b24" strokeWidth={3} />
          </View>
        )}
      </View>
      <View style={s.lineText}>
        <Text
          style={[
            shared.rowTitle,
            { color: state === 'next' ? t.body : t.ink },
            state === 'done' && { color: t.muted, textDecorationLine: 'line-through' },
          ]}
        >
          {step.name}
        </Text>
        {state === 'now' && <Text style={[s.lineNow, { color: t.accentText }]}>Now</Text>}
      </View>
      <View style={[s.lineMinutes, { backgroundColor: t.fill }]}>
        <Icon name="clock" size={12} color={t.muted} />
        <Text style={[s.lineMinutesText, { color: t.muted }]}>{step.minutes} min</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  stage: { alignItems: 'center', gap: 22, paddingVertical: 24 },
  progress: { flexDirection: 'row', gap: 6, alignSelf: 'stretch' },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  ring: { width: ringSize, height: ringSize, alignItems: 'center', justifyContent: 'center' },
  ringSvg: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  ringCenter: { alignItems: 'center', gap: 2, paddingHorizontal: 36 },
  stepName: { fontSize: 24, lineHeight: 30, textAlign: 'center', fontWeight: '700' },
  time: {
    fontSize: 46,
    lineHeight: 52,
    fontWeight: '800',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  status: {
    marginTop: 4,
    paddingHorizontal: 10,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 28,
  },
  control: { alignItems: 'center', gap: 8, minWidth: 64 },
  controlSpace: { width: 64 },
  round: { alignItems: 'center', justifyContent: 'center' },
  controlLabel: { fontSize: 13, fontWeight: '700' },
  section: { gap: 12 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionTitle: { fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.3 },
  sectionMeta: { fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  done: { alignItems: 'center', gap: 12, paddingVertical: 32 },
  energy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
  },
  energyText: { fontSize: 15, fontWeight: '700' },
  lineGlyph: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  lineCheck: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineText: { flex: 1, minWidth: 0, gap: 2 },
  lineNow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  lineMinutes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 26,
    borderRadius: 13,
  },
  lineMinutesText: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
