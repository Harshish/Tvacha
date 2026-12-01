import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTween } from '@/motion';

import { hidden } from './decor/hidden';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// A ring that fills clockwise from the top to `fraction`, with `children` in the middle. `dashed` draws an
// empty dotted track, for days still to come.
export function ProgressRing({
  size,
  stroke,
  fraction,
  color,
  track,
  dashed,
  delay = 0,
  children,
}: {
  size: number;
  stroke: number;
  fraction: number;
  color: string;
  track: string;
  dashed?: boolean;
  delay?: number;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const around = 2 * Math.PI * r;
  const fill = useTween(Math.max(0, Math.min(1, fraction)), {
    native: false,
    duration: 800,
    delay,
  });
  return (
    <View style={{ width: size, height: size }}>
      <Svg {...hidden} width={size} height={size} style={s.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={track}
          strokeWidth={dashed ? Math.max(1.5, stroke / 2) : stroke}
          strokeDasharray={dashed ? '2 4' : undefined}
          strokeLinecap="round"
          fill="none"
        />
        {fraction > 0 && (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${around} ${around}`}
            strokeDashoffset={fill.interpolate({ inputRange: [0, 1], outputRange: [around, 0] })}
            fill="none"
          />
        )}
      </Svg>
      <View style={s.center}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  svg: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
