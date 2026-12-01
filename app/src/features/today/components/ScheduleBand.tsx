import type { ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Reveal } from '@/motion';
import { usePalette, white } from '@/theme';
import { Heading, Ribbon, ribbonBox, Section, Sprig } from '@/ui';

import { Band, waveHeight } from './Band';

// The orange band holding today's schedule. A gold ribbon rides its lower wave, weaving against it as both flow.
export function ScheduleBand({
  count,
  wide,
  children,
}: {
  count: number;
  wide: boolean;
  children: ReactNode;
}) {
  const t = usePalette();
  const { width } = useWindowDimensions();
  const ink = t.dark ? white : '#182d54';
  return (
    <Band
      color={t.band}
      close
      decor={
        <>
          <Ribbon
            color={t.gold}
            opacity={0.95}
            length={width + 80}
            thickness={16}
            amplitude={6}
            wavelength={Math.max(240, width * 0.55)}
            angle={-2}
            period={12000}
            reverse
            style={{ left: -40, bottom: waveHeight * 0.45 - ribbonBox(16, 6) / 2 }}
            seed={1}
          />
          <Sprig
            kind="turmeric"
            width={wide ? 200 : 128}
            color={white}
            opacity={0.6}
            rotate={-12}
            style={wide ? { right: 260, top: 30 } : { right: -28, bottom: 16 }}
          />
        </>
      }
    >
      <Section style={s.band}>
        <View style={s.head}>
          <Heading size="lg" color={ink}>
            {"Today's schedule"}
          </Heading>
          <Text style={[s.count, { color: ink }]}>{count} planned</Text>
        </View>
        <Reveal delay={180}>{children}</Reveal>
      </Section>
    </Band>
  );
}

const s = StyleSheet.create({
  band: { paddingTop: 8, paddingBottom: 20, gap: 18 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  count: { fontSize: 14, lineHeight: 20, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
