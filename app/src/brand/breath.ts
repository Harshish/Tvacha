import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { driver, settle } from '@/motion';

const breathe = Easing.inOut(Easing.sin);

// Breathing loop shared by Mor and the feather mark: plumes fan a little wider, then settle. 2.4 s per breath.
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
