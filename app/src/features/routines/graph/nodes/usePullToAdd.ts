import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, type GestureResponderEvent, type PressableProps } from 'react-native';

import { useMotionEnabled } from '@/motion';
import { haptics } from '@/services/haptics';
import { usePageScroll } from '@/ui';

// How far a node must be pulled down to add a step below it, and the slop before a touch counts as a drag.
const pullThreshold = 48;
const slop = 8;
// How far the grip follows the finger.
const cueTravel = 8;

// Pull a node down and release to add the next step. Turning sideways or back up cancels; so does a second finger.
// While a finger is down on a phone the page stops scrolling, so the pull isn't taken as a scroll.
// Returns the gesture handlers, press and long-press wrappers that ignore drags, and the cue's state.
export function usePullToAdd({
  add,
  disabled,
  onPress,
  onLongPress,
}: {
  add: () => void;
  disabled?: boolean | null;
  onPress?: PressableProps['onPress'];
  onLongPress?: PressableProps['onLongPress'];
}) {
  const setScroll = usePageScroll();
  const motion = useMotionEnabled();
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const [armed, setArmed] = useState(false);
  const [pull] = useState(() => new Animated.Value(0));
  useEffect(
    () => () => {
      if (start.current) setScroll(true);
    },
    [setScroll],
  );
  useEffect(() => {
    if (armed) haptics.selection();
  }, [armed]);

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
  // True once the pull is far enough to add on release.
  function measure(x: number, y: number) {
    if (!start.current) return false;
    const dx = Math.abs(x - start.current.x);
    const dy = y - start.current.y;
    if (Math.max(dx, Math.abs(dy)) > slop) dragged.current = true;
    if (dy < -slop || (dx > slop && dx > Math.abs(dy))) {
      reset();
      return false;
    }
    if (motion) pull.setValue(Math.min(1, Math.max(0, dy / pullThreshold)) * cueTravel);
    return dy >= pullThreshold && dy > dx;
  }
  function end(x: number, y: number) {
    const insert = measure(x, y);
    reset();
    if (insert && !disabled) add();
  }
  function cancel() {
    dragged.current = true;
    reset();
  }

  const gesture: PressableProps =
    Platform.OS === 'web'
      ? {
          onPointerDown: e => {
            const p = e.nativeEvent;
            if (!p.isPrimary) {
              cancel();
              return;
            }
            if (p.button !== 0) return;
            if (typeof e.currentTarget === 'object' && 'setPointerCapture' in e.currentTarget) {
              e.currentTarget.setPointerCapture(p.pointerId);
            }
            begin(p.clientX, p.clientY);
          },
          onPointerMove: ({ nativeEvent: p }) => {
            if (start.current) setArmed(measure(p.clientX, p.clientY));
          },
          onPointerUp: ({ nativeEvent: p }) => end(p.clientX, p.clientY),
          onPointerCancel: cancel,
        }
      : {
          onTouchStart: ({ nativeEvent: p }) =>
            p.touches.length === 1 ? begin(p.pageX, p.pageY) : cancel(),
          onTouchMove: ({ nativeEvent: p }) => setArmed(measure(p.pageX, p.pageY)),
          onTouchEnd: ({ nativeEvent: p }) => end(p.pageX, p.pageY),
          onTouchCancel: cancel,
        };

  return {
    gesture,
    armed,
    pull,
    onLongPress:
      onLongPress &&
      ((e: GestureResponderEvent) => {
        if (!dragged.current) {
          reset();
          onLongPress(e);
        }
      }),
    // A click from the keyboard (web `detail` 0) always counts, even right after a drag.
    onPress: (e: GestureResponderEvent) => {
      if (
        !dragged.current ||
        (e?.nativeEvent && 'detail' in e.nativeEvent && !e.nativeEvent.detail)
      )
        onPress?.(e);
    },
  };
}
