import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { tint, usePalette } from './brand';
import { Icon, type IconName } from './Icons';
import { Blob, IconBadge, sprigs } from './Ornaments';
import { dateKey, days, type Occurrence, type Routine } from './planner';
import { driver, exit, settle, useMotionEnabled, usePressMotion, useTween } from './motion';
import { Copy, Pill } from './ui';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const longDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

export function ProgressRing({ done, total, size = 80 }: { done: number; total: number; size?: number }) {
  const t = usePalette();
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const value = useTween(total ? done / total : 0, { native: false, duration: 320, mount: false });
  const offset = value.interpolate({ inputRange: [0, 1], outputRange: [c, 0] });
  return <View accessible accessibilityRole="progressbar" accessibilityLabel="Today's progress"
    accessibilityValue={{ min: 0, max: Math.max(total, 1), now: done, text: `${done} of ${total} routines done` }}
    style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}><G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={tint(t.gold, t.dark ? 0.25 : 0.4)} strokeWidth={stroke} fill="none" />
      <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={t.ink} strokeWidth={stroke} fill="none" strokeLinecap="round"
        strokeDasharray={`${c} ${c}`} strokeDashoffset={offset as unknown as number} />
    </G></Svg>
    <Text aria-hidden style={[s.ringValue, { color: t.ink }]}>{done}<Text style={[s.ringOf, { color: t.muted }]}>/{total}</Text></Text>
  </View>;
}

type DayState = 'done' | 'partial' | 'skipped' | 'planned' | 'missed' | 'free';
export function WeekStrip({ routines, history, now }: { routines: Routine[]; history: Occurrence[]; now: Date }) {
  const t = usePalette();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const todayKey = dateKey(now);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = dateKey(date);
    const scheduled = routines.filter(r => r.days.includes(date.getDay())).length;
    const records = history.filter(h => h.date === key);
    const done = records.filter(h => h.status === 'Completed').length;
    const skipped = records.length - done;
    const state: DayState = done && done >= scheduled ? 'done' : done ? 'partial' : skipped ? 'skipped'
      : scheduled ? (key < todayKey ? 'missed' : 'planned') : 'free';
    const spoken = { done: 'all done', partial: `${done} of ${scheduled} done`, skipped: 'skipped', planned: `${scheduled} planned`,
      missed: 'not recorded', free: 'nothing scheduled' }[state];
    return { date, key, state, label: `${longDate.format(date)}${key === todayKey ? ', today' : ''}: ${spoken}` };
  });
  return <View style={s.week}>
    {week.map(({ date, key, state, label }) => {
      const today = key === todayKey;
      return <View key={key} accessible accessibilityLabel={label} style={[s.day, today && { backgroundColor: t.ink }]}>
        <Text style={[s.dayName, { color: today ? t.onInk : t.muted }]}>{days[date.getDay()].slice(0, 1)}</Text>
        <Text style={[s.dayNum, { color: today ? t.onInk : t.ink }]}>{date.getDate()}</Text>
        <DayMark state={state} onInk={today} />
      </View>;
    })}
  </View>;
}
function DayMark({ state, onInk }: { state: DayState; onInk: boolean }) {
  const t = usePalette();
  if (state === 'done') return <View style={[s.mark, { backgroundColor: t.sage }]}><Icon name="check" size={10} color="#1d3b24" strokeWidth={3} /></View>;
  if (state === 'partial') return <View style={[s.mark, { borderColor: t.sage, borderWidth: 2 }]} />;
  if (state === 'skipped') return <View style={[s.mark, { backgroundColor: tint(t.sand, 0.7) }]}><View style={[s.dash, { backgroundColor: t.ink }]} /></View>;
  if (state === 'planned') return <View style={[s.mark, { borderColor: onInk ? t.gold : t.border, borderStyle: 'dashed', borderWidth: 1.5 }]} />;
  if (state === 'missed') return <View style={[s.mark, { borderColor: t.line, borderWidth: 1.5 }]} />;
  return <View style={s.mark}><View style={[s.dot, { backgroundColor: onInk ? t.onInk : t.line }]} /></View>;
}

// Round shortcut with a caption underneath.
export function QuickAction({ icon, label, accessibilityLabel, onPress, solid }: {
  icon: IconName; label: string; accessibilityLabel: string; onPress: () => void; solid?: boolean;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion();
  return <Pressable {...events} accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={s.quick}>
    {({ pressed }) => <>
      <Animated.View style={[s.quickCircle, { transform: [{ scale }], boxShadow: solid ? t.shadow : undefined,
        backgroundColor: solid ? t.ink : pressed ? tint(t.sky, 0.25) : t.fill }]}>
        <Icon name={icon} size={22} color={solid ? t.onInk : t.ink} />
      </Animated.View>
      <Text aria-hidden style={[s.quickLabel, { color: t.ink }]}>{label}</Text>
    </>}
  </Pressable>;
}

const statusTone = { Completed: ['done', 'check'], Skipped: ['skipped', 'skip'] } as const;
export function RoutineRow({ routine, schedule, status, onPress }: {
  routine: Routine; schedule: string; status?: Occurrence['status'] | 'Planned'; onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.985);
  const [tone, icon] = status && status !== 'Planned' ? statusTone[status] : ['planned', 'clock'] as const;
  return <Animated.View style={{ transform: [{ scale }] }}><Pressable {...events} accessibilityRole="button" accessibilityLabel={routine.name}
    accessibilityHint={[schedule, status].filter(Boolean).join('. ')} onPress={onPress}
    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.row, (pressed || hovered) && { backgroundColor: t.fill }]}>
    <IconBadge icon="routines" color={t.gold} />
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={[s.rowTitle, { color: t.ink }]}>{routine.name}</Text>
      <Copy small muted>{schedule}</Copy>
      {status && <Pill tone={tone} icon={icon} label={status} />}
    </View>
    <Text style={[s.time, { color: t.ink }]}>{routine.time}</Text>
  </Pressable></Animated.View>;
}

export function HistoryRow({ item, first, last, onPress }: { item: Occurrence; first: boolean; last: boolean; onPress: () => void }) {
  const t = usePalette();
  const [tone, icon] = statusTone[item.status];
  const d = new Date(`${item.date}T00:00:00`);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.status}`}
    accessibilityHint={`${item.date} at ${item.time}`} onPress={onPress}
    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.row, { backgroundColor: pressed || hovered ? tint(t.sky, 0.1) : t.surface },
      first && s.first, last && s.last, (first || last) && { boxShadow: t.shadow }]}>
    <View aria-hidden style={[s.date, { backgroundColor: tint(t.sand, t.wash + 0.1) }]}>
      <Text style={[s.dateNum, { color: t.ink }]}>{d.getDate()}</Text>
      <Text style={[s.dateMonth, { color: t.ink }]}>{d.toLocaleString(undefined, { month: 'short' })}</Text>
    </View>
    <View style={{ flex: 1, gap: 4 }}>
      <Text style={[s.rowTitle, { color: t.ink }]}>{item.name}</Text>
      <Copy small muted>{item.date} · {item.time}</Copy>
    </View>
    <Pill tone={tone} icon={icon} label={item.status} />
  </Pressable>;
}

// Step rail: a node per step and a line to the next one.
export function TimelineItem({ children, last }: { children: ReactNode; last?: boolean }) {
  const t = usePalette();
  return <View style={s.timeline}>
    <View aria-hidden style={s.rail}>
      <View style={[s.node, { backgroundColor: t.ink }]}><Icon name="leaf" size={12} color={t.onInk} /></View>
      {!last && <View style={[s.thread, { backgroundColor: t.line }]} />}
    </View>
    <View style={{ flex: 1, paddingBottom: last ? 0 : 14 }}>{children}</View>
  </View>;
}

export function EmptyState({ title, body, sprig = 'tulsi', color, children }: {
  title: string; body?: string; sprig?: keyof typeof sprigs; color?: string; children?: ReactNode;
}) {
  const t = usePalette();
  return <View style={s.empty}>
    <View aria-hidden style={s.emptyArt}>
      <Blob color={color ?? t.gold} size={112} variant={1} opacity={t.dark ? 0.25 : 0.45} style={{ left: 4, top: 0 }} />
      <Image accessible={false} resizeMode="contain" source={sprigs[sprig]} style={[s.sprig, { tintColor: t.ink }]} />
    </View>
    <Text style={[s.emptyTitle, { color: t.ink }]}>{title}</Text>
    {body && <Text style={[s.emptyBody, { color: t.muted }]}>{body}</Text>}
    {children}
  </View>;
}

export function Meter({ value, label }: { value: number; label: string }) {
  const t = usePalette();
  const progress = useTween(value);
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    style={[s.meter, { backgroundColor: tint(t.gold, t.dark ? 0.2 : 0.35) }]}>
    <Animated.View style={[s.meterFill, { backgroundColor: t.ink, transform: [{ scaleX: progress }] }]} />
  </View>;
}

const InkPath = Animated.createAnimatedComponent(Path);
function InkTick() {
  const ink = useTween(1, { duration: 260, native: false });
  return <Svg aria-hidden accessible={false} width={16} height={16} viewBox="0 0 24 24">
    <InkPath d="M4 12.5Q7 14 9 18Q13 12 20 6" fill="none" stroke="#1d3b24" strokeWidth={2.4} strokeLinecap="round"
      strokeDasharray="24 24" strokeDashoffset={ink.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) as unknown as number} />
  </Svg>;
}

// Save confirmation. Errors never go here; they stay in a Notice.
export function Toast({ message }: { message?: { text: string; id: number } }) {
  const t = usePalette();
  const enabled = useMotionEnabled();
  const [shown, setShown] = useState(message);
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (message) setShown(message);
    if (!enabled) { progress.setValue(message ? 1 : 0); return; }
    const animation = message
      ? Animated.timing(progress, { toValue: 1, duration: 240, easing: settle, useNativeDriver: driver })
      : Animated.timing(progress, { toValue: 0, duration: 160, easing: exit, useNativeDriver: driver });
    animation.start();
    return () => animation.stop();
  }, [message, enabled, progress]);
  const notice = message ?? shown;
  if (!notice) return null;
  return <View aria-hidden={!message} pointerEvents="none" style={s.toastWrap}>
    <Animated.View accessibilityLiveRegion="polite" aria-live="polite" style={[s.toast, { backgroundColor: t.dark ? t.surface : '#14203a', boxShadow: t.lift, opacity: progress,
      transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
      <View style={[s.toastIcon, { backgroundColor: t.sage }]}><InkTick key={notice.id} /></View>
      <Text style={s.toastText}>{notice.text}</Text>
    </Animated.View>
  </View>;
}

const s = StyleSheet.create({
  ringValue: { fontSize: 26, lineHeight: 32, fontWeight: '600', letterSpacing: -0.5, fontVariant: ['tabular-nums'] }, ringOf: { fontSize: 16, fontWeight: '600' },
  week: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  day: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 18, maxWidth: 52 },
  dayName: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  dayNum: { fontSize: 16, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  mark: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 4, height: 4, borderRadius: 2 }, dash: { width: 7, height: 1.6, borderRadius: 1 },
  quick: { alignItems: 'center', gap: 8, flexGrow: 1, flexBasis: 56, maxWidth: 72 },
  quickCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 13, lineHeight: 16, fontWeight: '600', textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, minHeight: 72 },
  first: { borderTopLeftRadius: 24, borderTopRightRadius: 24 }, last: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  rowTitle: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  time: { fontSize: 16, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  date: { width: 44, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dateNum: { fontSize: 17, lineHeight: 20, fontWeight: '700' }, dateMonth: { fontSize: 11, lineHeight: 14, fontWeight: '600' },
  timeline: { flexDirection: 'row', gap: 12 },
  rail: { width: 24, alignItems: 'center' },
  node: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 22 },
  thread: { flex: 1, width: 2, marginTop: 4, borderRadius: 1 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 20, paddingHorizontal: 12 },
  emptyArt: { width: 120, height: 112, alignItems: 'center', justifyContent: 'center' },
  sprig: { width: 84, height: 96, opacity: 0.85 },
  emptyTitle: { fontSize: 17, lineHeight: 23, fontWeight: '700', textAlign: 'center' },
  emptyBody: { fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 340 },
  meter: { height: 8, borderRadius: 4, overflow: 'hidden' },
  meterFill: { height: 8, borderRadius: 4, width: '100%', transformOrigin: 'left' },
  toastWrap: { position: 'absolute', left: 16, right: 16, bottom: 28, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 18, paddingVertical: 12, borderRadius: 32, maxWidth: 420 },
  toastIcon: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  toastText: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: '#ffffff' },
});
