import { useMemo, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { radius, tint, useHandwriting, usePalette, type Theme } from './brand';
import { Icon, type IconName } from './Icons';
import { Eyebrow } from './Journal';
import {
  amountLabel, goals, grades, parts, times, type EvidenceGrade, type LibraryRecipe, type PantryId, type SkinGoal, type TimeOfDay,
} from './library';
import { Reveal, usePressMotion } from './motion';
import { Blob, hidden, IconBadge } from './Ornaments';
import { Button, Card, Chip, Copy, Heading, Label, Notice, Pill, Row, SectionTitle } from './ui';

const goalColor = (t: Theme, goal: SkinGoal) => t[goals[goal].color];
const isEvening = (now: Date) => now.getHours() >= 17 || now.getHours() < 5;
const timeIcon = (time: TimeOfDay): IconName => time === 'am' ? 'sun' : time === 'pm' ? 'moon' : 'today';

// --- Mix swatch: each recipe drawn as its bowl seen from above, painted with its ingredients' colours in proportion,
// swirled as if half-stirred, with a pen rim, a stirring line and the bindu at its centre. Seeded by id, so stable.

const hash = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const at = (r: number, a: number) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)] as const;
const pt = ([x, y]: readonly [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
const paste = 38;

// The art is drawn once per recipe as loaded; a fresh load redraws it, in case its ingredients changed.
const arts = new WeakMap<LibraryRecipe, ReturnType<typeof draw>>();
const swatch = (recipe: LibraryRecipe) => arts.get(recipe) ?? arts.set(recipe, draw(recipe)).get(recipe)!;

function draw(recipe: LibraryRecipe) {
  const random = seeded(hash(recipe.id));
  const total = recipe.ingredients.reduce((sum, item) => sum + parts(item), 0);
  const swirl = 0.9 + random() * 0.5;
  let angle = random() * Math.PI * 2;
  const start = angle;
  const wedges = recipe.ingredients.map(item => {
    const from = angle;
    const to = angle + (parts(item) / total) * Math.PI * 2;
    angle = to;
    const d = recipe.ingredients.length === 1 ? undefined
      : `M50 50Q${pt(at(paste * 0.55, from - swirl))} ${pt(at(paste, from))}A${paste} ${paste} 0 ${to - from > Math.PI ? 1 : 0} 1 ${pt(at(paste, to))}`
        + `Q${pt(at(paste * 0.55, to - swirl))} 50 50Z`;
    return { item, d, color: item.color, mid: (from + to) / 2 };
  });
  const specks = recipe.ingredients.flatMap(item => {
    if (!item.speck) return [];
    return Array.from({ length: Math.min(18, 6 + Math.round(parts(item) * 4)) }, () => {
      const [x, y] = at(Math.sqrt(random()) * paste * 0.9, random() * Math.PI * 2);
      return { x, y, r: 0.6 + random() * 0.7, color: item.color };
    });
  });
  const [p1, p2] = [random() * 6, random() * 6];
  const rim = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2;
    return pt(at(46 + 0.7 * Math.sin(3 * a + p1) + 0.4 * Math.sin(7 * a + p2), a));
  });
  const stir = Array.from({ length: 40 }, (_, i) => pt(at(2 + (i / 39) * 17, start + (i / 39) * Math.PI * 3)));
  return { wedges, specks, rim: `M${rim.join('L')}Z`, stir: `M${stir.join('L')}` };
}

function MixSwatch({ recipe, size }: { recipe: LibraryRecipe; size: number }) {
  const t = usePalette();
  const art = swatch(recipe);
  return <View {...hidden} style={{ width: size, height: size }}>
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx={52} cy={55} rx={45} ry={43} fill={t.ink} fillOpacity={t.dark ? 0.25 : 0.07} />
      <Path d={art.rim} fill={t.surface} stroke={t.ink} strokeWidth={1.3} strokeLinejoin="round" />
      <Circle cx={50} cy={50} r={41} fill="none" stroke={t.ink} strokeOpacity={0.3} strokeWidth={0.7} />
      {art.wedges.map(w => w.d ? <Path key={w.item.id} d={w.d} fill={w.color} /> : <Circle key={w.item.id} cx={50} cy={50} r={paste} fill={w.color} />)}
      <G>{art.specks.map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.color} />)}</G>
      <Path d={art.stir} fill="none" stroke={t.dark ? '#152235' : '#234386'} strokeOpacity={0.45} strokeWidth={0.9} strokeLinecap="round" />
      <Path d={`M${pt(at(32, 3.55))}A32 32 0 0 1 ${pt(at(32, 4.3))}`} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={2.4} strokeLinecap="round" />
      <Circle cx={50} cy={50} r={2.2} fill={t.gold} />
    </Svg>
  </View>;
}

// The swatch with pen leader lines out to each ingredient, like a labelled sketchbook study.
function SwatchStudy({ recipe }: { recipe: LibraryRecipe }) {
  const t = usePalette();
  const [width, setWidth] = useState(0);
  const size = Math.min(176, width * 0.42);
  const height = size + 48;
  const [cx, cy] = [width / 2, height / 2];
  const room = (width - size) / 2 - 20;
  const r = (paste - 6) / 100 * size;
  // Each label sits beside the bowl on the side its wedge faces (`dir`), at `ly`: pushed down past the one above,
  // then the side is shifted up if it runs off the bottom.
  const labels = swatch(recipe).wedges.map(({ item, mid }) => {
    const y = cy + r * Math.sin(mid);
    return { item, x: cx + r * Math.cos(mid), y, ly: y, dir: Math.cos(mid) >= 0 ? 1 : -1 };
  });
  for (const dir of [1, -1]) {
    const side = labels.filter(l => l.dir === dir).sort((a, b) => a.y - b.y);
    side.forEach((l, i) => { l.ly = Math.max(l.y, i ? side[i - 1].ly + 52 : 22); });
    const over = side.length ? side[side.length - 1].ly - (height - 22) : 0;
    if (over > 0) side.forEach(l => { l.ly = Math.max(22, l.ly - over); });
  }
  return <View {...hidden} onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ height: width ? height : 220 }}>
    {width > 0 && <>
      <Blob color={goalColor(t, recipe.goal)} size={size * 1.35} variant={1} opacity={t.dark ? 0.25 : 0.45}
        style={{ left: cx - size * 0.62, top: cy - size * 0.7 }} />
      <View style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2 }}><MixSwatch recipe={recipe} size={size} /></View>
      {room >= 64 && <>
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          {labels.map(({ item, x, y, ly, dir }) => {
            const edge = cx + dir * (size / 2 + 14);
            return <G key={item.id}>
              <Circle cx={x} cy={y} r={1.8} fill={t.ink} />
              <Path d={`M${x} ${y}L${edge - dir * 8} ${ly}L${edge} ${ly}`} fill="none" stroke={t.ink} strokeOpacity={0.6} strokeWidth={1} />
            </G>;
          })}
        </Svg>
        {labels.map(({ item, ly, dir }) => <View key={item.id} style={[s.studyLabel, { top: ly - 17, width: room },
          dir > 0 ? { left: cx + size / 2 + 18 } : { left: cx - size / 2 - 18 - room, alignItems: 'flex-end' }]}>
          <Text numberOfLines={2} style={[s.studyName, { color: t.ink, textAlign: dir > 0 ? 'left' : 'right' }]}>{item.name.split(',')[0]}</Text>
          <Text style={[s.studyAmount, { color: t.muted }]}>{amountLabel(item)}</Text>
        </View>)}
      </>}
    </>}
  </View>;
}

function Dot({ color, size = 12, ring }: { color: string; size?: number; ring?: string }) {
  const t = usePalette();
  return <View {...hidden} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color,
    borderWidth: 1, borderColor: ring ?? tint(t.ink, 0.35) }} />;
}

function EvidenceMeter({ grade }: { grade: EvidenceGrade }) {
  const t = usePalette();
  const { label, level } = grades[grade];
  return <View style={s.meter} accessible accessibilityLabel={`Evidence: ${label}, ${level} of 3`}>
    <View {...hidden} style={{ flexDirection: 'row', gap: 3 }}>{[1, 2, 3].map(n =>
      <View key={n} style={[s.meterBar, { backgroundColor: n <= level ? t.ink : tint(t.sand, t.dark ? 0.35 : 0.55) }]} />)}</View>
    <Text style={[s.meterText, { color: t.ink }]}>{label}</Text>
  </View>;
}

// --- The library on the Recipes tab.

function GoalTile({ goal, count, selected, onPress }: { goal: SkinGoal; count: number; selected: boolean; onPress: () => void }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.975);
  const color = goalColor(t, goal);
  return <Animated.View style={{ flex: 1, minWidth: 150, alignSelf: 'stretch', transform: [{ scale }] }}>
    <Pressable {...events} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}
      accessibilityLabel={goals[goal].label} accessibilityHint={`${count} recipes`}
      style={[s.goal, { backgroundColor: selected ? tint(color, t.dark ? 0.3 : 0.42) : t.surface, borderColor: selected ? t.ink : 'transparent',
        boxShadow: selected ? undefined : t.shadow }]}>
      <Blob color={color} size={96} variant={goal === 'dry-feel' ? 2 : 0} opacity={selected ? 0.55 : t.dark ? 0.2 : 0.35} style={{ right: -28, top: -30 }} />
      <View style={{ marginBottom: 6 }}><IconBadge icon={goals[goal].icon} color={color} size={38} solid={selected} /></View>
      <Text style={[s.goalTitle, { color: t.ink }]}>{goals[goal].label}</Text>
      <Text style={[s.goalHint, { color: t.muted }]}>{goals[goal].hint}</Text>
      <Text style={[s.goalCount, { color: t.ink }]}>{count} {count === 1 ? 'recipe' : 'recipes'}</Text>
    </Pressable>
  </Animated.View>;
}


const missing = (recipe: LibraryRecipe, have: Set<PantryId>) => recipe.ingredients.filter(item => !have.has(item.id)).length;

function Readiness({ recipe, have }: { recipe: LibraryRecipe; have: Set<PantryId> }) {
  if (!have.size) return null;
  const left = missing(recipe, have);
  return <Pill tone={left ? 'skipped' : 'done'} icon={left ? 'basket' : 'check'} label={left ? `Need ${left} more` : 'Ready to make'} />;
}

// Leave-on time and time of day. `compact` (cards) keeps the time of day as its icon alone, read out in full.
function Facts({ recipe, compact }: { recipe: LibraryRecipe; compact?: boolean }) {
  const t = usePalette();
  return <View style={s.facts} accessible accessibilityLabel={`${recipe.leaveOnMinutes} minutes, ${times[recipe.timeOfDay]}`}>
    <Icon name="clock" size={14} color={t.muted} /><Text style={[s.fact, { color: t.muted }]}>{recipe.leaveOnMinutes} min</Text>
    <Icon name={timeIcon(recipe.timeOfDay)} size={14} color={t.muted} />
    {!compact && <Text style={[s.fact, { color: t.muted }]}>{times[recipe.timeOfDay]}</Text>}
  </View>;
}

function RecipeCard({ recipe, have, onPress, width }: { recipe: LibraryRecipe; have: Set<PantryId>; onPress: () => void; width: number }) {
  const t = usePalette();
  const hand = useHandwriting();
  const { scale, ...events } = usePressMotion(0.975);
  const color = goalColor(t, recipe.goal);
  return <Animated.View style={{ width, transform: [{ scale }] }}>
    <Pressable {...events} onPress={onPress} accessibilityRole="button" accessibilityLabel={recipe.name}
      accessibilityHint={`${goals[recipe.goal].label}. Leave on ${recipe.leaveOnMinutes} minutes.`}
      style={[s.card, { backgroundColor: t.surface, borderColor: t.dark ? t.line : 'transparent', boxShadow: t.shadow }]}>
      <View style={[s.cardArt, { backgroundColor: tint(color, t.dark ? 0.12 : 0.18) }]}>
        <Blob color={color} size={width * 0.78} variant={(hash(recipe.id) % 3) as 0 | 1 | 2} opacity={t.dark ? 0.2 : 0.4}
          style={{ left: width * 0.11, top: 4 }} />
        <MixSwatch recipe={recipe} size={Math.min(112, width * 0.62)} />
      </View>
      <View style={s.cardBody}>
        <Text style={[s.cardTitle, { color: t.ink }, hand]} numberOfLines={2}>{recipe.name}</Text>
        <View {...hidden} style={s.dots}>{recipe.ingredients.map(item => <Dot key={item.id} color={item.color} size={10} />)}</View>
        <Facts recipe={recipe} compact />
        <Readiness recipe={recipe} have={have} />
      </View>
    </Pressable>
  </Animated.View>;
}

function MixOfTheDay({ recipe, now, onPress }: { recipe: LibraryRecipe; now: Date; onPress: () => void }) {
  const t = usePalette();
  const { scale, ...events } = usePressMotion(0.985);
  const evening = isEvening(now);
  const color = goalColor(t, recipe.goal);
  return <Animated.View style={{ transform: [{ scale }] }}>
    <Pressable {...events} onPress={onPress} accessibilityRole="button" accessibilityLabel={`Mix of the day: ${recipe.name}`}
      style={[s.hero, { backgroundColor: t.surface, borderColor: t.dark ? t.line : 'transparent', boxShadow: t.shadow }]}>
      <View style={[s.heroArt, { backgroundColor: tint(color, t.dark ? 0.12 : 0.2) }]}>
        <Blob color={color} size={260} variant={0} opacity={t.dark ? 0.22 : 0.45} style={{ left: -60, top: -70 }} />
        <Blob color={t.sage} size={150} variant={2} opacity={t.dark ? 0.18 : 0.4} style={{ right: -40, bottom: -50 }} />
        <MixSwatch recipe={recipe} size={164} />
      </View>
      <View style={s.heroBody}>
        <Eyebrow hindi={evening ? 'आज शाम' : 'आज'} label={evening ? 'Mix for this evening' : 'Mix of the day'} />
        <Heading size="lg">{recipe.name}</Heading>
        {!!recipe.summary && <Copy muted>{recipe.summary}</Copy>}
        <Row style={{ marginTop: 4 }}><Facts recipe={recipe} /><EvidenceMeter grade={recipe.grade} /></Row>
      </View>
    </Pressable>
  </Animated.View>;
}

export function RecipeLibrary({ recipes, now, open }: { recipes: LibraryRecipe[]; now: Date; open: (id: string) => void }) {
  const t = usePalette();
  const { width, fontScale } = useWindowDimensions();
  const [goal, setGoal] = useState<SkinGoal>();
  const [have, setHave] = useState<Set<PantryId>>(new Set());
  const [frame, setFrame] = useState(0);
  const shown = useMemo(() => {
    const list = recipes.filter(item => !goal || item.goals.includes(goal));
    return have.size ? [...list].sort((a, b) => missing(a, have) - missing(b, have)) : list;
  }, [recipes, goal, have]);
  // Prefer a recipe for this part of the day, then rotate daily.
  const featured = useMemo(() => {
    const part = isEvening(now) ? 'pm' : 'am';
    const fit = shown.filter(item => item.timeOfDay === part || item.timeOfDay === 'either');
    const pool = fit.length ? fit : shown;
    const day = Math.floor((+now - now.getTimezoneOffset() * 60_000) / 86_400_000);
    return pool[day % Math.max(1, pool.length)];
  }, [shown, now]);
  const stocked = useMemo(() => [...new Map(recipes.flatMap(item => item.ingredients.map(i => [i.id, i] as const))).values()], [recipes]);
  const columns = width / fontScale >= 900 ? 3 : 2;
  const gap = 12;
  // Until the grid is measured, estimate from the window less the page padding.
  const cardWidth = ((frame || Math.min(width, 760) - 48) - gap * (columns - 1)) / columns;
  const toggle = (id: PantryId) => setHave(current => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  return <View style={{ gap: 24 }}>
    <Reveal delay={60}><View style={s.goals}>
      {(Object.keys(goals) as SkinGoal[]).map(key => <GoalTile key={key} goal={key} selected={goal === key}
        count={recipes.filter(item => item.goals.includes(key)).length} onPress={() => setGoal(goal === key ? undefined : key)} />)}
    </View></Reveal>
    {featured && <Reveal delay={100}><MixOfTheDay recipe={featured} now={now} onPress={() => open(featured.id)} /></Reveal>}
    <Reveal delay={140}><View style={{ gap: 10 }}>
      <Label icon="basket">What's in your kitchen?</Label>
      <Copy small muted>Tap what you have. Recipes you can make now come first.</Copy>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.shelf} contentContainerStyle={s.tokens}>
        {stocked.map(item => <Chip key={item.id} role="checkbox" label={item.name} selected={have.has(item.id)} onPress={() => toggle(item.id)}
          lead={<Dot color={item.color} ring={have.has(item.id) ? t.onInk : undefined} />} />)}
      </ScrollView>
    </View></Reveal>
    <View style={{ gap: 12 }}>
      <SectionTitle label={goal ? goals[goal].label : 'All goals'} title={`${shown.length} Tvacha recipes`} />
      <View style={[s.grid, { gap }]} onLayout={e => setFrame(e.nativeEvent.layout.width)}>
        {shown.map((item, i) => <Reveal key={item.id} delay={160 + i * 40}>
          <RecipeCard recipe={item} have={have} width={cardWidth} onPress={() => open(item.id)} /></Reveal>)}
      </View>
    </View>
  </View>;
}

// --- One Tvacha recipe.

function Stat({ icon, value, label }: { icon: IconName; value: string; label: string }) {
  const t = usePalette();
  return <View style={[s.stat, { backgroundColor: t.fill }]} accessible accessibilityLabel={`${label}: ${value}`}>
    <Icon name={icon} size={18} color={t.ink} />
    <Text style={[s.statValue, { color: t.ink }]}>{value}</Text>
    <Text style={[s.statLabel, { color: t.muted }]}>{label}</Text>
  </View>;
}

export function LibraryRecipeDetail({ recipe, pick, copy }: { recipe: LibraryRecipe; pick: () => void; copy: () => void }) {
  const t = usePalette();
  const hand = useHandwriting();
  return <>
    <View style={{ gap: 8 }}>
      <Eyebrow label={goals[recipe.goal].label} />
      <Reveal delay={50}><Heading size="xl">{recipe.name}</Heading></Reveal>
      {!!recipe.summary && <Copy muted>{recipe.summary}</Copy>}
      <Row>
        <Pill tone="reviewed" icon={goals[recipe.goal].icon} label="Tvacha recipe" />
        {recipe.draft && <Pill tone="personal" icon="edit" label="Draft · not reviewed" />}
      </Row>
    </View>
    <Reveal delay={90}><SwatchStudy recipe={recipe} /></Reveal>
    <Reveal delay={120}><View style={s.stats}>
      <Stat icon="clock" value={`${recipe.leaveOnMinutes} min`} label="Leave on" />
      <Stat icon="calendar" value={`${recipe.perWeek}× a week`} label="At most" />
      <Stat icon={timeIcon(recipe.timeOfDay)} value={times[recipe.timeOfDay]} label="Best" />
    </View></Reveal>
    <Notice>Not reviewed by a skin professional. Patch test first; stop if your skin reacts.</Notice>
    <Card>
      <Label icon="recipes">Ingredients</Label>
      {recipe.ingredients.map(item => <View key={item.id} style={s.line}>
        <Dot color={item.color} size={16} />
        <View style={{ flex: 1 }}><Copy>{item.name}</Copy></View>
        <Text style={[s.amount, { color: t.ink }]}>{amountLabel(item)}</Text>
      </View>)}
      <Copy small muted>Make it fresh for one use. Throw away what is left.</Copy>
    </Card>
    {recipe.cautions.length > 0 && <Card style={{ backgroundColor: tint(t.gold, t.dark ? 0.14 : 0.12) }}>
      <Label icon="alert">Before you start</Label>
      {recipe.cautions.map(text => <View key={text} style={s.line}>
        <View {...hidden} style={[s.skip, { backgroundColor: t.gold }]} /><View style={{ flex: 1 }}><Copy>{text}</Copy></View>
      </View>)}
    </Card>}
    <SectionTitle label={`${recipe.method.length} steps`} title="Make it" />
    <View style={{ gap: 10 }}>{recipe.method.map((line, i) => <Reveal key={i} delay={60 + i * 40}><View style={s.methodRow}>
      <View style={[s.methodNumber, { backgroundColor: tint(t.gold, t.dark ? 0.3 : 0.55) }]}>
        <Text style={[s.methodNumberText, { color: t.ink }, hand]}>{i + 1}</Text>
      </View>
      <View style={{ flex: 1, paddingTop: 4 }}><Copy>{line}</Copy></View>
    </View></Reveal>)}</View>
    <Card>
      <Label icon="sparkle">How we know</Label>
      <EvidenceMeter grade={recipe.grade} />
      <Copy>{grades[recipe.grade].detail}</Copy>
      <Label icon="leaf">Suits skin that feels</Label>
      <Row>{recipe.feels.map(feel => <Pill key={feel} tone="planned" label={feel} />)}</Row>
    </Card>
    {recipe.exclusions.length > 0 && <Card style={{ backgroundColor: tint(t.accent, t.dark ? 0.14 : 0.08) }}>
      <Label icon="alert">Skip this if you answer yes</Label>
      {recipe.exclusions.map(text => <View key={text} style={s.line}>
        <View {...hidden} style={[s.skip, { backgroundColor: t.accent }]} /><View style={{ flex: 1 }}><Copy>{text}</Copy></View>
      </View>)}
    </Card>}
    <Row>
      <Button label="Select ingredients for shopping" variant="accent" onPress={pick} />
      <Button label="Make a personal copy" icon="edit" onPress={copy} />
    </Row>
  </>;
}

const s = StyleSheet.create({
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  goal: { flex: 1, minHeight: 132, padding: 16, gap: 4, borderRadius: radius.card, borderWidth: 1.5, overflow: 'hidden' },
  goalTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  goalHint: { fontSize: 13, lineHeight: 18 },
  goalCount: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 6 },
  hero: { borderRadius: radius.card, borderWidth: 1, overflow: 'hidden' },
  heroArt: { height: 208, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  heroBody: { padding: 20, gap: 6 },
  shelf: { marginHorizontal: -20 },
  tokens: { flexDirection: 'row', gap: 8, paddingHorizontal: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { borderRadius: radius.card, borderWidth: 1, overflow: 'hidden' },
  cardArt: { height: 136, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  cardBody: { padding: 14, gap: 8 },
  cardTitle: { fontSize: 19, lineHeight: 24, fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 4 },
  facts: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  fact: { fontSize: 13, lineHeight: 18, marginRight: 6 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  meterBar: { width: 16, height: 6, borderRadius: 3 },
  meterText: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  studyLabel: { position: 'absolute' },
  studyName: { fontSize: 13, lineHeight: 17, fontWeight: '700' },
  studyAmount: { fontSize: 12, lineHeight: 16 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 14, paddingHorizontal: 8, borderRadius: radius.lg },
  statValue: { fontSize: 15, lineHeight: 20, fontWeight: '700', textAlign: 'center' },
  statLabel: { fontSize: 12, lineHeight: 16, textAlign: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  amount: { fontSize: 15, lineHeight: 22, fontWeight: '700' },
  methodRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  methodNumber: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  methodNumberText: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  skip: { width: 8, height: 8, borderRadius: 4 },
});
