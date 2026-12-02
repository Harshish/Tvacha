import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';

import { driver, settle } from './easing';
import { useMotionEnabled } from './MotionProvider';

// Press feedback: spring to `depth` and back, no overshoot.
export function usePressMotion(depth = 0.97) {
  const enabled = useMotionEnabled();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!enabled) scale.setValue(1);
    return () => scale.stopAnimation();
  }, [enabled, scale]);
  const spring = (toValue: number) => {
    if (!enabled) return;
    Animated.spring(scale, {
      toValue,
      stiffness: 340,
      damping: 30,
      mass: 0.7,
      overshootClamping: true,
      useNativeDriver: driver,
      isInteraction: false,
    }).start();
  };
  return { scale, onPressIn: () => spring(depth), onPressOut: () => spring(1) };
}

// Animates towards `target`. Sets it directly when motion is off.
// `mount: false` starts at the first target and only tweens later changes: use it for JS-driven values (SVG props)
// so they don't compete with a screen's own mount on the JS thread.
export function useTween(
  target: number,
  { duration = 520, delay = 0, native = driver, mount = true } = {},
) {
  const enabled = useMotionEnabled();
  const [value] = useState(() => new Animated.Value(enabled && mount ? 0 : target));
  useEffect(() => {
    if (!enabled) {
      value.setValue(target);
      return;
    }
    const animation = Animated.timing(value, {
      toValue: target,
      duration,
      delay,
      easing: settle,
      useNativeDriver: native,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [enabled, target, value, duration, delay, native]);
  return value;
}

// Small spring when `on` becomes true. Skipped on first render.
export function usePop(on: boolean) {
  const enabled = useMotionEnabled();
  const first = useRef(true);
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!enabled || !on) {
      scale.setValue(1);
      return;
    }
    scale.setValue(0.94);
    Animated.spring(scale, {
      toValue: 1,
      stiffness: 420,
      damping: 32,
      mass: 0.6,
      overshootClamping: true,
      useNativeDriver: driver,
      isInteraction: false,
    }).start();
  }, [on, enabled, scale]);
  return scale;
}

// Springs in from a small seed when `grow` is set (a fresh nonce each time); otherwise shown at rest.
export function useGrow(grow?: number) {
  const motion = useMotionEnabled();
  const [value] = useState(() => new Animated.Value(grow && motion ? 0 : 1));
  useEffect(() => {
    if (!grow || !motion) return;
    const animation = Animated.spring(value, {
      toValue: 1,
      stiffness: 260,
      damping: 16,
      mass: 0.8,
      useNativeDriver: driver,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [grow, motion, value]);
  return value;
}
