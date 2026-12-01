import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radius, usePalette } from '@/theme';

import { Icon, type IconName } from './Icon';
import { shared } from './styles';

// Icon-led fact on a tonal pill, such as a schedule or a date.
export function Meta({ icon, children }: { icon: IconName; children: ReactNode }) {
  const t = usePalette();
  return (
    <View style={[s.meta, { backgroundColor: t.fill }]}>
      <Icon name={icon} size={16} />
      <Text style={[shared.small, { color: t.body, flexShrink: 1 }]}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
});
