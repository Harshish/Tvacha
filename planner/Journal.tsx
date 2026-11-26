import type { ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { tint, useDisplayFace, usePalette } from './brand';
import { Icon } from './Icons';
import { Reveal, usePressMotion } from './motion';
import type { Tab } from './Navigation';
import { IconBadge, Ribbon, Sprig, Wave, type Herb } from './Ornaments';
import type { Occurrence, Routine } from './planner';
import { Card, Copy, Heading, Section, useHeaderInset } from './ui';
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

// Ribbon box height for a given thickness and amplitude (see `Ribbon`).
const ribbonBox = (thickness: number, amplitude: number) => thickness + amplitude * 2 + 16;
// Places a ribbon so its centre sits `fromRight` in from its parent's right edge (negative: beyond it) and at `y`.
const atRight = (length: number, thickness: number, amplitude: number, fromRight: number, y: number) =>
  ({ right: fromRight - length / 2, top: y - ribbonBox(thickness, amplitude) / 2 });

// Page title with two flowing ribbons sweeping across its top-right corner (the page colour, then a thin partner)
// and a pen sprig laid across them. Ribbons run long enough to leave the screen at both ends, even on wide windows.
export function ChapterTitle({ title, hindi, eyebrow, detail, color, sprig = 'tulsi' }: {
  title: string; hindi?: string; eyebrow: string; detail?: string; color?: string; sprig?: Herb;
}) {
  const t = usePalette();
  const { width } = useWindowDimensions();
  const main = color ?? t.gold;
  const length = 640 + Math.max(0, width - 720);
  return <View style={s.chapter}>
    <Ribbon color={main} opacity={t.dark ? 0.22 : 0.5} length={length} thickness={60} amplitude={16} wavelength={220} angle={30}
      style={atRight(length, 60, 16, 40, -10)} seed={0} />
    <Ribbon color={main === t.sage ? t.gold : t.sage} opacity={t.dark ? 0.24 : 0.55} length={length} thickness={22} amplitude={7} wavelength={180}
      angle={30} period={11000} reverse style={atRight(length, 22, 7, -60, 72)} seed={3} />
    <Sprig kind={sprig} width={112} color={t.ink} opacity={t.dark ? 0.5 : 0.58} rotate={sprig === 'tulsi' ? 14 : -10} style={{ right: -18, top: -34 }} />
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
  // The hero reaches up behind the transparent top bar, so its splashes flow to the top of the screen instead of
  // stopping at the bar. It still clips sideways so the splashes can bleed off the right edge without scrolling.
  const inset = useHeaderInset();
  return <>
    <View style={[s.clip, { marginTop: -inset, paddingTop: inset }]}>
      <HeroDecor inset={inset} wide={wide} />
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

    {/* A gold ribbon rides the band's lower wave, weaving against it as both flow. */}
    <Band color={t.band} close decor={<>
      <Ribbon color={t.gold} opacity={0.95} length={width + 80} thickness={16} amplitude={6} wavelength={Math.max(240, width * 0.55)} angle={-2}
        period={12000} reverse style={{ left: -40, bottom: waveHeight * 0.45 - ribbonBox(16, 6) / 2 }} seed={1} />
      <Sprig kind="turmeric" width={wide ? 200 : 128} color={white} opacity={0.6} rotate={-12} style={{ right: wide ? 260 : -28, top: wide ? 30 : 26 }} />
    </>}>
      <Section style={s.band}>
        <View style={s.bandHead}>
          <Heading size="lg" color={white}>Today's schedule</Heading>
          <View style={s.count}><Text style={s.countText}>{count} planned</Text></View>
        </View>
        <Reveal delay={180}>{schedule}</Reveal>
      </Section>
    </Band>

    {extras && <Section style={s.extras}>{extras}</Section>}

    {/* A sage ribbon rides the notebook's top wave; sky-blue ashwagandha at its foot. */}
    <Band color={t.deep} decor={<>
      <Ribbon color={t.sage} opacity={t.dark ? 0.45 : 0.75} length={width + 80} thickness={18} amplitude={6} wavelength={Math.max(260, width * 0.6)} angle={2}
        period={13000} style={{ left: -40, top: waveHeight * 0.5 - ribbonBox(18, 6) / 2 }} seed={4} />
      <Sprig kind="ashwagandha" width={wide ? 150 : 104} color={t.sky} opacity={0.8} rotate={-8} style={{ left: wide ? 40 : -18, bottom: wide ? 24 : 14 }} />
    </>}>
      <Section style={s.notebook}>
        <Heading size="lg" color={white}>Your notebook</Heading>
        <View style={s.tiles}>
          <NotebookTile icon="recipes" title="Recipe box" detail={`${recipeCount} personal ${recipeCount === 1 ? 'recipe' : 'recipes'}`} onPress={() => open('recipes')} />
          <NotebookTile icon="shopping" title="Shopping list" detail={`${shoppingCount} left to pick up`} onPress={() => open('shopping')} />
        </View>
      </Section>
    </Band>
  </>;
}

// Today's hero composition, shared with the brand splash so the splash dissolves into the same scene.
// A broad gold ribbon and a thin sage partner stream across the top-right corner, running up behind the top bar and
// off the right edge, clear of the title; a tulsi sprig is laid across them. `inset` is the height of that bar.
// `art={false}` leaves out the pen art (the splash stays minimal: mark and colour only).
export function HeroDecor({ inset, wide, art = true }: { inset: number; wide: boolean; art?: boolean }) {
  const t = usePalette();
  const { width } = useWindowDimensions();
  const [gold, sage] = wide ? [{ length: 1400, thickness: 150, amplitude: 34, wavelength: 420 }, { length: 1400, thickness: 54, amplitude: 14, wavelength: 300 }]
    : [{ length: 780, thickness: 90, amplitude: 22, wavelength: 240 }, { length: 780, thickness: 34, amplitude: 10, wavelength: 190 }];
  return <>
    <Ribbon color={t.gold} opacity={t.dark ? 0.24 : 0.6} {...gold} angle={wide ? 28 : 34}
      style={{ left: width - (wide ? 140 : 40) - gold.length / 2, top: inset + (wide ? 0 : 10) - ribbonBox(gold.thickness, gold.amplitude) / 2 }} seed={0} />
    <Ribbon color={t.sage} opacity={t.dark ? 0.26 : 0.6} {...sage} angle={wide ? 28 : 34} period={10000} reverse
      style={{ left: width + 20 - sage.length / 2, top: inset + (wide ? 190 : 110) - ribbonBox(sage.thickness, sage.amplitude) / 2 }} seed={1} />
    {art && <Sprig kind="tulsi" width={wide ? 190 : 118} color={t.ink} opacity={t.dark ? 0.55 : 0.62} rotate={12}
      style={{ right: wide ? 36 : -10, top: inset + (wide ? -4 : 2) }} />}
  </>;
}

// Full-width colour band with wavy edges. The waves and body form one clipped shape, so `decor` (spots, pen art)
// is placed against the whole band and can straddle a wave onto the paper beyond without being cut flat.
// Layers, back to front: the band's paint (waves and fill), the decor, then the content.
function Band({ color, close, decor, children }: { color: string; close?: boolean; decor: ReactNode; children: ReactNode }) {
  return <View style={s.clip}>
    <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Wave color={color} height={waveHeight} />
      <View style={{ flex: 1, backgroundColor: color }} />
      {close && <Wave color={color} height={waveHeight} flip reverse period={30000} />}
    </View>
    <View aria-hidden pointerEvents="none" style={StyleSheet.absoluteFill}>{decor}</View>
    <View style={{ paddingTop: waveHeight, paddingBottom: close ? waveHeight : 0 }}>{children}</View>
  </View>;
}
const waveHeight = 36;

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
