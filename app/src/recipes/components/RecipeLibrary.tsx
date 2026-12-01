import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { appName } from '@/brand/identity';
import { Reveal } from '@/motion';
import { usePalette } from '@/theme';
import { Chip, Copy, Label, SectionTitle } from '@/ui';

import { goals, skinGoals, type LibraryRecipe } from '../library';
import { GoalTile } from './GoalTile';
import { MixOfTheDay } from './MixOfTheDay';
import { RecipeCard } from './RecipeCard';
import { Dot } from './RecipeFacts';
import { useLibraryBrowser } from './useLibraryBrowser';

const gap = 12;
// Windows this wide (in text-scaled points) get three columns.
const threeColumns = 900;
// Before the grid reports its width: the window, capped, less the page padding.
const estimatedFrame = (width: number) => Math.min(width, 760) - 48;

// The Tvacha library on the Recipes tab: goals to filter by, the mix of the day, a kitchen shelf and the grid.
export function RecipeLibrary({
  recipes,
  now,
  open,
}: {
  recipes: LibraryRecipe[];
  now: Date;
  open: (id: string) => void;
}) {
  const t = usePalette();
  const { width, fontScale } = useWindowDimensions();
  const browser = useLibraryBrowser(recipes, now);
  const { goal, have, shown, featured } = browser;
  const [frame, setFrame] = useState(0);
  const columns = width / fontScale >= threeColumns ? 3 : 2;
  const cardWidth = ((frame || estimatedFrame(width)) - gap * (columns - 1)) / columns;
  return (
    <View style={{ gap: 24 }}>
      <Reveal delay={60}>
        <View style={s.goals}>
          {skinGoals.map(key => (
            <GoalTile
              key={key}
              goal={key}
              selected={goal === key}
              count={recipes.filter(item => item.goal === key).length}
              onPress={() => browser.toggleGoal(key)}
            />
          ))}
        </View>
      </Reveal>
      {featured && (
        <Reveal delay={100}>
          <MixOfTheDay recipe={featured} now={now} onPress={() => open(featured.id)} />
        </Reveal>
      )}
      <Reveal delay={140}>
        <View style={{ gap: 10 }}>
          <Label icon="basket">{"What's in your kitchen?"}</Label>
          <Copy small muted>
            Tap what you have. Recipes you can make now come first.
          </Copy>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.shelf}
            contentContainerStyle={s.tokens}
          >
            {browser.stocked.map(item => (
              <Chip
                key={item.id}
                role="checkbox"
                label={item.name}
                selected={have.has(item.id)}
                onPress={() => browser.toggleIngredient(item.id)}
                lead={<Dot color={item.color} ring={have.has(item.id) ? t.onInk : undefined} />}
              />
            ))}
          </ScrollView>
        </View>
      </Reveal>
      <View style={{ gap: 12 }}>
        <SectionTitle
          label={goal ? goals[goal].label : 'All goals'}
          title={`${shown.length} ${appName} recipes`}
        />
        <View style={[s.grid, { gap }]} onLayout={e => setFrame(e.nativeEvent.layout.width)}>
          {shown.map((item, i) => (
            <Reveal key={item.id} delay={160 + i * 40}>
              <RecipeCard
                recipe={item}
                have={have}
                width={cardWidth}
                onPress={() => open(item.id)}
              />
            </Reveal>
          ))}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  goals: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  shelf: { marginHorizontal: -20 },
  tokens: { flexDirection: 'row', gap: 8, paddingHorizontal: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
