import { StyleSheet, Text, View } from 'react-native';

import type { Occurrence, Routine } from '@/domain/types';
import { Reveal } from '@/motion';
import { tint, useHandwriting, usePalette } from '@/theme';
import { Card, Copy, Eyebrow, Heading, HeroDecor, Section, useHeaderInset } from '@/ui';

import { greeting, journalDate, progressSummary } from '../greeting';
import { ProgressRing } from './ProgressRing';
import { QuickAction } from './QuickAction';
import { WeekStrip } from './WeekStrip';

export type TodayActions = {
  createRoutine: () => void;
  createRecipe: () => void;
  openShopping: () => void;
  openHistory: () => void;
};

// Greeting, quick actions and today's progress. The hero reaches up behind the transparent top bar, so its splashes
// flow to the top of the screen instead of stopping at the bar. It still clips sideways so the splashes can bleed
// off the right edge without scrolling.
export function TodayHero({
  now,
  wide,
  done,
  total,
  streak,
  routines,
  history,
  actions,
}: {
  now: Date;
  wide: boolean;
  done: number;
  total: number;
  streak: number;
  routines: Routine[];
  history: Occurrence[];
  actions: TodayActions;
}) {
  const t = usePalette();
  const handwriting = useHandwriting();
  const inset = useHeaderInset();
  const [hindi, hello] = greeting(now.getHours());
  return (
    <View style={[s.clip, { marginTop: -inset, paddingTop: inset }]}>
      <HeroDecor inset={inset} wide={wide} />
      <Section style={[s.hero, wide && s.heroWide]}>
        <View style={[s.intro, wide && { flex: 1.1 }]}>
          <Eyebrow hindi={hindi} label={hello} />
          <Reveal delay={50}>
            <Text
              accessibilityRole="header"
              style={[s.title, wide && s.titleWide, handwriting, { color: t.ink }]}
            >
              The daily ritual.
            </Text>
          </Reveal>
          <Copy muted>{journalDate.format(now)}</Copy>
          <Reveal delay={110} style={s.actions}>
            <QuickAction
              solid
              icon="plus"
              label="Routine"
              accessibilityLabel="Create my routine"
              onPress={actions.createRoutine}
            />
            <QuickAction
              icon="recipes"
              label="Recipe"
              accessibilityLabel="Create personal recipe"
              onPress={actions.createRecipe}
            />
            <QuickAction
              icon="shopping"
              label="Shopping"
              accessibilityLabel="Add shopping item"
              onPress={actions.openShopping}
            />
            <QuickAction
              icon="history"
              label="History"
              accessibilityLabel="Journal history"
              onPress={actions.openHistory}
            />
          </Reveal>
        </View>
        <Reveal delay={140} style={wide && { flex: 1 }}>
          <Card style={{ gap: 16 }}>
            <View style={s.progress}>
              <ProgressRing done={done} total={total} />
              <View style={{ flex: 1, gap: 4, minWidth: 140 }}>
                <Text style={[s.overline, { color: t.muted }]}>Today</Text>
                <Heading size="md">{progressSummary(done, total)}</Heading>
                <Copy small muted>
                  {streak ? `${streak}-day streak` : 'Complete a routine to start a streak'}
                </Copy>
              </View>
            </View>
            <View style={[s.rule, { backgroundColor: t.line }]} />
            <WeekStrip routines={routines} history={history} now={now} />
            <View aria-hidden style={s.legend}>
              <Legend color={t.sage} text="Done" />
              <Legend ring={t.border} text="Planned" />
              <Legend color={tint(t.sand, 0.7)} text="Skipped" />
            </View>
          </Card>
        </Reveal>
      </Section>
    </View>
  );
}

function Legend({ color, ring, text }: { color?: string; ring?: string; text: string }) {
  const t = usePalette();
  return (
    <View style={s.legendItem}>
      <View
        style={[
          s.key,
          color
            ? { backgroundColor: color }
            : { borderWidth: 1.5, borderStyle: 'dashed', borderColor: ring },
        ]}
      />
      <Text style={[s.legendText, { color: t.muted }]}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  clip: { overflow: 'hidden' },
  hero: { paddingTop: 24, paddingBottom: 32, gap: 24 },
  heroWide: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 56,
    gap: 40,
  },
  intro: { gap: 8 },
  title: { fontSize: 42, lineHeight: 56, fontWeight: '700', letterSpacing: -1.5 },
  titleWide: { fontSize: 64, lineHeight: 82, letterSpacing: -2.4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' },
  overline: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  rule: { height: StyleSheet.hairlineWidth },
  legend: { flexDirection: 'row', gap: 16, justifyContent: 'center', flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  key: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12 },
});
