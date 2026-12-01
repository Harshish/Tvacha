import { Animated, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useGrow, usePressMotion } from '@/motion';
import { usePalette } from '@/theme';
import { Icon } from '@/ui';

// Arrow between nodes. A pressable edge inserts a step at that point; the tail leads to the append button.
export function Edge({
  label,
  onPress,
  disabled,
  grow,
  tail,
}: {
  label?: string;
  onPress?: () => void;
  disabled?: boolean;
  grow?: number;
  tail?: boolean;
}) {
  const t = usePalette();
  const draw = useGrow(grow);
  const { scale, ...events } = usePressMotion(0.9);
  const height = tail ? 28 : 48;
  const arrow = (
    <Animated.View aria-hidden style={{ transformOrigin: 'top', transform: [{ scaleY: draw }] }}>
      <Svg
        width={24}
        height={height}
        viewBox={`0 0 24 ${height}`}
        fill="none"
        stroke={tail ? t.border : t.ink}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={tail ? '3 5' : undefined}
      >
        <Path d={tail ? 'M12 2v24' : 'M12 2v42M7 38l5 6 5-6'} />
      </Svg>
    </Animated.View>
  );
  if (tail || !onPress) return <View style={s.edge}>{arrow}</View>;
  return (
    <Pressable
      {...events}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ left: 40, right: 40 }}
      style={s.edge}
    >
      {arrow}
      <Animated.View
        aria-hidden
        style={[
          s.insert,
          { backgroundColor: t.canvas, borderColor: t.border, transform: [{ scale }] },
        ]}
      >
        <Icon name="plus" size={12} strokeWidth={2.2} />
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  edge: { alignItems: 'center', justifyContent: 'center', minWidth: 48 },
  insert: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
