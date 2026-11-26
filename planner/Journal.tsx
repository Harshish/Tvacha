import type { ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { tint, useDisplayFace, usePalette } from './brand';
import { Icon } from './Icons';
import { Reveal, usePressMotion } from './motion';
import type { Tab } from './Navigation';
import { Blob, IconBadge, Wave } from './Ornaments';
import type { Occurrence, Routine } from './planner';
import { Card, Copy, Heading, Section } from './ui';
import { ProgressRing, QuickAction, WeekStrip } from './Widgets';

const journalDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
const greeting = (hour: number) => hour >= 5 && hour < 12 ? ['सुप्रभात', 'Good morning'] : hour >= 12 && hour < 17 ? ['नमस्ते', 'Good afternoon']
  : hour >= 17 && hour < 21 ? ['शुभ संध्या', 'Good evening'] : ['शुभ रात्रि', 'Good night'];
const white = '#ffffff';

// Small two-part eyebrow: an optional Hindi word, then an English label.
export function Eyebrow({ hindi, label }: { hindi?: string; label: string }) {
  const t = usePalette();
  const fontFamily = useDisplayFace();
  return <View style={s.eyebrow}>
    {hindi && <Text accessibilityLanguage="hi" style={[s.hindi, { fontFamily, color: t.accentText }]}>{hindi}</Text>}
    <Text style={[s.eyebrowText, { color: t.muted }]}>{label}</Text>
  </View>;
}

// Page title with a colour splash bleeding off the right edge.
export function ChapterTitle({ title, hindi, eyebrow, detail, color }: { title: string; hindi?: string; eyebrow: string; detail?: string; color?: string }) {
  const t = usePalette();
  return <View style={s.chapter}>
    <Blob color={color ?? t.gold} size={220} variant={2} opacity={t.dark ? 0.18 : 0.5} style={{ right: -110, top: -70 }} />
    <Blob color={t.sage} size={90} variant={1} opacity={t.dark ? 0.16 : 0.45} style={{ right: 70, top: 60 }} />
    <Eyebrow hindi={hindi} label={eyebrow} />
    <Reveal delay={50}><Heading size="xl">{title}</Heading></Reveal>
    {detail && <Copy muted>{detail}</Copy>}
  </View>;
}

export function Journal({ now, schedule, count, create, createRecipe, open, recipeCount, shoppingCount, routines, history, done, total, streak, extras }: {
  now: Date; schedule: ReactNode; count: number; create: () => void; createRecipe: () => void; open: (tab: Tab) => void;
  recipeCount: number; shoppingCount: number; routines: Routine[]; history: Occurrence[]; done: number; total: number; streak: number; extras?: ReactNode;
}) {
  const { width, fontScale } = useWindowDimensions();
  const wide = width / fontScale >= 760;
  const t = usePalette();
  const [hindi, hello] = greeting(now.getHours());
  const summary = !total ? 'Nothing scheduled' : done >= total ? 'All done for today' : `${total - done} left today`;
  return <>
    <View style={s.clip}>
      <Blob color={t.gold} size={wide ? 420 : 300} opacity={t.dark ? 0.16 : 0.55} style={{ right: wide ? -60 : -130, top: wide ? -120 : -90 }} />
      <Blob color={t.sage} size={wide ? 160 : 110} variant={1} opacity={t.dark ? 0.16 : 0.55} style={{ right: wide ? 340 : 120, top: wide ? -40 : -50 }} />
      <Section style={[s.hero, wide && s.heroWide]}>
        <View style={[s.intro, wide && { flex: 1.1 }]}>
          <Eyebrow hindi={hindi} label={hello} />
          <Reveal delay={50}><Text accessibilityRole="header" style={[s.title, wide && s.titleWide, { color: t.ink }]}>The daily ritual.</Text></Reveal>
          <Copy muted>{journalDate.format(now)}</Copy>
          <Reveal delay={110} style={s.actions}>
            <QuickAction solid icon="plus" label="Routine" accessibilityLabel="Create my routine" onPress={create} />
            <QuickAction icon="recipes" label="Recipe" accessibilityLabel="Create personal recipe" onPress={createRecipe} />
            <QuickAction icon="shopping" label="Shopping" accessibilityLabel="Add shopping item" onPress={() => open('shopping')} />
            <QuickAction icon="history" label="History" accessibilityLabel="Journal history" onPress={() => open('history')} />
          </Reveal>
        </View>
        <Reveal delay={140} style={wide && { flex: 1 }}>
          <Card style={{ gap: 18 }}>
            <View style={s.progress}>
              <ProgressRing done={done} total={total} />
              <View style={{ flex: 1, gap: 4, minWidth: 140 }}>
                <Text style={[s.overline, { color: t.muted }]}>Today</Text>
                <Heading size="md">{summary}</Heading>
                <View style={s.streak}>
                  <Icon name="sparkle" size={14} color={t.accentText} />
                  <Copy small muted>{streak ? `${streak}-day streak` : 'Complete a routine to start a streak'}</Copy>
                </View>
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

    <Wave color={t.band} />
    <View style={[s.clip, { backgroundColor: t.band }]}>
      <Blob color={t.gold} size={180} variant={1} opacity={0.9} style={{ right: -70, bottom: -90 }} />
      <Section style={s.band}>
        <View style={s.bandHead}>
          <Heading size="lg" color={white}>Today's schedule</Heading>
          <View style={s.count}><Text style={s.countText}>{count} planned</Text></View>
        </View>
        <Reveal delay={180}>{schedule}</Reveal>
      </Section>
    </View>
    <Wave color={t.band} flip />

    {extras && <Section style={s.extras}>{extras}</Section>}

    <Wave color={t.deep} />
    <View style={[s.clip, { backgroundColor: t.deep }]}>
      <Blob color={t.sage} size={150} variant={2} opacity={t.dark ? 0.2 : 0.35} style={{ right: -50, top: -60 }} />
      <Section style={s.notebook}>
        <Heading size="lg" color={white}>Your notebook</Heading>
        <View style={s.tiles}>
          <NotebookTile icon="recipes" title="Recipe box" detail={`${recipeCount} personal ${recipeCount === 1 ? 'recipe' : 'recipes'}`} onPress={() => open('recipes')} />
          <NotebookTile icon="shopping" title="Shopping list" detail={`${shoppingCount} left to pick up`} onPress={() => open('shopping')} />
        </View>
      </Section>
    </View>
  </>;
}

function NotebookTile({ icon, title, detail, onPress }: { icon: 'recipes' | 'shopping'; title: string; detail: string; onPress: () => void }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.97);
  return <Animated.View style={{ flex: 1, minWidth: 150, transform: [{ scale }] }}>
    <Pressable {...events} accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.tile, { backgroundColor: pressed || hovered ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.09)' }]}>
      <IconBadge icon={icon} color={icon === 'recipes' ? t.sage : t.sky} />
      <View style={{ gap: 2 }}>
        <Text style={s.tileTitle}>{title}</Text>
        <Text style={s.tileDetail}>{detail}</Text>
      </View>
      <View style={s.tileGo}><Icon name="arrow" size={16} color={white} /></View>
    </Pressable>
  </Animated.View>;
}

function Legend({ color, ring, text }: { color?: string; ring?: string; text: string }) {
  const t = usePalette();
  return <View style={s.legendItem}>
    <View style={[s.key, color ? { backgroundColor: color } : { borderWidth: 1.5, borderStyle: 'dashed', borderColor: ring }]} />
    <Text style={[s.legendText, { color: t.muted }]}>{text}</Text>
  </View>;
}

const s = StyleSheet.create({
  clip: { overflow: 'hidden' },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  hindi: { fontSize: 16, lineHeight: 26 },
  eyebrowText: { fontSize: 13, lineHeight: 18, fontWeight: '600', letterSpacing: 0.2 },
  chapter: { gap: 6, paddingTop: 8, paddingBottom: 4 },
  hero: { paddingTop: 12, paddingBottom: 28, gap: 24 },
  heroWide: { flexDirection: 'row', alignItems: 'center', paddingTop: 40, paddingBottom: 56, gap: 40 },
  intro: { gap: 10 },
  title: { fontSize: 44, lineHeight: 48, fontWeight: '800', letterSpacing: -1.6 },
  titleWide: { fontSize: 72, lineHeight: 76, letterSpacing: -2.8 },
  actions: { flexDirection: 'row', gap: 4, marginTop: 14, flexWrap: 'wrap' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 18, flexWrap: 'wrap' },
  overline: { fontSize: 13, fontWeight: '600' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  rule: { height: StyleSheet.hairlineWidth * 2 },
  legend: { flexDirection: 'row', gap: 16, justifyContent: 'center', flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  key: { width: 10, height: 10, borderRadius: 5 }, legendText: { fontSize: 12 },
  band: { paddingTop: 8, paddingBottom: 20, gap: 18 },
  bandHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  count: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)' },
  countText: { fontSize: 13, fontWeight: '700', color: '#234386' },
  extras: { paddingVertical: 24 },
  notebook: { paddingTop: 8, paddingBottom: 120, gap: 18 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { borderRadius: 24, padding: 18, gap: 14, minHeight: 156 },
  tileTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: white },
  tileDetail: { fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.8)' },
  tileGo: { position: 'absolute', right: 16, top: 18, width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' },
});
