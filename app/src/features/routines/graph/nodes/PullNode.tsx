import type { ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';

import { usePalette } from '@/theme';

import { usePullToAdd } from './usePullToAdd';

const webGesture =
  Platform.OS === 'web'
    ? ({ touchAction: 'pan-down pinch-zoom', userSelect: 'none' } as object)
    : undefined;

// A pressable node that can also be pulled down to add a step below it, with a grip cue that says
// "Release to add" once the pull is far enough.
export function PullNode({
  add,
  disabled,
  onPress,
  onLongPress,
  children,
  ...props
}: Omit<PressableProps, 'children'> & { add: () => void; children: ReactNode }) {
  const t = usePalette();
  const pull = usePullToAdd({ add, disabled, onPress, onLongPress });
  return (
    <View style={webGesture}>
      <Pressable
        {...props}
        {...pull.gesture}
        disabled={disabled}
        onLongPress={pull.onLongPress}
        onPress={pull.onPress}
      >
        {children}
      </Pressable>
      <Animated.View
        aria-hidden
        pointerEvents="none"
        style={[s.cue, { transform: [{ translateY: pull.pull }] }]}
      >
        {pull.armed ? (
          <Text style={[s.release, { color: t.onInk, backgroundColor: t.ink }]}>
            Release to add
          </Text>
        ) : (
          <View style={[s.grip, { backgroundColor: t.border }]} />
        )}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  cue: { position: 'absolute', alignSelf: 'center', bottom: 4 },
  grip: { width: 20, height: 3, borderRadius: 2, opacity: 0.65 },
  release: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 11,
  },
});
