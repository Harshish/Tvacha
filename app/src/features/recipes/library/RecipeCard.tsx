import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { goals, type LibraryRecipe, type PantryId } from '@/domain/library';
import { usePressMotion } from '@/motion';
import { radius, tint, useHandwriting, usePalette } from '@/theme';
import { Blob, hidden, type BlobVariant } from '@/ui';

import { goalColor } from './goalStyle';
import { MixSwatch } from './MixSwatch';
import { Dot, Facts, Readiness } from './RecipeFacts';
import { hash } from './swatchArt';

// A Tvacha recipe in the library grid.
export function RecipeCard({
  recipe,
  have,
  onPress,
  width,
}: {
  recipe: LibraryRecipe;
  have: Set<PantryId>;
  onPress: () => void;
  width: number;
}) {
  const t = usePalette();
  const hand = useHandwriting();
  const { scale, ...events } = usePressMotion(0.975);
  const color = goalColor(t, recipe.goal);
  return (
    <Animated.View style={{ width, transform: [{ scale }] }}>
      <Pressable
        {...events}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={recipe.name}
        accessibilityHint={`${goals[recipe.goal].label}. Leave on ${recipe.leaveOnMinutes} minutes.`}
        style={[
          s.card,
          {
            backgroundColor: t.surface,
            borderColor: t.dark ? t.line : 'transparent',
            boxShadow: t.shadow,
          },
        ]}
      >
        <View style={[s.art, { backgroundColor: tint(color, t.dark ? 0.12 : 0.18) }]}>
          <Blob
            color={color}
            size={width * 0.78}
            variant={(hash(recipe.id) % 3) as BlobVariant}
            opacity={t.dark ? 0.2 : 0.4}
            style={{ left: width * 0.11, top: 4 }}
          />
          <MixSwatch recipe={recipe} size={Math.min(112, width * 0.62)} />
        </View>
        <View style={s.body}>
          <Text style={[s.title, { color: t.ink }, hand]} numberOfLines={2}>
            {recipe.name}
          </Text>
          <View {...hidden} style={s.dots}>
            {recipe.ingredients.map(item => (
              <Dot key={item.id} color={item.color} size={10} />
            ))}
          </View>
          <Facts recipe={recipe} compact />
          <Readiness recipe={recipe} have={have} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: 1, overflow: 'hidden' },
  art: { height: 136, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  body: { padding: 14, gap: 8 },
  title: { fontSize: 19, lineHeight: 24, fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 4 },
});
