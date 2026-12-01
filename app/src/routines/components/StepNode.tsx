import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type AccessibilityActionEvent,
} from 'react-native';

import { driver, exit, settle, useMotionEnabled } from '@/motion';
import { colors, tint, usePalette } from '@/theme';
import { Glyph, Icon, type PressState } from '@/ui';

import { circle, clampMinutes, gap, node, slot } from '../chain';
import { stepGlyph } from '../glyphs';
import type { Step } from '../store';
import { usePan } from './usePan';

// Follows a slot with a soft spring, so neighbours glide aside while a step is dragged or inserted.
// While `held`, the caller moves the value itself.
export function useSlotY(index: number, held = false) {
  const motion = useMotionEnabled();
  const [y] = useState(() => new Animated.Value(index * slot));
  useEffect(() => {
    if (held) return;
    if (!motion) {
      y.setValue(index * slot);
      return;
    }
    const spring = Animated.spring(y, {
      toValue: index * slot,
      stiffness: 320,
      damping: 30,
      mass: 0.9,
      useNativeDriver: driver,
      isInteraction: false,
    });
    spring.start();
    return () => spring.stop();
  }, [index, held, motion, y]);
  return y;
}

// How a node arrives: springing out of the chain (`pop`), rising in after a delay (first paint), or already there.
export type NodeEnter = 'pop' | number | false;

function useArrival(enter: NodeEnter, leaving: boolean, onGone?: () => void) {
  const motion = useMotionEnabled();
  const [v] = useState(() => new Animated.Value(enter !== false && motion ? 0 : 1));
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });
  useEffect(() => {
    if (leaving) {
      if (!motion) {
        gone.current?.();
        return;
      }
      const out = Animated.timing(v, {
        toValue: 0,
        duration: 200,
        easing: exit,
        useNativeDriver: driver,
        isInteraction: false,
      });
      out.start(() => gone.current?.());
      return () => out.stop();
    }
    if (enter === false || !motion) return;
    const into =
      enter === 'pop'
        ? Animated.spring(v, {
            toValue: 1,
            stiffness: 280,
            damping: 18,
            mass: 0.8,
            useNativeDriver: driver,
            isInteraction: false,
          })
        : Animated.timing(v, {
            toValue: 1,
            delay: enter,
            duration: 360,
            easing: settle,
            useNativeDriver: driver,
            isInteraction: false,
          });
    into.start();
    return () => into.stop();
    // Arrival plays once, on mount; only leaving restarts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);
  return v;
}

export type StepNodeProps = {
  step: Step;
  index: number;
  // Where it shows now, which differs from `index` while another step is dragged past it.
  at: number;
  count: number;
  held?: boolean;
  // Some drag is under way: connectors hide so the gaps read as drop targets.
  busy?: boolean;
  enter?: NodeEnter;
  autoFocus?: boolean;
  leaving?: boolean;
  onGone?: () => void;
  onRename?: (name: string) => void;
  onMinutes?: (direction: 1 | -1) => void;
  onSetMinutes?: (minutes: number) => void;
  onRemove?: () => void;
  onBlurEmpty?: () => void;
  onInsertAfter?: () => void;
  onShift?: (direction: 1 | -1) => void;
  onHold?: () => void;
  onHoldMove?: (top: number) => void;
  onDrop?: () => void;
};

// One step in the chain: a numbered bead you drag to reorder, its name and minutes, and a + on the connector below.
export function StepNode(props: StepNodeProps) {
  const { step, index, at, count, held = false, busy, enter = false, leaving = false } = props;
  const t = usePalette();
  const motion = useMotionEnabled();
  const y = useSlotY(at, held || leaving);
  const arrival = useArrival(enter, leaving, props.onGone);
  const [lift] = useState(() => new Animated.Value(0));
  const [focused, setFocused] = useState(false);

  const start = useRef(0);
  const pan = usePan({
    onPanResponderGrant: () => {
      start.current = at * slot;
      props.onHold?.();
    },
    onPanResponderMove: (_, g) => {
      const top = Math.max(-gap, start.current + g.dy);
      y.setValue(top);
      props.onHoldMove?.(top);
    },
    onPanResponderRelease: () => props.onDrop?.(),
    onPanResponderTerminate: () => props.onDrop?.(),
  });

  useEffect(() => {
    if (!motion) {
      lift.setValue(held ? 1 : 0);
      return;
    }
    const spring = Animated.spring(lift, {
      toValue: held ? 1 : 0,
      stiffness: 420,
      damping: 26,
      useNativeDriver: driver,
      isInteraction: false,
    });
    spring.start();
    return () => spring.stop();
  }, [held, motion, lift]);

  const label = step.name.trim() || 'New step';
  const actions = [
    ...(index > 0 ? [{ name: 'moveUp', label: 'Move up' }] : []),
    ...(index < count - 1 ? [{ name: 'moveDown', label: 'Move down' }] : []),
    { name: 'delete', label: 'Remove' },
  ];
  const onAction = (e: AccessibilityActionEvent) => {
    const name = e.nativeEvent.actionName;
    if (name === 'moveUp') props.onShift?.(-1);
    else if (name === 'moveDown') props.onShift?.(1);
    else if (name === 'delete') props.onRemove?.();
  };

  const scale = Animated.multiply(
    arrival.interpolate({
      inputRange: [0, 1],
      outputRange: [enter === 'pop' || leaving ? 0.55 : 1, 1],
    }),
    lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }),
  );
  const rise =
    typeof enter === 'number'
      ? arrival.interpolate({ inputRange: [0, 1], outputRange: [10, 0] })
      : 0;

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'box-none'}
      aria-hidden={leaving}
      style={[s.place, { zIndex: held ? 20 : 1, transform: [{ translateY: y }] }]}
    >
      <Animated.View
        style={[
          s.row,
          held && { backgroundColor: t.surface, boxShadow: t.lift },
          { opacity: arrival, transform: [{ translateY: rise }, { scale }] },
        ]}
      >
        <View
          {...pan}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`Step ${index + 1}: ${label}`}
          accessibilityHint="Drag to reorder"
          accessibilityActions={actions}
          onAccessibilityAction={onAction}
          style={[
            s.bead,
            held
              ? { backgroundColor: t.ink, borderColor: t.ink }
              : { backgroundColor: t.surface, borderColor: tint(t.ink, 0.14) },
            webGrab(held),
          ]}
        >
          {held ? (
            <Icon name="grip" size={18} color={t.onInk} />
          ) : (
            <>
              <Glyph name={stepGlyph(step.name)} size={30} />
              <View style={[s.number, { backgroundColor: t.gold, borderColor: t.surface }]}>
                <Text style={[s.numberText, { color: colors['deep-indigo'] }]}>{at + 1}</Text>
              </View>
            </>
          )}
        </View>
        <View style={s.body}>
          <TextInput
            accessibilityLabel={`Step ${index + 1} name`}
            value={step.name}
            onChangeText={props.onRename}
            placeholder="Name this step"
            placeholderTextColor={t.muted}
            autoFocus={props.autoFocus}
            maxLength={60}
            returnKeyType="done"
            selectionColor={colors['sky-blue']}
            keyboardAppearance={t.dark ? 'dark' : 'light'}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              if (!step.name.trim()) props.onBlurEmpty?.();
            }}
            style={[
              s.name,
              { color: t.ink, borderBottomColor: focused ? t.sky : 'transparent' },
              Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
            ]}
          />
          <View style={[s.minutes, { backgroundColor: t.fill }]}>
            <Icon name="clock" size={13} color={t.muted} />
            <Nudge
              icon="minus"
              label={`Less time for ${label}`}
              onPress={() => props.onMinutes?.(-1)}
            />
            <MinutesInput
              minutes={step.minutes}
              label={label}
              onChange={minutes => props.onSetMinutes?.(minutes)}
            />
            <Nudge
              icon="plus"
              label={`More time for ${label}`}
              onPress={() => props.onMinutes?.(1)}
            />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${label}`}
          onPress={props.onRemove}
          hitSlop={8}
          style={({ pressed, hovered }: PressState) => [
            s.remove,
            (pressed || hovered) && { backgroundColor: tint(t.accent, 0.14) },
          ]}
        >
          {({ hovered }: PressState) => (
            <Icon name="close" size={16} color={hovered ? t.accentText : t.muted} />
          )}
        </Pressable>
      </Animated.View>
      {index < count - 1 && !leaving && (
        <Connector label={label} hidden={busy} onPress={props.onInsertAfter} />
      )}
    </Animated.View>
  );
}

// The + on the connector between two steps. Hovering on the web names what it does.
function Connector({
  label,
  hidden,
  onPress,
}: {
  label: string;
  hidden?: boolean;
  onPress?: () => void;
}) {
  const t = usePalette();
  const fade = useFadeTo(hidden ? 0 : 1);
  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      style={[s.connector, { opacity: fade }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Insert a step after ${label}`}
        onPress={onPress}
        hitSlop={{ top: 2, bottom: 2, left: 10, right: 10 }}
        style={s.connectorHit}
      >
        {({ pressed, hovered }: PressState) => (
          <>
            <View
              style={[
                s.plus,
                {
                  backgroundColor: pressed || hovered ? t.ink : t.surface,
                  borderColor: pressed || hovered ? t.ink : tint(t.ink, 0.22),
                  transform: [{ scale: hovered ? 1.15 : 1 }],
                },
              ]}
            >
              <Icon
                name="plus"
                size={12}
                strokeWidth={2.4}
                color={pressed || hovered ? t.onInk : t.muted}
              />
            </View>
            {hovered && <Text style={[s.insertText, { color: t.ink }]}>Insert step here</Text>}
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

// The step's timer in minutes: type a number, or use the nudges either side.
function MinutesInput({
  minutes,
  label,
  onChange,
}: {
  minutes: number;
  label: string;
  onChange: (minutes: number) => void;
}) {
  const t = usePalette();
  const [draft, setDraft] = useState<string>();
  const commit = () => {
    if (draft === undefined) return;
    const value = parseInt(draft, 10);
    if (!Number.isNaN(value)) onChange(clampMinutes(value));
    setDraft(undefined);
  };
  return (
    <View style={s.minutesBox}>
      <TextInput
        accessibilityLabel={`Timer for ${label}, in minutes`}
        value={draft ?? String(minutes)}
        onChangeText={text => setDraft(text.replace(/[^0-9]/g, ''))}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="number-pad"
        returnKeyType="done"
        maxLength={3}
        selectTextOnFocus
        selectionColor={colors['sky-blue']}
        keyboardAppearance={t.dark ? 'dark' : 'light'}
        style={[
          s.minutesInput,
          { color: t.ink, borderBottomColor: draft !== undefined ? t.sky : tint(t.ink, 0.18) },
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
        ]}
      />
      <Text style={[s.minutesText, { color: t.muted }]}>min</Text>
    </View>
  );
}

function Nudge({
  icon,
  label,
  onPress,
}: {
  icon: 'plus' | 'minus';
  label: string;
  onPress: () => void;
}) {
  const t = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      style={({ pressed, hovered }: PressState) => [
        s.nudge,
        { backgroundColor: pressed || hovered ? tint(t.sky, 0.22) : t.surface },
      ]}
    >
      <Icon name={icon} size={11} strokeWidth={2.6} color={t.ink} />
    </Pressable>
  );
}

export function useFadeTo(target: number) {
  const motion = useMotionEnabled();
  const [v] = useState(() => new Animated.Value(target));
  useEffect(() => {
    if (!motion) {
      v.setValue(target);
      return;
    }
    const fade = Animated.timing(v, {
      toValue: target,
      duration: 160,
      easing: settle,
      useNativeDriver: driver,
      isInteraction: false,
    });
    fade.start();
    return () => fade.stop();
  }, [target, motion, v]);
  return v;
}

// Grab cursors and no text selection while dragging with a mouse.
export const webGrab = (held: boolean) =>
  Platform.OS === 'web'
    ? ({ cursor: held ? 'grabbing' : 'grab', userSelect: 'none' } as object)
    : null;

const s = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, top: 0 },
  row: {
    height: node,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: -6,
    paddingHorizontal: 6,
    borderRadius: node / 2,
  },
  bead: {
    width: circle,
    height: circle,
    borderRadius: circle / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    position: 'absolute',
    top: -5,
    left: -5,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 11, lineHeight: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  body: { flex: 1, minWidth: 0, gap: 2 },
  name: {
    fontSize: 16,
    fontWeight: '600',
    height: 26,
    paddingVertical: 0,
    paddingHorizontal: 0,
    borderBottomWidth: 1.5,
  },
  minutes: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    height: 24,
    paddingLeft: 8,
    paddingRight: 2,
    borderRadius: 12,
  },
  minutesBox: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  minutesInput: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    width: 30,
    height: 20,
    paddingVertical: 0,
    paddingHorizontal: 2,
    textAlign: 'center',
    borderBottomWidth: 1.5,
  },
  minutesText: { fontSize: 13, fontWeight: '600' },
  nudge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginHorizontal: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connector: { position: 'absolute', top: node, left: 0, height: gap, justifyContent: 'center' },
  connectorHit: { flexDirection: 'row', alignItems: 'center', gap: 10, height: gap },
  plus: {
    marginLeft: circle / 2 - 11,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insertText: { fontSize: 13, fontWeight: '600' },
});
