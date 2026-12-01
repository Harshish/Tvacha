import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Companion } from '@/brand/Companion';
import { appName } from '@/brand/identity';
import { Reveal } from '@/motion';
import { tint, useHandwriting, usePalette } from '@/theme';
import { Card, Copy, Eyebrow, Heading, Label, Notice, Pill, Row, SectionTitle } from '@/ui';

import { amountLabel, goals, times, type LibraryRecipe } from '../library';
import { goalIcon, timeIcon } from './goalStyle';
import { Dot, Stat } from './RecipeFacts';
import { SwatchStudy } from './SwatchStudy';

// One Tvacha recipe: what goes in and how to make it.
export function LibraryRecipeDetail({ recipe }: { recipe: LibraryRecipe }) {
  const t = usePalette();
  const hand = useHandwriting();
  const { width } = useWindowDimensions();
  return (
    <>
      <View style={{ gap: 8 }}>
        <View style={s.titleRow}>
          <View style={s.title}>
            <Eyebrow label={goals[recipe.goal].label} />
            <Reveal delay={50}>
              <Heading size="xl">{recipe.name}</Heading>
            </Reveal>
          </View>
          {/* Mor reads the recipe along with you. */}
          <Companion size={width < 440 ? 84 : 108} pose="read" unfurl style={s.mor} />
        </View>
        {!!recipe.summary && <Copy muted>{recipe.summary}</Copy>}
        <Row>
          <Pill tone="reviewed" icon={goalIcon(recipe.goal)} label={`${appName} recipe`} />
        </Row>
      </View>
      <Reveal delay={90}>
        <SwatchStudy recipe={recipe} />
      </Reveal>
      <Reveal delay={120}>
        <View style={s.stats}>
          <Stat icon="clock" value={`${recipe.leaveOnMinutes} min`} label="Leave on" />
          <Stat icon={timeIcon(recipe.timeOfDay)} value={times[recipe.timeOfDay]} label="Best" />
        </View>
      </Reveal>
      <Notice>
        Not reviewed by a skin professional. Patch test first; stop if your skin reacts.
      </Notice>
      <Card>
        <Label icon="recipes">Ingredients</Label>
        {recipe.ingredients.map(item => (
          <View key={item.id} style={s.line}>
            <Dot color={item.color} size={16} />
            <View style={{ flex: 1 }}>
              <Copy>{item.name}</Copy>
            </View>
            <Text style={[s.amount, { color: t.ink }]}>{amountLabel(item)}</Text>
          </View>
        ))}
        <Copy small muted>
          Make it fresh for one use. Throw away what is left.
        </Copy>
      </Card>
      <SectionTitle label={`${recipe.method.length} steps`} title="Make it" />
      <View style={{ gap: 10 }}>
        {recipe.method.map((line, i) => (
          <Reveal key={i} delay={60 + i * 40}>
            <View style={s.methodRow}>
              <View
                style={[s.methodNumber, { backgroundColor: tint(t.gold, t.dark ? 0.3 : 0.55) }]}
              >
                <Text style={[s.methodNumberText, { color: t.ink }, hand]}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1, paddingTop: 4 }}>
                <Copy>{line}</Copy>
              </View>
            </View>
          </Reveal>
        ))}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  title: { flex: 1, gap: 8 },
  mor: { flexShrink: 0 },
  stats: { flexDirection: 'row', gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  amount: { fontSize: 15, lineHeight: 22, fontWeight: '700' },
  methodRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  methodNumber: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodNumberText: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
});
