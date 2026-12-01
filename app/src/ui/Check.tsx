import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { usePop } from '@/motion';
import { usePalette } from '@/theme';

import { Icon } from './Icon';
import { shared } from './styles';

// Checklist row: a round box and its label, struck through once checked.
export function Check({
  label,
  checked,
  onPress,
  disabled,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const t = usePalette();
  const pop = usePop(checked);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      aria-checked={checked}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.check,
        pressed && { backgroundColor: t.fill },
        disabled && shared.disabled,
      ]}
    >
      <Animated.View
        style={[
          s.box,
          {
            borderColor: checked ? t.ink : t.border,
            backgroundColor: checked ? t.ink : 'transparent',
            transform: [{ scale: pop }],
          },
        ]}
      >
        {checked && <Icon name="check" size={15} color={t.onInk} strokeWidth={2.6} />}
      </Animated.View>
      <Text
        style={[
          shared.copy,
          s.text,
          { color: checked ? t.muted : t.body },
          checked && { textDecorationLine: 'line-through' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  check: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  text: { flex: 1 },
  box: {
    width: 26,
    height: 26,
    borderWidth: 1.5,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
