import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ingredientLabel } from '@/domain/recipes';
import type { AnyRecipe } from '@/domain/types';
import { Button, Card, Check, Eyebrow, Heading, Label, Meta } from '@/ui';

// Choose which of a recipe's ingredients go on the shopping list.
export function IngredientPicker({
  recipe,
  saving,
  add,
}: {
  recipe: AnyRecipe;
  saving: boolean;
  add: (labels: string[]) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const all = selected.length === recipe.ingredients.length;
  const toggle = (i: number) =>
    setSelected(current =>
      current.includes(i) ? current.filter(index => index !== i) : [...current, i],
    );
  return (
    <>
      <View style={{ gap: 8 }}>
        <Eyebrow label="Shopping" />
        <Heading size="xl">Choose ingredients</Heading>
        <Meta icon="recipes">{recipe.name}</Meta>
      </View>
      <Card flush>
        <View style={s.head}>
          <Label>{`${selected.length} of ${recipe.ingredients.length} selected`}</Label>
          <Button
            label={all ? 'Clear all' : 'Select all'}
            variant="ghost"
            accessibilityLabel={all ? 'Clear all ingredients' : 'Select all ingredients'}
            onPress={() => setSelected(all ? [] : recipe.ingredients.map((_, i) => i))}
          />
        </View>
        {recipe.ingredients.map((ingredient, i) => (
          <Check
            key={i}
            label={ingredientLabel(ingredient)}
            checked={selected.includes(i)}
            onPress={() => toggle(i)}
          />
        ))}
      </Card>
      <Button
        label="Add selected to shopping list"
        icon="basket"
        variant="solid"
        block
        disabled={saving || !selected.length}
        onPress={() =>
          add(recipe.ingredients.filter((_, i) => selected.includes(i)).map(ingredientLabel))
        }
      />
    </>
  );
}

const s = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    padding: 12,
    paddingLeft: 18,
  },
});
