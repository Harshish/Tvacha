import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

const Motion = createContext(false);
const driver = Platform.OS !== 'web';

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

export function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const enabled = useContext(Motion);
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!enabled) { progress.setValue(1); return; }
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: 330, delay,
      easing: Easing.out(Easing.cubic), useNativeDriver: driver, isInteraction: false });
    animation.start();
    return () => animation.stop();
  }, [enabled, progress, delay]);
  return <Animated.View style={{ opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }),
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>{children}</Animated.View>;
}

export function usePressMotion() {
  const enabled = useContext(Motion);
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => { if (!enabled) scale.setValue(1); return () => scale.stopAnimation(); }, [enabled, scale]);
  const spring = (toValue: number) => { if (enabled) Animated.spring(scale, {
    toValue, speed: 32, bounciness: 4, useNativeDriver: driver, isInteraction: false,
  }).start(); };
  return { scale, onPressIn: () => spring(0.965), onPressOut: () => spring(1) };
}
