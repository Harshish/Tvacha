import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { usePressMotion } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Icon, type IconName } from '@/ui';

// Round shortcut with a caption underneath.
export function QuickAction({
  icon,
  label,
  accessibilityLabel,
  onPress,
  solid,
}: {
  icon: IconName;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  solid?: boolean;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion();
  return (
    <Pressable
      {...events}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={s.quick}
    >
      {({ pressed }) => (
        <>
          <Animated.View
            style={[
              s.circle,
              {
                transform: [{ scale }],
                boxShadow: solid ? t.shadow : undefined,
                backgroundColor: solid ? t.ink : pressed ? tint(t.sky, 0.25) : t.fill,
              },
            ]}
          >
            <Icon name={icon} size={22} color={solid ? t.onInk : t.ink} />
          </Animated.View>
          <Text aria-hidden style={[s.label, { color: t.ink }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  quick: { alignItems: 'center', gap: 8, flexGrow: 1, flexBasis: 56, maxWidth: 72 },
  circle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 13, lineHeight: 16, fontWeight: '600', textAlign: 'center' },
});
