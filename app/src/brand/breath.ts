import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { driver, settle } from '@/motion';

import type { PeacockLayers } from './MarkLayers';

const breathe = Easing.inOut(Easing.sin);

// Breathing loop: the tail fans a little wider, the crest lifts and the gold drop sways. 2.4 s per breath.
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

// Transform lists (not styles) so callers can append them to their own: a later style's transform would replace an
// earlier one. `height` is the mark's height in dp.
export const breathMoves = (b: Animated.Value, height: number) => {
  const turn = (to: string) => b.interpolate({ inputRange: [0, 1], outputRange: ['0deg', to] });
  const to = (from: number, end: number) =>
    b.interpolate({ inputRange: [0, 1], outputRange: [from, end] });
  return {
    body: [{ translateY: to(0, -0.012 * height) }],
    tall: [{ rotate: turn('-4deg') }],
    mid: [{ rotate: turn('-1.5deg') }],
    low: [{ rotate: turn('1.5deg') }],
    crest: [{ rotate: turn('-5deg') }, { translateY: to(0, -0.015 * height) }],
    gold: [{ rotate: turn('7deg') }, { translateY: to(0, -0.015 * height) }],
    goldOpacity: to(1, 0.8),
  };
};

// Layer styles for a mark that only breathes.
export const breathingLayers = (b: Animated.Value, height: number): PeacockLayers => {
  const m = breathMoves(b, height);
  return {
    body: { transform: m.body },
    tall: { transform: m.tall },
    mid: { transform: m.mid },
    low: { transform: m.low },
    crest: { transform: m.crest },
    gold: { opacity: m.goldOpacity, transform: m.gold },
  };
};
