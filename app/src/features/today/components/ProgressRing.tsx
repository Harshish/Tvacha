import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { useTween } from '@/motion';
import { tint, usePalette } from '@/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const stroke = 5;

// Today's routines done out of those scheduled, as a ring around the count.
export function ProgressRing({
  done,
  total,
  size = 80,
}: {
  done: number;
  total: number;
  size?: number;
}) {
  const t = usePalette();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const value = useTween(total ? done / total : 0, { native: false, duration: 320, mount: false });
  const offset = value.interpolate({ inputRange: [0, 1], outputRange: [c, 0] });
  const centre = size / 2;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Today's progress"
      accessibilityValue={{
        min: 0,
        max: Math.max(total, 1),
        now: done,
        text: `${done} of ${total} routines done`,
      }}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <G rotation={-90} origin={`${centre}, ${centre}`}>
          <Circle
            cx={centre}
            cy={centre}
            r={r}
            stroke={tint(t.gold, t.dark ? 0.25 : 0.4)}
            strokeWidth={stroke}
            fill="none"
          />
          <AnimatedCircle
            cx={centre}
            cy={centre}
            r={r}
            stroke={t.ink}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={offset as unknown as number}
          />
        </G>
      </Svg>
      <Text aria-hidden style={[s.value, { color: t.ink }]}>
        {done}
        <Text style={[s.of, { color: t.muted }]}>/{total}</Text>
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  value: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '600',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  of: { fontSize: 16, fontWeight: '600' },
});
