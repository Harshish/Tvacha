import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { usePressMotion } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Icon, type IconName, type PressState } from '@/ui';

// iOS-style back: chevron and word, tinted ink, 44 pt target.
export function BackButton({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.94);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel="Back"
        disabled={disabled}
        onPress={onPress}
        hitSlop={8}
        style={({ pressed }) => [s.back, { opacity: disabled ? 0.5 : pressed ? 0.6 : 1 }]}
      >
        <Icon name="back" size={24} strokeWidth={2.2} color={t.ink} />
        <Text style={[s.backText, { color: t.ink }]}>Back</Text>
      </Pressable>
    </Animated.View>
  );
}

// Round icon button in the top bar that opens a menu.
export function RoundButton({
  icon,
  label,
  expanded,
  onPress,
}: {
  icon: IconName;
  label: string;
  expanded: boolean;
  onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion();
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel={label}
        aria-expanded={expanded}
        onPress={onPress}
        hitSlop={4}
        style={({ pressed, hovered }: PressState) => [
          s.round,
          {
            backgroundColor:
              pressed || expanded
                ? tint(t.accent, t.dark ? 0.28 : 0.18)
                : hovered
                  ? tint(t.accent, t.dark ? 0.18 : 0.1)
                  : t.surface,
            borderColor: t.line,
          },
        ]}
      >
        <Icon name={icon} size={20} color={t.ink} />
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingRight: 8 },
  backText: { fontSize: 17, lineHeight: 22, fontWeight: '500' },
  round: {
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
