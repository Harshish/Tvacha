import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Path } from 'react-native-svg';
import { radius, tint, usePalette } from './brand';
import { Icon } from './Icons';
import { Eyebrow } from './Journal';
import { driver, Reveal, useMotionEnabled, usePressMotion } from './motion';
import {
  clock, days, nameKey, newStepId, parseClock, prune, recipeKind, stepNamed, stepTimer, timerLabel, validTime, weekOrder,
  type Plan, type Recipe, type Routine, type Step,
} from './planner';
import { Button, Card, Chip, Copy, Field, Heading, Label, Notice, Pill, Row, Sheet, Toggle, usePageScroll } from './ui';

export type Apply = (next: Plan, options?: { toast?: string; reminders?: 'refresh' | 'enable'; done?: () => void }) => void;
const schedules = { 'Every day': weekOrder, Weekdays: weekOrder.slice(0, 5), Unscheduled: [] };
const light = () => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
const listName = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

export const scheduleLabel = (routine: Routine) => routine.days.length
  ? `${weekOrder.filter(day => routine.days.includes(day)).map(day => days[day]).join(', ')} · ${routine.time}`
  : 'Not scheduled';

// The routine as a linear graph: a Start node holding its settings, then one node per step joined by arrows.
// `shared` is every recipe the app supplies, for looking one up; `offered` are those a step can choose besides the person's own.
export default function RoutineGraph({ id, plan, shared, offered, saving, apply, removed }: {
  id: number; plan: Plan; shared: Recipe[]; offered: Recipe[]; saving: boolean; apply: Apply; removed: () => void;
}) {
  const routine = plan.routines.find(item => item.id === id);
  const [sheet, setSheet] = useState<{ kind: 'settings' } | { kind: 'add'; at: number } | { kind: 'edit'; stepId: string }
    | { kind: 'menu'; index: number }>();
  const [fresh, setFresh] = useState<{ index: number; nonce: number }>();
  const [deleting, setDeleting] = useState(false);
  const close = () => setSheet(undefined);
  const others = plan.routines.filter(item => item.id !== id);

  if (!routine) return <>
    <View style={{ gap: 8 }}><Eyebrow label="Routine" /><Heading size="xl">Create my routine</Heading></View>
    <Copy muted>Name it and choose when it happens. Then add steps from the Start node.</Copy>
    <Card><RoutineSettings routine={{ id, name: '', steps: [], days: [], time: '20:00', reminder: false }} others={others} saving={saving}
      save={(item, ask) => apply({ ...plan, routines: [...plan.routines, item] },
        { reminders: ask ? 'enable' : 'refresh', toast: 'Routine created' })} /></Card>
  </>;

  const addAt = (at: number) => setSheet({ kind: 'add', at });
  const stepFor = (stepId: string) => plan.steps.find(step => step.id === stepId);
  const known = [...plan.recipes, ...shared];
  const withRoutine = (next: Routine, extra: Partial<Plan> = {}) =>
    prune({ ...plan, ...extra, routines: plan.routines.map(item => item.id === id ? next : item) });
  function insert(stepId: string, at: number, extra: Partial<Plan> = {}) {
    if (!routine) return;
    const steps = [...routine.steps];
    steps.splice(at, 0, stepId);
    apply(withRoutine({ ...routine, steps }, extra), { reminders: 'refresh', done: () => {
      light();
      setFresh({ index: at, nonce: Date.now() });
      close();
    } });
  }
  function move(index: number, offset: number) {
    if (!routine) return;
    const steps = [...routine.steps];
    [steps[index], steps[index + offset]] = [steps[index + offset], steps[index]];
    apply(withRoutine({ ...routine, steps }), { done: close });
  }
  function remove(index: number) {
    if (!routine) return;
    apply(withRoutine({ ...routine, steps: routine.steps.filter((_, i) => i !== index) }), { reminders: 'refresh', done: close, toast: 'Step removed' });
  }

  // A dangling id still gets a menu, so it can be removed.
  const menuStep = sheet?.kind === 'menu' ? stepFor(routine.steps[sheet.index]) ?? { id: '', name: 'Missing step', note: '' } : undefined;
  const editStep = sheet?.kind === 'edit' ? stepFor(sheet.stepId) : undefined;
  return <>
    <View style={{ gap: 8 }}><Eyebrow label="Routine" /><Reveal delay={50}><Heading size="xl">{routine.name}</Heading></Reveal></View>
    <Copy small muted>{routine.steps.length ? 'Hold a step to edit, move or remove it. Tap an arrow to insert one there.' : 'Add the first step from Start.'}</Copy>
    <View style={s.canvas}>
      <StartNode routine={routine} disabled={saving} add={() => addAt(0)} onPress={() => setSheet({ kind: 'settings' })} />
      {routine.steps.map((stepId, index) => {
        const step = stepFor(stepId);
        const grow = fresh?.index === index ? fresh.nonce : undefined;
        return <View key={`${index}:${stepId}:${grow ?? ''}`} style={s.link}>
          <Edge label={`Insert step before step ${index + 1}`} grow={grow} disabled={saving} onPress={() => addAt(index)} />
          <StepNode position={index + 1} step={step} recipe={known.find(r => r.id === step?.recipeId)} grow={grow}
            disabled={saving} add={() => addAt(index + 1)} hold={() => setSheet({ kind: 'menu', index })} />
        </View>;
      })}
      <Edge tail />
      <AddNode position={routine.steps.length + 1} disabled={saving} onPress={() => addAt(routine.steps.length)} />
    </View>
    {routine.steps.length === 0 && <Notice tone="info">A routine appears on Today once it has a step.</Notice>}

    {deleting ? <Card>
      <Heading size="sm">Delete “{routine.name}”?</Heading>
      <Copy>Its reminder stops. Past records stay in History. Steps it shares with other routines are kept.</Copy>
      <Row>
        <Button label="Delete" accessibilityLabel="Confirm delete routine" icon="trash" variant="solid" disabled={saving}
          onPress={() => apply(prune({ ...plan, routines: others }), { reminders: 'refresh', toast: 'Routine deleted', done: removed })} />
        <Button label="Cancel" variant="ghost" onPress={() => setDeleting(false)} />
      </Row>
    </Card> : <Row><Button label="Delete routine" icon="trash" variant="ghost" disabled={saving} onPress={() => setDeleting(true)} /></Row>}

    {/* One sheet whose content changes: iOS cannot present a second modal while the first is closing. */}
    <Sheet open={!!sheet && (sheet.kind === 'settings' || sheet.kind === 'add' || !!editStep || !!menuStep)} close={close}
      title={sheet?.kind === 'settings' ? 'Routine settings' : editStep ? `Edit ${editStep.name}` : menuStep ? menuStep.name : 'New step'}>
      {sheet?.kind === 'settings' && <RoutineSettings routine={routine} others={others} saving={saving}
        save={(item, ask) => apply(withRoutine(item), { reminders: ask ? 'enable' : 'refresh', toast: 'Routine saved', done: close })} />}
      {(sheet?.kind === 'add' || editStep) && <StepForm key={editStep?.id ?? 'add'} plan={plan} known={known} offered={offered} saving={saving} editing={editStep}
        use={stepId => sheet?.kind === 'add' && insert(stepId, sheet.at)}
        save={step => {
          if (editStep) apply({ ...plan, steps: plan.steps.map(item => item.id === step.id ? step : item) }, { toast: 'Step saved', done: close });
          else if (sheet?.kind === 'add') insert(step.id, sheet.at, { steps: [...plan.steps, step] });
        }} />}
      {menuStep && sheet?.kind === 'menu' && <View style={{ gap: 10 }}>
        <Button label="Edit step" icon="edit" block disabled={saving || !menuStep.id} onPress={() => setSheet({ kind: 'edit', stepId: menuStep.id })} />
        <Row>
          <Button label="Move up" icon="up" disabled={saving || sheet.index === 0} onPress={() => move(sheet.index, -1)} />
          <Button label="Move down" icon="down" disabled={saving || sheet.index === routine.steps.length - 1} onPress={() => move(sheet.index, 1)} />
        </Row>
        <Button label="Remove from routine" icon="trash" variant="ghost" block disabled={saving} onPress={() => remove(sheet.index)} />
      </View>}
    </Sheet>
  </>;
}

function RoutineSettings({ routine, others, saving, save }: {
  routine: Routine; others: Routine[]; saving: boolean; save: (routine: Routine, askPermission: boolean) => void;
}) {
  const [draft, setDraft] = useState(routine);
  const [error, setError] = useState('');
  const update = (patch: Partial<Routine>) => setDraft(current => ({ ...current, ...patch }));
  function submit() {
    const name = draft.name.trim();
    if (!name) return setError('Give the routine a name.');
    if (others.some(item => nameKey(item.name) === nameKey(name))) return setError(`A routine named “${name}” already exists.`);
    if (!validTime(draft.time)) return setError('Enter a time in 24-hour HH:MM format, such as 20:00.');
    if (draft.reminder && !draft.days.length) return setError('Choose at least one day for the reminder.');
    setError('');
    save({ ...draft, name }, draft.reminder && !routine.reminder);
  }
  return <>
    <Field label="Routine name" icon="routines" placeholder="Evening care" value={draft.name} onChange={name => update({ name })} />
    <Label>Days</Label>
    <Row>{Object.entries(schedules).map(([label, preset]) => <Chip key={label} label={label}
      selected={draft.days.length === preset.length && preset.every(day => draft.days.includes(day))}
      onPress={() => update({ days: preset })} />)}</Row>
    <View style={s.days}>{weekOrder.map(day => <Chip key={day} round label={days[day]} selected={draft.days.includes(day)}
      onPress={() => update({ days: draft.days.includes(day) ? draft.days.filter(d => d !== day) : [...draft.days, day] })} />)}</View>
    <Field label="Routine time (HH:MM)" icon="clock" value={draft.time} maxLength={5} onChange={time => update({ time })} />
    {Platform.OS === 'web' ? <Notice tone="info">Phone reminders are not available in the browser.</Notice>
      : <Toggle label="Routine reminder" hint="Notifies you at the routine time" value={draft.reminder} onChange={reminder => update({ reminder })} />}
    {error !== '' && <Notice>{error}</Notice>}
    <Button primary="save" label="Save routine" block disabled={saving} onPress={submit} />
  </>;
}

type Draft = { name: string; note: string; recipeId?: string; timed: boolean; on: string; rest: string; reps: string };
const draftFrom = (step?: Step): Draft => ({
  name: step?.name ?? '', note: step?.note ?? '', recipeId: step?.recipeId, timed: !!step?.timer,
  on: step?.timer ? clock(step.timer.on) : '1:00', rest: step?.timer ? clock(step.timer.rest) : '0:15', reps: String(step?.timer?.reps ?? 1),
});

// New or existing step. A new step can link a library step by name, or copy one as a template under a new name.
function StepForm({ plan, known, offered, editing, saving, use, save }: {
  plan: Plan; known: Recipe[]; offered: Recipe[]; editing?: Step; saving: boolean; use: (stepId: string) => void; save: (step: Step) => void;
}) {
  const [draft, setDraft] = useState(() => draftFrom(editing));
  const [picked, setPicked] = useState<Step>();
  const [template, setTemplate] = useState<string>();
  const [error, setError] = useState<{ text: string; existing?: Step }>();
  const update = (patch: Partial<Draft>) => setDraft(current => ({ ...current, ...patch }));
  const typed = nameKey(draft.name);
  const suggestions = editing || picked || !typed ? [] : plan.steps.filter(step => nameKey(step.name).includes(typed)).slice(0, 5);
  const usedIn = editing ? plan.routines.filter(item => item.steps.includes(editing.id)).map(item => item.name) : [];
  const reps = Number(draft.reps);
  const current = known.find(item => item.id === draft.recipeId);
  const choices = [...plan.recipes, ...offered];
  const recipes = current && !choices.includes(current) ? [current, ...choices] : choices;

  function submit() {
    const name = draft.name.trim();
    if (!name) return setError({ text: 'Give the step a name.' });
    const existing = stepNamed(plan.steps, name);
    if (existing && existing.id !== editing?.id) return setError({ text: `A step named “${existing.name}” already exists.`, existing: editing ? undefined : existing });
    let timer: Step['timer'];
    if (draft.timed) {
      const on = parseClock(draft.on);
      const rest = reps > 1 ? parseClock(draft.rest) : 0;
      if (!Number.isInteger(reps) || reps < 1 || reps > 20) return setError({ text: 'Enter reps from 1 to 20.' });
      if (!on) return setError({ text: 'Enter an on-time in m:ss, longer than 0:00.' });
      if (rest === undefined) return setError({ text: 'Enter a rest-time in m:ss, such as 0:15.' });
      timer = { on, rest, reps };
    }
    setError(undefined);
    save({ id: editing?.id ?? newStepId(), name, note: draft.note.trim(), recipeId: draft.recipeId, ...timer && { timer } });
  }

  if (picked) return <>
    <Card>
      <Heading size="sm">{picked.name}</Heading>
      <StepSummary step={picked} recipe={known.find(r => r.id === picked.recipeId)} />
    </Card>
    <Copy small muted>Use the same step here, so an edit changes it everywhere, or copy it as a template under a new name.</Copy>
    <Button label="Use this step" icon="check" variant="solid" block disabled={saving} onPress={() => use(picked.id)} />
    <Button label="Use as template" icon="edit" block onPress={() => {
      setDraft({ ...draftFrom(picked), name: '' });
      setTemplate(picked.name);
      setPicked(undefined);
    }} />
    <Button label="Choose another" variant="ghost" onPress={() => setPicked(undefined)} />
  </>;

  return <>
    {template && <Notice tone="info">{`Copied from ${template}. Give it a new name; ${template} stays as it is.`}</Notice>}
    {usedIn.length > 0 && <Notice tone="info">{`Used in ${listName(usedIn)}. Saving changes it in ${usedIn.length === 1 ? 'that routine' : 'all of them'}.`}</Notice>}
    <Field label="Step name" placeholder="Cleanse" value={draft.name} onChange={name => { update({ name }); setError(undefined); }} />
    {suggestions.length > 0 && <View style={{ gap: 8 }}>
      <Label>Your steps</Label>
      <Row>{suggestions.map(step => <Chip key={step.id} label={step.name} accessibilityLabel={`Existing step ${step.name}`} selected={false}
        onPress={() => setPicked(step)} />)}</Row>
    </View>}
    <Field label="Step note" placeholder="Optional" value={draft.note} multiline maxLength={2000} onChange={note => update({ note })} />
    <Label icon="recipes">Recipe</Label>
    <Row>{[{ id: undefined, name: 'No recipe' }, ...recipes].map(recipe => <Chip key={recipe.id ?? 'none'} label={recipe.name}
      selected={recipe.id === draft.recipeId} onPress={() => update({ recipeId: recipe.id })} />)}</Row>
    {recipes.length === 0 && <Copy small muted>Save a personal recipe in Recipes to attach it here.</Copy>}
    <Toggle label="Timer" icon="clock" hint="Repeat on-time and rest-time. The last rep has no rest." value={draft.timed}
      onChange={timed => update({ timed })} />
    {!draft.timed && current?.leaveOn && <Copy small muted>
      {`Runs for ${current.name}'s leave-on time, ${clock(current.leaveOn)}. Turn on Timer to set your own.`}</Copy>}
    {draft.timed && <Reveal style={{ gap: 12 }}>
      <Field label="Reps" value={draft.reps} maxLength={2} onChange={value => update({ reps: value })} />
      <Row style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 130 }}><Field label="On-time (m:ss)" value={draft.on} maxLength={5} onChange={on => update({ on })} /></View>
        {reps > 1 && <View style={{ flex: 1, minWidth: 130 }}>
          <Field label="Rest-time (m:ss)" value={draft.rest} maxLength={5} onChange={value => update({ rest: value })} /></View>}
      </Row>
    </Reveal>}
    {error && <Notice>{error.text}</Notice>}
    {error?.existing && <Button label="Use existing step" icon="check" onPress={() => error.existing && use(error.existing.id)} />}
    <Button primary="save" label="Save step" block disabled={saving} onPress={submit} />
  </>;
}

function StepSummary({ step, recipe }: { step: Step; recipe?: Recipe }) {
  const timer = stepTimer(step, recipe);
  return <Row>
    {recipe && <Pill tone={recipeKind(recipe) === 'personal' ? 'personal' : 'reviewed'} icon="recipes" label={recipe.name} />}
    {timer && <Pill tone="planned" icon="clock" label={timerLabel(timer)} />}
    {!!step.note && <Pill tone="skipped" icon="edit" label="Note" />}
  </Row>;
}

function StartNode({ routine, disabled, onPress, add }: { routine: Routine; disabled: boolean; onPress: () => void; add: () => void }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.96);
  return <Animated.View style={{ transform: [{ scale }], alignSelf: 'center' }}>
    <PullNode {...events} add={add} accessibilityRole="button" accessibilityLabel={`Start: ${routine.name}`}  accessibilityHint="Opens routine settings"
      disabled={disabled} onPress={onPress} style={[s.start, { backgroundColor: t.ink, boxShadow: t.shadow }]}>
      <View style={[s.startDot, { backgroundColor: t.gold }]}><Icon name="routines" size={18} color={t.deep} strokeWidth={1.8} /></View>
      <View style={{ flexShrink: 1 }}>
        <Text style={[s.startLabel, { color: tint(t.onInk, 0.75) }]}>START</Text>
        <Text style={[s.startTitle, { color: t.onInk }]}>{scheduleLabel(routine)}</Text>
      </View>
      <Icon name="edit" size={16} color={t.onInk} />
    </PullNode>
  </Animated.View>;
}

// Springs in from a small seed when `grow` is set; otherwise shown at rest.
function useGrow(grow?: number) {
  const motion = useMotionEnabled();
  const [value] = useState(() => new Animated.Value(grow && motion ? 0 : 1));
  useEffect(() => {
    if (!grow || !motion) return;
    const animation = Animated.spring(value, { toValue: 1, stiffness: 260, damping: 16, mass: 0.8, useNativeDriver: driver, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [grow, motion, value]);
  return value;
}

function StepNode({ position, step, recipe, grow, disabled, hold, add }: {
  position: number; step?: Step; recipe?: Recipe; grow?: number; disabled: boolean; hold: () => void; add: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.96);
  const pop = useGrow(grow);
  const [hint, setHint] = useState(false);
  const name = step?.name ?? 'Missing step';
  return <Animated.View style={{ width: '100%', transform: [{ scale: Animated.multiply(scale, pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] })) }],
    opacity: pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 1] }) }}>
    <PullNode {...events} add={add} accessibilityRole="button" accessibilityLabel={`Step ${position}: ${name}`}
      accessibilityHint="Hold to edit, move or remove" accessibilityActions={[{ name: 'longpress', label: 'Edit, move or remove' }]}
      onAccessibilityAction={() => hold()} disabled={disabled} delayLongPress={350}
      onLongPress={() => { void Haptics.selectionAsync().catch(() => {}); hold(); }} onPress={() => setHint(!hint)}
      style={({ pressed }) => [s.node, { backgroundColor: pressed ? tint(t.sky, 0.14) : t.surface, boxShadow: t.shadow, borderColor: t.dark ? t.line : 'transparent' }]}>
      <View style={[s.number, { backgroundColor: tint(t.accent, t.wash) }]}><Text style={[s.numberText, { color: t.ink }]}>{String(position).padStart(2, '0')}</Text></View>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={[s.nodeTitle, { color: t.ink }]}>{name}</Text>
        {step && <StepSummary step={step} recipe={recipe} />}
        {hint && <Copy small muted>{step?.note || 'Hold to edit, move or remove.'}</Copy>}
      </View>
    </PullNode>
  </Animated.View>;
}

// Arrow between nodes. A pressable edge inserts a step at that point; the tail leads to the append button.
function Edge({ label, onPress, disabled, grow, tail }: { label?: string; onPress?: () => void; disabled?: boolean; grow?: number; tail?: boolean }) {
  const t = usePalette();
  const draw = useGrow(grow);
  const { scale, ...events } = usePressMotion(0.9);
  const arrow = <Animated.View aria-hidden style={{ transformOrigin: 'top', transform: [{ scaleY: draw }] }}>
    <Svg width={24} height={tail ? 28 : 48} viewBox={`0 0 24 ${tail ? 28 : 48}`} fill="none" stroke={tail ? t.border : t.ink} strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" strokeDasharray={tail ? '3 5' : undefined}>
      <Path d={tail ? 'M12 2v24' : 'M12 2v42M7 38l5 6 5-6'} />
    </Svg>
  </Animated.View>;
  if (tail || !onPress) return <View style={s.edge}>{arrow}</View>;
  return <Pressable {...events} accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={{ left: 40, right: 40 }}
    style={s.edge}>
    {arrow}
    <Animated.View aria-hidden style={[s.insert, { backgroundColor: t.canvas, borderColor: t.border, transform: [{ scale }] }]}>
      <Icon name="plus" size={12} strokeWidth={2.2} />
    </Animated.View>
  </Pressable>;
}

// Placeholder for the next node in the chain. Tapping it appends a step; pulling the node above does the same.
function AddNode({ position, disabled, onPress }: { position: number; disabled: boolean; onPress: () => void }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion();
  return <Animated.View style={{ width: '100%', transform: [{ scale }] }}>
    <Pressable {...events} accessibilityRole="button" accessibilityLabel="Add step" accessibilityHint={`Adds step ${position} at the end`}
      disabled={disabled} onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.node, s.add, (pressed || hovered)
        ? { borderColor: t.ink, backgroundColor: tint(t.sky, t.dark ? 0.2 : 0.16) } : { borderColor: t.border, backgroundColor: 'transparent' },
        disabled && { opacity: 0.4 }]}>
      <View style={[s.number, { backgroundColor: t.ink }]}><Icon name="plus" size={18} color={t.onInk} strokeWidth={2.2} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.nodeTitle, { color: t.ink }]}>Add step</Text>
        <Text style={[s.addHint, { color: t.muted }]}>{position === 1 ? 'Or pull down on Start' : 'Or pull down on the step above'}</Text>
      </View>
      <Text aria-hidden style={[s.numberText, { color: t.muted }]}>{String(position).padStart(2, '0')}</Text>
    </Pressable>
  </Animated.View>;
}

const pullThreshold = 48;
function PullNode({ add, disabled, onPress, onLongPress, children, ...props }: Omit<PressableProps, 'children'> & { add: () => void; children: ReactNode }) {
  const t = usePalette();
  const setScroll = usePageScroll();
  const motion = useMotionEnabled();
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const [armed, setArmed] = useState(false);
  const [pull] = useState(() => new Animated.Value(0));
  useEffect(() => () => { if (start.current) setScroll(true); }, [setScroll]);
  useEffect(() => { if (armed) void Haptics.selectionAsync().catch(() => {}); }, [armed]);

  function reset() {
    start.current = null;
    setScroll(true);
    setArmed(false);
    pull.setValue(0);
  }
  function begin(x: number, y: number) {
    if (disabled) return;
    dragged.current = false;
    start.current = { x, y };
    if (Platform.OS !== 'web') setScroll(false);
  }
  function measure(x: number, y: number) {
    if (!start.current) return false;
    const dx = Math.abs(x - start.current.x), dy = y - start.current.y;
    if (Math.max(dx, Math.abs(dy)) > 8) dragged.current = true;
    if (dy < -8 || (dx > 8 && dx > Math.abs(dy))) { reset(); return false; }
    if (motion) pull.setValue(Math.min(1, Math.max(0, dy / pullThreshold)) * 8);
    return dy >= pullThreshold && dy > dx;
  }
  function end(x: number, y: number) {
    const insert = measure(x, y);
    reset();
    if (insert && !disabled) add();
  }
  function cancel() { dragged.current = true; reset(); }
  const gesture: PressableProps = Platform.OS === 'web' ? {
    onPointerDown: e => {
      const p = e.nativeEvent;
      if (!p.isPrimary) { cancel(); return; }
      if (p.button !== 0) return;
      if (typeof e.currentTarget === 'object' && 'setPointerCapture' in e.currentTarget) e.currentTarget.setPointerCapture(p.pointerId);
      begin(p.clientX, p.clientY);
    },
    onPointerMove: ({ nativeEvent: p }) => { if (start.current) setArmed(measure(p.clientX, p.clientY)); },
    onPointerUp: ({ nativeEvent: p }) => end(p.clientX, p.clientY), onPointerCancel: cancel,
  } : {
    onTouchStart: ({ nativeEvent: p }) => p.touches.length === 1 ? begin(p.pageX, p.pageY) : cancel(),
    onTouchMove: ({ nativeEvent: p }) => setArmed(measure(p.pageX, p.pageY)),
    onTouchEnd: ({ nativeEvent: p }) => end(p.pageX, p.pageY), onTouchCancel: cancel,
  };
  return <View style={Platform.OS === 'web' && ({ touchAction: 'pan-down pinch-zoom', userSelect: 'none' } as object)}>
    <Pressable {...props} {...gesture} disabled={disabled} onLongPress={onLongPress && (e => {
      if (!dragged.current) { reset(); onLongPress(e); }
    })} onPress={e => {
      if (!dragged.current || (e?.nativeEvent && 'detail' in e.nativeEvent && !e.nativeEvent.detail)) onPress?.(e);
    }}>{children}</Pressable>
    <Animated.View aria-hidden pointerEvents="none" style={[s.pullCue, { transform: [{ translateY: pull }] }]}>
      {armed ? <Text style={[s.release, { color: t.onInk, backgroundColor: t.ink }]}>Release to add</Text>
        : <View style={[s.grip, { backgroundColor: t.border }]} />}
    </Animated.View>
  </View>;
}

const s = StyleSheet.create({
  canvas: { alignItems: 'center', paddingVertical: 8 },
  link: { width: '100%', alignItems: 'center' },
  start: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 12, paddingRight: 18, borderRadius: radius.pill, maxWidth: 340 },
  startDot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  startLabel: { fontSize: 11, letterSpacing: 1.6, fontWeight: '700' },
  startTitle: { fontSize: 15, fontWeight: '600' },
  node: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.card, borderWidth: 1, minHeight: 72 },
  number: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  nodeTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  edge: { alignItems: 'center', justifyContent: 'center', minWidth: 48 },
  insert: { position: 'absolute', width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  add: { borderWidth: 1.5, borderStyle: 'dashed' },
  addHint: { fontSize: 13, lineHeight: 18 },
  pullCue: { position: 'absolute', alignSelf: 'center', bottom: 4 },
  grip: { width: 20, height: 3, borderRadius: 2, opacity: 0.65 },
  release: { fontSize: 12, lineHeight: 16, fontWeight: '600', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 11 },
  days: { flexDirection: 'row', gap: 6 },
});
