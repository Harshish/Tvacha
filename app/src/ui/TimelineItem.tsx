import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { usePalette } from '@/theme';

import { Icon } from './Icon';

// Step rail: a node per step and a line to the next one.
export function TimelineItem({ children, last }: { children: ReactNode; last?: boolean }) {
  const t = usePalette();
  return (
    <View style={s.timeline}>
      <View aria-hidden style={s.rail}>
        <View style={[s.node, { backgroundColor: t.ink }]}>
          <Icon name="leaf" size={12} color={t.onInk} />
        </View>
        {!last && <View style={[s.thread, { backgroundColor: t.line }]} />}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 14 }}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  timeline: { flexDirection: 'row', gap: 12 },
  rail: { width: 24, alignItems: 'center' },
  node: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  thread: { flex: 1, width: 2, marginTop: 4, borderRadius: 1 },
});
