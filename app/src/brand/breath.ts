import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { driver, settle } from '@/motion';

const breathe = Easing.inOut(Easing.sin);

// Breathing loop: leaves open 4°, the bud lifts, the bindu rises and swells. 2.4 s per breath.
export function useBreath(on: boolean) {
  const [b] = useState(() => new Animated.Value(0));
  const moving = useRef(false);
  useEffect(() => {
    if (!on) {
      if (!moving.current) return;
      // Exhale to rest rather than snapping, so a short save never jolts the mark.
      moving.current = false;
      const rest = Animated.timing(b, {
        toValue: 0,
        duration: 320,
        easing: settle,
        useNativeDriver: driver,
        isInteraction: false,
      });
      rest.start();
      return () => rest.stop();
    }
    moving.current = true;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(b, {
          toValue: 1,
          duration: 1200,
          easing: breathe,
          useNativeDriver: driver,
          isInteraction: false,
        }),
        Animated.timing(b, {
          toValue: 0,
          duration: 1200,
          easing: breathe,
          useNativeDriver: driver,
          isInteraction: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [on, b]);
  return b;
}

// Transform lists (not styles) so callers can prepend their own steps: a later style's transform would replace an earlier one.
export const breathMoves = (b: Animated.Value, unit: number) => {
  const turn = (to: string) => b.interpolate({ inputRange: [0, 1], outputRange: ['0deg', to] });
  const to = (from: number, end: number) =>
    b.interpolate({ inputRange: [0, 1], outputRange: [from, end] });
  return {
    left: [{ rotate: turn('-4deg') }],
    right: [{ rotate: turn('4deg') }],
    bud: [{ scaleY: to(1, 1.05) }],
    head: [{ translateY: to(0, -1.5 * unit) }, { scale: to(1, 1.12) }],
    headOpacity: to(1, 0.82),
  };
};

// Layer styles for a mark that only breathes.
export const breathingLayers = (b: Animated.Value, unit: number) => {
  const m = breathMoves(b, unit);
  return {
    left: { transform: m.left },
    right: { transform: m.right },
    bud: { transform: m.bud },
    head: { opacity: m.headOpacity, transform: m.head },
  };
};
