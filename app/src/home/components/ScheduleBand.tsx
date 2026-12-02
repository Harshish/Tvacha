import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Reveal } from '@/motion';
import { usePalette } from '@/theme';
import { Heading, Section } from '@/ui';

import { Band } from './Band';

// A soft teal section keeps the routine cards, not the background, in focus.
export function ScheduleBand({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  const t = usePalette();
  const ink = t.ink;
  return (
    <Band color={t.band} close>
      <Section style={s.band}>
        <View style={s.head}>
          <Heading size="lg" color={ink}>
            {title}
          </Heading>
          <Text style={[s.count, { color: t.muted }]}>{detail}</Text>
        </View>
        <Reveal delay={180}>{children}</Reveal>
      </Section>
    </Band>
  );
}

const s = StyleSheet.create({
  band: { paddingTop: 16, paddingBottom: 32, gap: 20 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  count: { fontSize: 14, lineHeight: 20, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
