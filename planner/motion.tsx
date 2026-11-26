import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

// One ease-out curve for entrances, one spring for touch. All helpers skip to the end state under Reduce Motion.
const Motion = createContext(false);
export const driver = Platform.OS !== 'web';
export const settle = Easing.bezier(0.16, 1, 0.3, 1);
export const exit = Easing.bezier(0.4, 0, 1, 1);
export const useMotionEnabled = () => useContext(Motion);
// False when a screen is shown by a tab switch or Back: native apps show those at rest; only pushed screens rise in.
export const Entrance = createContext(true);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let waiting = true;
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => { if (waiting) setEnabled(!reduced); }).catch(() => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      waiting = false;
      setEnabled(!reduced);
    });
    return () => { waiting = false; listener?.remove(); };
  }, []);
  return <Motion.Provider value={enabled}>{children}</Motion.Provider>;
}

// Short rise or slide; opacity starts at 0.76 so content is never hidden.
export function Reveal({ children, delay = 0, axis = 'y', distance = 8, style }: {
  children: ReactNode; delay?: number; axis?: 'x' | 'y'; distance?: number; style?: StyleProp<ViewStyle>;
}) {
  const motion = useMotionEnabled();
  const entrance = useContext(Entrance);
  const enabled = motion && entrance;
  const [progress] = useState(() => new Animated.Value(enabled ? 0 : 1));
  useEffect(() => {
    if (!enabled) { progress.setValue(1); return; }
    const animation = Animated.timing(progress, { toValue: 1, duration: 280, delay,
      easing: settle, useNativeDriver: driver, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [enabled, progress, delay]);
  const offset = progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  return <Animated.View style={[style, enabled && { opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.76, 1] }),
    transform: [axis === 'x' ? { translateX: offset } : { translateY: offset }] }]}>{children}</Animated.View>;
}

// Press feedback: spring to `depth` and back, no overshoot.
export function usePressMotion(depth = 0.97) {
  const enabled = useMotionEnabled();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => { if (!enabled) scale.setValue(1); return () => scale.stopAnimation(); }, [enabled, scale]);
  const spring = (toValue: number) => { if (enabled) Animated.spring(scale, {
    toValue, stiffness: 340, damping: 30, mass: 0.7, overshootClamping: true, useNativeDriver: driver, isInteraction: false,
  }).start(); };
  return { scale, onPressIn: () => spring(depth), onPressOut: () => spring(1) };
}

// Animates towards `target`. Sets it directly when motion is off.
// `mount: false` starts at the first target and only tweens later changes: use it for JS-driven values (SVG props)
// so they don't compete with a screen's own mount on the JS thread.
export function useTween(target: number, { duration = 520, delay = 0, native = driver, mount = true } = {}) {
  const enabled = useMotionEnabled();
  const [value] = useState(() => new Animated.Value(enabled && mount ? 0 : target));
  useEffect(() => {
    if (!enabled) { value.setValue(target); return; }
    const animation = Animated.timing(value, { toValue: target, duration, delay, easing: settle, useNativeDriver: native, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [enabled, target, value, duration, delay, native]);
  return value;
}

// Slow, endless 0→1→0 sway for colour spots, so the page feels alive without anything demanding attention.
// Each seed gets its own period, so neighbouring spots drift out of step. Still under Reduce Motion.
export function useDrift(seed = 0) {
  const enabled = useMotionEnabled();
  const [phase] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!enabled) { phase.setValue(0); return; }
    const duration = 7000 + (seed % 5) * 1300;
    const sway = (toValue: number) => Animated.timing(phase, {
      toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: driver, isInteraction: false,
    });
    const loop = Animated.loop(Animated.sequence([sway(1), sway(0)]));
    loop.start();
    return () => loop.stop();
  }, [enabled, phase, seed]);
  return phase;
}

// Endless linear 0→1 for flowing curves: a periodic shape translated by one period loops without a seam.
// Still under Reduce Motion.
export function useFlow(duration: number) {
  const enabled = useMotionEnabled();
  const [flow] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!enabled) { flow.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(flow, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: driver, isInteraction: false }));
    loop.start();
    return () => loop.stop();
  }, [enabled, flow, duration]);
  return flow;
}

// Small spring when `on` becomes true. Skipped on first render.
export function usePop(on: boolean) {
  const enabled = useMotionEnabled();
  const first = useRef(true);
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!enabled || !on) { scale.setValue(1); return; }
    scale.setValue(0.94);
    Animated.spring(scale, { toValue: 1, stiffness: 420, damping: 32, mass: 0.6, overshootClamping: true, useNativeDriver: driver, isInteraction: false }).start();
  }, [on, enabled, scale]);
  return scale;
}
