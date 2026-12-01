import { Animated, StyleSheet, View } from 'react-native';

import { useTween } from '@/motion';
import { tint, usePalette } from '@/theme';

// Horizontal progress bar; `value` from 0 to 1.
export function Meter({ value, label }: { value: number; label: string }) {
  const t = usePalette();
  const progress = useTween(value);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={[s.meter, { backgroundColor: tint(t.gold, t.dark ? 0.2 : 0.35) }]}
    >
      <Animated.View
        style={[s.fill, { backgroundColor: t.ink, transform: [{ scaleX: progress }] }]}
      />
    </View>
  );
}

const s = StyleSheet.create({
  meter: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, width: '100%', transformOrigin: 'left' },
});
