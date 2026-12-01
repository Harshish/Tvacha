import { StyleSheet, Text, View } from 'react-native';

import { amountLabel, goals, grades, times, type LibraryRecipe } from '@/domain/library';
import { Reveal } from '@/motion';
import { tint, useHandwriting, usePalette } from '@/theme';
import {
  Button,
  Card,
  Copy,
  Eyebrow,
  Heading,
  hidden,
  Label,
  Notice,
  Pill,
  Row,
  SectionTitle,
} from '@/ui';

import { goalIcon, timeIcon } from './goalStyle';
import { Dot, EvidenceMeter, Stat } from './RecipeFacts';
import { SwatchStudy } from './SwatchStudy';

// One Tvacha recipe: what goes in, how to make it, what to know first and how we know it works.
export function LibraryRecipeDetail({
  recipe,
  pick,
  copy,
}: {
  recipe: LibraryRecipe;
  pick: () => void;
  copy: () => void;
}) {
  const t = usePalette();
  const hand = useHandwriting();
  return (
    <>
      <View style={{ gap: 8 }}>
        <Eyebrow label={goals[recipe.goal].label} />
        <Reveal delay={50}>
          <Heading size="xl">{recipe.name}</Heading>
        </Reveal>
        {!!recipe.summary && <Copy muted>{recipe.summary}</Copy>}
        <Row>
          <Pill tone="reviewed" icon={goalIcon(recipe.goal)} label="Tvacha recipe" />
          {recipe.draft && <Pill tone="personal" icon="edit" label="Draft · not reviewed" />}
        </Row>
      </View>
      <Reveal delay={90}>
        <SwatchStudy recipe={recipe} />
      </Reveal>
      <Reveal delay={120}>
        <View style={s.stats}>
          <Stat icon="clock" value={`${recipe.leaveOnMinutes} min`} label="Leave on" />
          <Stat icon="calendar" value={`${recipe.perWeek}× a week`} label="At most" />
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
      {recipe.cautions.length > 0 && (
        <BulletCard
          icon="alert"
          title="Before you start"
          items={recipe.cautions}
          color={t.gold}
          wash={t.dark ? 0.14 : 0.12}
        />
      )}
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
      <Card>
        <Label icon="sparkle">How we know</Label>
        <EvidenceMeter grade={recipe.grade} />
        <Copy>{grades[recipe.grade].detail}</Copy>
        <Label icon="leaf">Suits skin that feels</Label>
        <Row>
          {recipe.feels.map(feel => (
            <Pill key={feel} tone="planned" label={feel} />
          ))}
        </Row>
      </Card>
      {recipe.exclusions.length > 0 && (
        <BulletCard
          icon="alert"
          title="Skip this if you answer yes"
          items={recipe.exclusions}
          color={t.accent}
          wash={t.dark ? 0.14 : 0.08}
        />
      )}
      <Row>
        <Button label="Select ingredients for shopping" variant="accent" onPress={pick} />
        <Button label="Make a personal copy" icon="edit" onPress={copy} />
      </Row>
    </>
  );
}

// A tinted card listing short points, each behind a coloured bullet.
function BulletCard({
  icon,
  title,
  items,
  color,
  wash,
}: {
  icon: 'alert';
  title: string;
  items: string[];
  color: string;
  wash: number;
}) {
  return (
    <Card style={{ backgroundColor: tint(color, wash) }}>
      <Label icon={icon}>{title}</Label>
      {items.map(text => (
        <View key={text} style={s.line}>
          <View {...hidden} style={[s.bullet, { backgroundColor: color }]} />
          <View style={{ flex: 1 }}>
            <Copy>{text}</Copy>
          </View>
        </View>
      ))}
    </Card>
  );
}

const s = StyleSheet.create({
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
  bullet: { width: 8, height: 8, borderRadius: 4 },
});
