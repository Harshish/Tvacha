import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { driver, useMotionEnabled } from '@/motion';
import {
  appearances,
  tint,
  usePalette,
  useThemePreference,
  type Appearance,
  type Theme,
} from '@/theme';
import { Icon, type IconName } from '@/ui';

export const appearanceIcons: Record<Appearance, IconName> = {
  System: 'system',
  Light: 'sun',
  Dark: 'moon',
};

// Selected segment: white on paper; on midnight a pale-ink tint, since a dark card on a dark track barely reads.
const selection = (t: Theme) => (t.dark ? tint(t.ink, 0.22) : t.surface);

// Segmented theme switch. The thumb slides once the track has been measured.
export function ThemeSwitch() {
  const t = usePalette();
  const motion = useMotionEnabled();
  const { theme, choose } = useThemePreference();
  const index = appearances.indexOf(theme);
  const [segment, setSegment] = useState(0);
  const [x] = useState(() => new Animated.Value(index));
  useEffect(() => {
    if (!motion) {
      x.setValue(index);
      return;
    }
    Animated.spring(x, {
      toValue: index,
      stiffness: 320,
      damping: 28,
      mass: 0.8,
      useNativeDriver: driver,
    }).start();
  }, [index, motion, x]);
  return (
    <View
      onLayout={e => setSegment((e.nativeEvent.layout.width - 8) / appearances.length)}
      style={[s.track, { backgroundColor: t.fill }]}
    >
      {segment > 0 && (
        <Animated.View
          aria-hidden
          style={[
            s.thumb,
            {
              width: segment,
              backgroundColor: selection(t),
              boxShadow: t.shadow,
              transform: [
                { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, segment] }) },
              ],
            },
          ]}
        />
      )}
      {appearances.map(option => {
        const selected = theme === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={`${option} theme`}
            accessibilityState={{ selected }}
            onPress={() => choose(option)}
            style={[s.segment, selected && segment === 0 && { backgroundColor: selection(t) }]}
          >
            <Icon name={appearanceIcons[option]} size={16} color={selected ? t.ink : t.muted} />
            <Text style={[s.text, { color: selected ? t.ink : t.muted }]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  track: { flexDirection: 'row', padding: 4, borderRadius: 26 },
  thumb: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 22 },
  segment: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 22,
  },
  text: { fontSize: 14, fontWeight: '600' },
});
