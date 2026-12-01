import { StyleSheet, Text, View } from 'react-native';

import { ingredientLabel, recipeKind } from '@/domain/recipes';
import type { AnyRecipe } from '@/domain/types';
import { Reveal } from '@/motion';
import { tint, usePalette } from '@/theme';
import { Card, Copy, Eyebrow, Heading, Icon, Label, Pill, type IconName } from '@/ui';

// How each kind of recipe is labelled.
const kindPills = {
  tvacha: {
    tone: 'reviewed',
    icon: 'recipes',
    label: 'Tvacha recipe · Not reviewed by a skin professional',
  },
  reviewed: { tone: 'reviewed', icon: 'sparkle', label: 'Reviewed recipe' },
  personal: { tone: 'personal', icon: 'edit', label: 'Personal recipe · Not reviewed by Tvacha' },
} as const;

// A recipe's ingredients, instructions and, for a reviewed one, its review. `nested` fits it inside a step card.
export function RecipeDetails({ recipe, nested }: { recipe: AnyRecipe; nested?: boolean }) {
  const t = usePalette();
  const review = 'review' in recipe ? recipe.review : undefined;
  const body = (
    <>
      {recipe.ingredients.length > 0 && (
        <View style={s.block}>
          <Label icon="recipes">Ingredients</Label>
          {recipe.ingredients.map((ingredient, index) => (
            <View key={index} style={s.ingredient}>
              <View aria-hidden style={[s.bullet, { backgroundColor: t.sage }]} />
              <View style={{ flex: 1 }}>
                <Copy>{ingredientLabel(ingredient)}</Copy>
              </View>
            </View>
          ))}
        </View>
      )}
      {!!recipe.instructions && (
        <View style={s.block}>
          <Label icon="book">Instructions</Label>
          <Copy>{recipe.instructions}</Copy>
        </View>
      )}
      {review && (
        <View style={{ gap: 10 }}>
          <ReviewNote icon="book" title="Traditional use" text={review.traditionalUse} />
          <ReviewNote icon="sparkle" title="Evidence in humans" text={review.humanEvidence} />
          <ReviewNote icon="alert" title="When to stop" text={review.stopInstructions} warn />
        </View>
      )}
    </>
  );
  return (
    <View style={{ gap: 12 }}>
      {nested ? (
        <Heading size="sm">{recipe.name}</Heading>
      ) : (
        <View style={{ gap: 8 }}>
          <Eyebrow label="Recipe" />
          <Reveal delay={50}>
            <Heading size="xl">{recipe.name}</Heading>
          </Reveal>
        </View>
      )}
      <Pill {...kindPills[recipeKind(recipe)]} />
      {nested ? (
        <View style={[s.inset, { backgroundColor: t.fill, borderColor: 'transparent' }]}>
          {body}
        </View>
      ) : (
        <Card>{body}</Card>
      )}
    </View>
  );
}

function ReviewNote({
  icon,
  title,
  text,
  warn,
}: {
  icon: IconName;
  title: string;
  text: string;
  warn?: boolean;
}) {
  const t = usePalette();
  return (
    <View style={[s.note, { backgroundColor: warn ? tint(t.accent, 0.1) : t.fill }]}>
      <Icon name={icon} size={20} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.noteTitle, { color: t.ink }]}>{title}</Text>
        <Copy>{text}</Copy>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  block: { gap: 8 },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bullet: { width: 8, height: 8, borderRadius: 4 },
  inset: { gap: 12, padding: 16, borderRadius: 18, borderWidth: 1 },
  note: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 18 },
  noteTitle: { fontSize: 15, lineHeight: 22, fontWeight: '700' },
});
