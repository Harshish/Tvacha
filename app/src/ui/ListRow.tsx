import type { ReactNode } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import { usePressMotion } from '@/motion';
import { usePalette } from '@/theme';

import { IconBadge } from './decor/IconBadge';
import { Icon, type IconName } from './Icon';
import { shared, type PressState } from './styles';
import { Copy } from './Typography';

// A row in a `List`: icon badge, title and detail, and a chevron unless `trailing` replaces it.
export function ListRow({
  icon,
  color,
  title,
  detail,
  onPress,
  accessibilityLabel = title,
  accessibilityHint,
  trailing,
  solid,
}: {
  icon: IconName;
  color: string;
  title: string;
  detail?: ReactNode;
  onPress: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  trailing?: ReactNode;
  solid?: boolean;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.985);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        style={({ pressed, hovered }: PressState) => [
          shared.listRow,
          (pressed || hovered) && { backgroundColor: t.fill },
        ]}
      >
        <IconBadge icon={icon} color={color} solid={solid} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[shared.rowTitle, { color: t.ink }]}>{title}</Text>
          {typeof detail === 'string' ? (
            <Copy small muted>
              {detail}
            </Copy>
          ) : (
            detail
          )}
        </View>
        {trailing ?? <Icon name="chevron" size={18} color={t.muted} />}
      </Pressable>
    </Animated.View>
  );
}
