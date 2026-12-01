import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { driver, exit, settle, useMotionEnabled } from '@/motion';
import { colors, tint, usePalette } from '@/theme';
import { Icon, usePageScroll, type PressState } from '@/ui';

import {
  circle,
  dropSlot,
  gap,
  insertItem,
  moveItem,
  nearestSlot,
  node,
  nudgeMinutes,
  plural,
  slot,
  slotCount,
  slotOf,
  suggestions,
  totalMinutes,
  type Drag,
} from '../chain';
import { stepId, type Step } from '../store';
import { CardHeader, PillText, SummaryPill } from './CardHeader';
import { StepNode, useFadeTo, useSlotY } from './StepNode';
import { ChipFace, chipHeight, StepTray, type Suggestion } from './StepTray';

type Box = { x: number; y: number };
type Leaving = { step: Step; index: number; at: number; count: number };

// Edits a routine's steps as a chain of beads: drag a bead to reorder, tap a connector's + to insert between two
// steps, type at the end to append, or drag a suggestion into any gap.
export function StepChain({
  steps,
  onChange,
}: {
  steps: Step[];
  onChange: (steps: Step[]) => void;
}) {
  const t = usePalette();
  const motion = useMotionEnabled();
  // Page scrolling pauses while a finger drags, so the drag doesn't scroll the page instead.
  const setPageScroll = usePageScroll();
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const setDrag = (next: Drag | null) => {
    dragRef.current = next;
    setDragState(next);
  };
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [focusId, setFocusId] = useState<string>();
  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const [removed, setRemoved] = useState<{ step: Step; index: number }>();
  // Steps already there when the editor opens rise in one after another; later ones pop in where they land.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), 900);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(undefined), 5000);
    return () => clearTimeout(timer);
  }, [removed]);

  const latest = useRef(steps);
  useEffect(() => {
    latest.current = steps;
  });

  const add = (step: Step, index: number, focus = false) => {
    setFresh(prev => new Set(prev).add(step.id));
    if (focus) setFocusId(step.id);
    onChange(insertItem(latest.current, index, step));
  };
  const update = (index: number, change: Partial<Step>) =>
    onChange(latest.current.map((step, i) => (i === index ? { ...step, ...change } : step)));
  // By id: a blur can arrive after its step has already gone.
  const remove = (id: string, undoable = true) => {
    const index = latest.current.findIndex(step => step.id === id);
    const step = latest.current[index];
    if (!step) return;
    setLeaving(prev => [
      ...prev,
      { step, index, at: slotOf(index, dragRef.current), count: latest.current.length },
    ]);
    if (undoable && step.name.trim()) setRemoved({ step, index });
    onChange(latest.current.filter(item => item.id !== step.id));
  };
  const undo = () => {
    if (!removed) return;
    add(removed.step, Math.min(removed.index, latest.current.length));
    setRemoved(undefined);
  };

  // Reordering an existing step.
  const hold = (index: number) => {
    setPageScroll(false);
    setDrag({ kind: 'move', from: index, to: index });
  };
  const holdMove = (top: number) => {
    const d = dragRef.current;
    if (d?.kind !== 'move') return;
    const to = nearestSlot(top, latest.current.length);
    if (to !== d.to) setDrag({ ...d, to });
  };
  const drop = () => {
    const d = dragRef.current;
    setPageScroll(true);
    setDrag(null);
    if (d?.kind === 'move' && d.from !== d.to) onChange(moveItem(latest.current, d.from, d.to));
  };

  // Dragging a suggestion in. The ghost chip floats over the whole editor, in its coordinates.
  const root = useRef<ComponentRef<typeof View>>(null);
  const chain = useRef<ComponentRef<typeof View>>(null);
  const origin = useRef<{ root: Box; chain: Box; start: Box }>({
    root: { x: 0, y: 0 },
    chain: { x: 0, y: 0 },
    start: { x: 0, y: 0 },
  });
  const [ghost, setGhost] = useState<Suggestion>();
  const [ghostXY] = useState(() => new Animated.ValueXY());
  const [ghostLift] = useState(() => new Animated.Value(0));
  const grab = { x: 28, y: chipHeight / 2 };
  const ghostAt = (x: number, y: number) => ({
    x: x - origin.current.root.x - grab.x,
    y: y - origin.current.root.y - grab.y,
  });
  const lift = (item: Suggestion, x: number, y: number) => {
    setPageScroll(false);
    root.current?.measureInWindow((rx, ry) => {
      origin.current.root = { x: rx, y: ry };
    });
    chain.current?.measureInWindow((cx, cy) => {
      origin.current.chain = { x: cx, y: cy };
    });
    origin.current.start = { x, y };
    ghostXY.setValue(ghostAt(x, y));
    ghostLift.setValue(motion ? 0 : 1);
    if (motion) {
      Animated.spring(ghostLift, {
        toValue: 1,
        stiffness: 380,
        damping: 22,
        useNativeDriver: driver,
        isInteraction: false,
      }).start();
    }
    setGhost(item);
    setDrag({ kind: 'new', to: null });
  };
  const liftMove = (x: number, y: number) => {
    ghostXY.setValue(ghostAt(x, y));
    const to = dropSlot(y - origin.current.chain.y, latest.current.length);
    const d = dragRef.current;
    if (d?.kind === 'new' && d.to !== to) setDrag({ kind: 'new', to });
  };
  const liftDrop = () => {
    const d = dragRef.current;
    const item = ghost;
    setPageScroll(true);
    setDrag(null);
    const landed = d?.kind === 'new' && d.to !== null && item;
    if (landed) add({ id: stepId(), name: item.name, minutes: item.minutes }, d.to!);
    const target = landed
      ? {
          x: origin.current.chain.x - origin.current.root.x + circle + 6,
          y:
            origin.current.chain.y - origin.current.root.y + d.to! * slot + (node - chipHeight) / 2,
        }
      : ghostAt(origin.current.start.x, origin.current.start.y);
    if (!motion) {
      setGhost(undefined);
      return;
    }
    Animated.parallel([
      Animated.timing(ghostXY, {
        toValue: target,
        duration: landed ? 220 : 280,
        easing: settle,
        useNativeDriver: driver,
        isInteraction: false,
      }),
      Animated.timing(ghostLift, {
        toValue: 0,
        duration: landed ? 200 : 280,
        easing: exit,
        useNativeDriver: driver,
        isInteraction: false,
      }),
    ]).start(() => setGhost(undefined));
  };

  const used = new Set(steps.map(step => step.name.trim().toLowerCase()));
  const offered = suggestions.filter(item => !used.has(item.name.toLowerCase()));
  const slots = slotCount(steps.length, drag);
  const height = useSpringTo((slots - 1) * slot + node);
  const busy = drag !== null;
  const total = totalMinutes(steps);

  return (
    <View ref={root} style={s.root}>
      <CardHeader glyph="stopwatch" title="Steps" detail="Each one has its own timer.">
        {steps.length > 0 && (
          <SummaryPill label={`${plural(steps.length, 'step')}, ${total} minutes in all`}>
            <Icon name="clock" size={14} color={t.accentText} />
            <PillText>{total} min</PillText>
          </SummaryPill>
        )}
      </CardHeader>

      <Animated.View style={{ height }}>
        <View ref={chain} style={StyleSheet.absoluteFill} pointerEvents="none" />
        <Spine slots={slots} color={tint(t.ink, 0.13)} />
        {drag?.kind === 'new' && <DropSpot at={drag.to} name={ghost?.name} />}
        {leaving.map(item => (
          <StepNode
            key={`leaving-${item.step.id}`}
            step={item.step}
            index={item.index}
            at={item.at}
            count={item.count}
            leaving
            onGone={() => setLeaving(prev => prev.filter(l => l.step.id !== item.step.id))}
          />
        ))}
        {steps.map((step, i) => (
          <StepNode
            key={step.id}
            step={step}
            index={i}
            at={slotOf(i, drag)}
            count={steps.length}
            held={drag?.kind === 'move' && drag.from === i}
            busy={busy}
            enter={fresh.has(step.id) ? 'pop' : settled ? false : 80 + i * 45}
            autoFocus={focusId === step.id}
            onRename={name => update(i, { name })}
            onMinutes={direction => update(i, { minutes: nudgeMinutes(step.minutes, direction) })}
            onSetMinutes={minutes => update(i, { minutes })}
            onRemove={() => remove(step.id)}
            onBlurEmpty={() => remove(step.id, false)}
            onInsertAfter={() => add({ id: stepId(), name: '', minutes: 2 }, i + 1, true)}
            onShift={direction => onChange(moveItem(steps, i, i + direction))}
            onHold={() => hold(i)}
            onHoldMove={holdMove}
            onDrop={drop}
          />
        ))}
        <AddNode
          at={slots - 1}
          first={steps.length === 0}
          onAdd={name => add({ id: stepId(), name, minutes: 2 }, latest.current.length)}
        />
      </Animated.View>

      {removed && <UndoBar name={removed.step.name} onUndo={undo} />}

      <StepTray
        items={offered}
        lifted={ghost?.name}
        onAdd={item =>
          add({ id: stepId(), name: item.name, minutes: item.minutes }, latest.current.length)
        }
        onLift={lift}
        onLiftMove={liftMove}
        onLiftDrop={liftDrop}
      />

      {ghost && (
        <Animated.View
          pointerEvents="none"
          style={[
            s.ghost,
            {
              opacity: ghostLift.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
              transform: [
                ...ghostXY.getTranslateTransform(),
                { scale: ghostLift.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.06] }) },
                {
                  rotate: ghostLift.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '-2deg'],
                  }),
                },
              ],
            },
          ]}
        >
          <ChipFace item={ghost} />
        </Animated.View>
      )}
    </View>
  );
}

// A JS-driven spring for layout values such as the chain's height.
function useSpringTo(target: number) {
  const motion = useMotionEnabled();
  const [v] = useState(() => new Animated.Value(target));
  useEffect(() => {
    if (!motion) {
      v.setValue(target);
      return;
    }
    const spring = Animated.spring(v, {
      toValue: target,
      stiffness: 320,
      damping: 32,
      useNativeDriver: false,
      isInteraction: false,
    });
    spring.start();
    return () => spring.stop();
  }, [target, motion, v]);
  return v;
}

// The thread the beads hang on, from the first bead to the "Add a step" bead.
function Spine({ slots, color }: { slots: number; color: string }) {
  const height = useSpringTo(Math.max(0, (slots - 1) * slot));
  return <Animated.View style={[s.spine, { height, backgroundColor: color }]} />;
}

// Where a dragged suggestion will land: an open gap with a dashed bead.
function DropSpot({ at, name }: { at: number | null; name?: string }) {
  const t = usePalette();
  const y = useSlotY(at ?? 0);
  const fade = useFadeTo(at === null ? 0 : 1);
  return (
    <Animated.View
      pointerEvents="none"
      style={[s.drop, { opacity: fade, transform: [{ translateY: y }] }]}
    >
      <View style={[s.dashed, { borderColor: t.accent, backgroundColor: tint(t.accent, 0.08) }]}>
        <Icon name="plus" size={18} color={t.accent} />
      </View>
      <Text style={[s.dropText, { color: t.accentText }]} numberOfLines={1}>
        {name ? `Drop ${name} here` : 'Drop here'}
      </Text>
    </Animated.View>
  );
}

// The open bead at the end of the chain: type a step and press Return to keep adding.
function AddNode({
  at,
  first,
  onAdd,
}: {
  at: number;
  first: boolean;
  onAdd: (name: string) => void;
}) {
  const t = usePalette();
  const y = useSlotY(at);
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const submit = () => {
    const name = text.trim();
    if (!name) return;
    onAdd(name);
    setText('');
  };
  const ready = text.trim().length > 0;
  const send = useFadeTo(ready ? 1 : 0);
  return (
    <Animated.View style={[s.add, { transform: [{ translateY: y }] }]}>
      <View
        style={[
          s.dashed,
          {
            borderColor: focused ? t.ink : tint(t.ink, 0.3),
            backgroundColor: focused ? tint(t.sky, 0.14) : t.surface,
          },
        ]}
      >
        <Icon name="plus" size={18} color={focused ? t.ink : t.muted} />
      </View>
      <TextInput
        accessibilityLabel="New step"
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        submitBehavior="submit"
        returnKeyType="next"
        maxLength={60}
        placeholder={first ? 'Add your first step' : 'Add a step'}
        placeholderTextColor={t.muted}
        selectionColor={colors['sky-blue']}
        keyboardAppearance={t.dark ? 'dark' : 'light'}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          s.addInput,
          { color: t.ink, borderBottomColor: focused ? t.sky : tint(t.ink, 0.12) },
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
        ]}
      />
      <Animated.View
        pointerEvents={ready ? 'auto' : 'none'}
        style={{
          opacity: send,
          transform: [{ scale: send.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add step"
          accessibilityState={{ disabled: !ready }}
          onPress={submit}
          style={({ pressed }: PressState) => [
            s.send,
            { backgroundColor: t.ink, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Icon name="check" size={18} strokeWidth={2.4} color={t.onInk} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

function UndoBar({ name, onUndo }: { name: string; onUndo: () => void }) {
  const t = usePalette();
  const motion = useMotionEnabled();
  const [v] = useState(() => new Animated.Value(motion ? 0 : 1));
  useEffect(() => {
    if (!motion) return;
    const into = Animated.timing(v, {
      toValue: 1,
      duration: 260,
      easing: settle,
      useNativeDriver: driver,
      isInteraction: false,
    });
    into.start();
    return () => into.stop();
  }, [motion, v]);
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        s.undo,
        {
          backgroundColor: t.ink,
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
        },
      ]}
    >
      <Text style={[s.undoText, { color: t.onInk }]} numberOfLines={1}>
        Removed “{name}”
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Undo removing ${name}`}
        onPress={onUndo}
        hitSlop={8}
        style={({ pressed }: PressState) => [s.undoButton, pressed && { opacity: 0.7 }]}
      >
        <Text style={[s.undoAction, { color: t.gold }]}>Undo</Text>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { gap: 22 },
  spine: { position: 'absolute', left: circle / 2 - 1, top: node / 2, width: 2, borderRadius: 1 },
  drop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: node,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dropText: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  dashed: {
    width: circle,
    height: circle,
    borderRadius: circle / 2,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  add: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: node,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  addInput: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    height: 40,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderBottomWidth: 1.5,
  },
  send: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  ghost: { position: 'absolute', left: 0, top: 0, zIndex: 50 },
  undo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingLeft: 16,
    paddingRight: 8,
    height: 44,
    borderRadius: 22,
    marginTop: -gap / 2,
  },
  undoText: { fontSize: 14, fontWeight: '600', flexShrink: 1 },
  undoButton: { paddingHorizontal: 12, height: 32, justifyContent: 'center' },
  undoAction: { fontSize: 14, fontWeight: '700' },
});
