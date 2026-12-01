import { Animated, Pressable, StyleSheet, Text } from 'react-native';

import { usePressMotion } from '@/motion';
import { radius, tint, usePalette, type Theme } from '@/theme';

import { Icon, type IconName } from './Icon';
import { shared, type PressState } from './styles';

export type ButtonVariant = 'solid' | 'tonal' | 'accent' | 'ghost';

const frame = (t: Theme, kind: ButtonVariant) => {
  switch (kind) {
    case 'solid':
      return { backgroundColor: t.ink, borderColor: t.ink };
    case 'accent':
      return { backgroundColor: 'transparent', borderColor: t.accent };
    case 'ghost':
      return { backgroundColor: 'transparent', borderColor: 'transparent' };
    default:
      return { backgroundColor: t.fill, borderColor: 'transparent' };
  }
};

// Pill button. `primary` (add or save) and `selected` make it solid with a leading icon; `accent` trails an arrow.
export function Button({
  label,
  accessibilityLabel = label,
  onPress,
  disabled,
  selected,
  primary,
  icon,
  variant,
  block,
  trailing,
}: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  primary?: 'add' | 'save';
  icon?: IconName;
  variant?: ButtonVariant;
  block?: boolean;
  trailing?: IconName;
}) {
  const { scale, ...events } = usePressMotion();
  const t = usePalette();
  const kind: ButtonVariant = selected || primary ? 'solid' : (variant ?? 'tonal');
  const lead = selected
    ? 'check'
    : (icon ?? (primary === 'save' ? 'check' : primary === 'add' ? 'plus' : undefined));
  const after = trailing ?? (kind === 'accent' ? 'arrow' : undefined);
  const solid = kind === 'solid';
  const ink = solid ? t.onInk : t.ink;
  return (
    <Animated.View
      style={[{ maxWidth: '100%', transform: [{ scale }] }, block && { alignSelf: 'stretch' }]}
    >
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled, selected }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed, hovered }: PressState) => [
          s.button,
          frame(t, kind),
          (pressed || hovered) && !solid && { backgroundColor: tint(t.sky, t.dark ? 0.2 : 0.16) },
          pressed && solid && { opacity: 0.88 },
          disabled && shared.disabled,
        ]}
      >
        {lead && <Icon name={lead} size={18} color={ink} strokeWidth={solid ? 2 : 1.8} />}
        <Text style={[s.text, { color: ink }]}>{label}</Text>
        {after && (
          <Icon
            name={after}
            size={18}
            color={kind === 'accent' ? t.accent : ink}
            strokeWidth={1.8}
          />
        )}
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  button: {
    minHeight: 48,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1.5,
  },
  text: { fontSize: 15, lineHeight: 20, fontWeight: '600', flexShrink: 1 },
});
