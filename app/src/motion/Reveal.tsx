import { useEffect, useState, type ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';

import { driver, settle } from './easing';
import { useEntrance, useMotionEnabled } from './MotionProvider';

// Short rise or slide; opacity starts at 0.76 so content is never hidden.
export function Reveal({
  children,
  delay = 0,
  axis = 'y',
  distance = 8,
  style,
}: {
  children: ReactNode;
  delay?: number;
  axis?: 'x' | 'y';
  distance?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const motion = useMotionEnabled();
  const entrance = useEntrance();
  const enabled = motion && entrance;
  const [progress] = useState(() => new Animated.Value(enabled ? 0 : 1));
  useEffect(() => {
    if (!enabled) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 280,
      delay,
      easing: settle,
      useNativeDriver: driver,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [enabled, progress, delay]);
  const offset = progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  return (
    <Animated.View
      style={[
        style,
        enabled && {
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.76, 1] }),
          transform: [axis === 'x' ? { translateX: offset } : { translateY: offset }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
