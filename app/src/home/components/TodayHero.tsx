import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Companion } from '@/brand/Companion';
import { Reveal } from '@/motion';
import { tint, useHandwriting, usePalette } from '@/theme';
import { Copy, Eyebrow, HeroDecor, Icon, Section, useHeaderInset, type PressState } from '@/ui';

import { greeting, journalDate } from '../greeting';

// Greeting and date, then what to do next (`upNext`) and the week's numbers (`stats`). On wide screens the stats
// sit beside the rest. The hero reaches up behind the transparent top bar, so its splashes flow to the top of the
// screen instead of stopping at the bar. It still clips sideways so the splashes can bleed off the right edge.
export function TodayHero({
  now,
  wide,
  onCreate,
  greet,
  upNext,
  stats,
}: {
  now: Date;
  wide: boolean;
  // Offered beside the date once there are routines; before that the Up next card asks for the first.
  onCreate?: () => void;
  // Mor waves hello beside the greeting (sleepily at night).
  greet?: boolean;
  upNext: ReactNode;
  stats: ReactNode;
}) {
  const t = usePalette();
  const handwriting = useHandwriting();
  const inset = useHeaderInset();
  const hour = now.getHours();
  const [hindi, hello] = greeting(hour);
  const night = hour >= 21 || hour < 5;
  return (
    <View style={[s.clip, { marginTop: -inset, paddingTop: inset }]}>
      <HeroDecor inset={inset} wide={wide} />
      <Section style={[s.hero, wide && s.heroWide]}>
        <View style={[s.column, wide && { flex: 1.05 }]}>
          <View style={s.intro}>
            <View style={s.greetRow}>
              <View style={s.greetText}>
                <Eyebrow hindi={hindi} label={hello} />
                <Reveal delay={50}>
                  <Text
                    accessibilityRole="header"
                    style={[s.title, wide && s.titleWide, handwriting, { color: t.ink }]}
                  >
                    The daily ritual.
                  </Text>
                </Reveal>
              </View>
              {greet && (
                <Companion
                  size={wide ? 150 : 104}
                  pose="wave"
                  mood={night ? 'rest' : 'happy'}
                  unfurl
                  style={s.mor}
                />
              )}
            </View>
            <View style={s.dateRow}>
              <View style={s.date}>
                <Icon name="calendar" size={16} color={t.muted} />
                <Copy muted>{journalDate.format(now)}</Copy>
              </View>
              {onCreate && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create my routine"
                  onPress={onCreate}
                  hitSlop={6}
                  style={({ pressed, hovered }: PressState) => [
                    s.create,
                    { backgroundColor: pressed || hovered ? tint(t.sky, 0.25) : t.fill },
                  ]}
                >
                  <Icon name="plus" size={15} strokeWidth={2.4} color={t.ink} />
                  <Text style={[s.createText, { color: t.ink }]}>New routine</Text>
                </Pressable>
              )}
            </View>
          </View>
          <Reveal delay={110}>{upNext}</Reveal>
        </View>
        <Reveal delay={160} style={wide && { flex: 1 }}>
          {stats}
        </Reveal>
      </Section>
    </View>
  );
}

const s = StyleSheet.create({
  clip: { overflow: 'hidden' },
  hero: { paddingTop: 24, paddingBottom: 36, gap: 16 },
  heroWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 40,
    paddingBottom: 56,
    gap: 40,
  },
  column: { gap: 20 },
  intro: { gap: 8 },
  greetRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  greetText: { flex: 1, gap: 8 },
  mor: { flexShrink: 0 },
  title: { fontSize: 42, lineHeight: 56, fontWeight: '700', letterSpacing: -1.5 },
  titleWide: { fontSize: 64, lineHeight: 82, letterSpacing: -2.4 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  date: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  create: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  createText: { fontSize: 14, fontWeight: '700' },
});
