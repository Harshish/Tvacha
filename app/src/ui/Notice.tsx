import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radius, space, tint, usePalette } from '@/theme';

import { Icon } from './Icon';
import { shared } from './styles';

// Inline message announced to screen readers: `warn` for errors and cautions, `info` for guidance.
export function Notice({
  children,
  tone = 'warn',
}: {
  children: ReactNode;
  tone?: 'warn' | 'info';
}) {
  const t = usePalette();
  const accent = tone === 'warn' ? t.accent : t.sky;
  return (
    <View style={[s.notice, { backgroundColor: tint(accent, t.dark ? 0.14 : 0.1) }]}>
      <Icon name={tone === 'warn' ? 'alert' : 'leaf'} size={20} color={t.ink} />
      <Text
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[shared.copy, s.text, { color: t.body }]}
      >
        {children}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    padding: space.lg,
    borderRadius: radius.lg,
  },
  text: { flex: 1 },
});
