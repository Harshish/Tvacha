import { StyleSheet, View } from 'react-native';

import { tint, usePalette } from '@/theme';

import { Icon, type IconName } from '../Icon';
import { hidden } from './hidden';

// Circular icon on a colour wash. `solid` marks the selected state.
export function IconBadge({
  icon,
  color,
  size = 44,
  solid,
}: {
  icon: IconName;
  color: string;
  size?: number;
  solid?: boolean;
}) {
  const t = usePalette();
  return (
    <View
      {...hidden}
      style={[
        s.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: solid ? t.ink : tint(color, t.wash + 0.12),
        },
      ]}
    >
      <Icon name={icon} size={size * 0.48} color={solid ? t.onInk : t.ink} />
    </View>
  );
}

const s = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
});
