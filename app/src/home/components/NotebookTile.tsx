import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { usePressMotion } from '@/motion';
import { usePalette, white } from '@/theme';
import { Icon, type PressState } from '@/ui';

// Shortcut tile on the indigo notebook band.
export function NotebookTile({
  icon,
  title,
  detail,
  onPress,
}: {
  icon: 'recipes' | 'routines';
  title: string;
  detail: string;
  onPress: () => void;
}) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.97);
  return (
    <Animated.View style={{ flex: 1, minWidth: 150, transform: [{ scale }] }}>
      <Pressable
        {...events}
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        style={({ pressed, hovered }: PressState) => [
          s.tile,
          {
            backgroundColor:
              pressed || hovered ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.09)',
          },
        ]}
      >
        <View style={s.badge}>
          <Icon name={icon} size={24} color={white} duo={t.gold} />
        </View>
        <View style={{ gap: 2 }}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.detail}>{detail}</Text>
        </View>
        <View style={s.go}>
          <Icon name="arrow" size={18} color={white} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  tile: { borderRadius: 24, padding: 20, gap: 14, minHeight: 156 },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: white },
  detail: { fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.8)' },
  go: { position: 'absolute', right: 20, top: 30 },
});
