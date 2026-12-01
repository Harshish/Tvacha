import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { validateRecipe } from '@/domain/recipes';
import { clock } from '@/domain/timer';
import type { Ingredient, Recipe } from '@/domain/types';
import { Reveal } from '@/motion';
import { tint, usePalette } from '@/theme';
import {
  Button,
  Card,
  Copy,
  Eyebrow,
  Field,
  Heading,
  Label,
  Notice,
  Row,
  SectionTitle,
} from '@/ui';

// Personal recipe form, for a new recipe, an edit or a personal `copy` of a supplied one.
export function RecipeEditor({
  recipe,
  saving,
  save,
  copy,
}: {
  recipe: Recipe;
  saving: boolean;
  save: (recipe: Recipe) => void;
  copy?: boolean;
}) {
  const [draft, setDraft] = useState(recipe);
  const [leaveOn, setLeaveOn] = useState(recipe.leaveOn ? clock(recipe.leaveOn) : '');
  const [error, setError] = useState('');
  const update = (patch: Partial<Recipe>) => setDraft(current => ({ ...current, ...patch }));
  const setIngredients = (ingredients: Ingredient[]) => update({ ingredients });
  const editIngredient = (index: number, patch: Partial<Ingredient>) =>
    setIngredients(
      draft.ingredients.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );

  function submit() {
    const result = validateRecipe({ ...draft, leaveOnText: leaveOn });
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    setError('');
    save(result.recipe);
  }

  const title = copy
    ? 'Make a personal copy'
    : recipe.name
      ? 'Edit personal recipe'
      : 'Create personal recipe';
  return (
    <>
      <View style={{ gap: 8 }}>
        <Eyebrow label={copy ? 'Personal copy' : 'Recipe'} />
        <Heading size="xl">{title}</Heading>
        {copy && <Copy muted>Changes are saved as a personal recipe, not reviewed by Tvacha.</Copy>}
      </View>
      <Card>
        <Field
          label="Recipe name"
          icon="recipes"
          value={draft.name}
          onChange={name => update({ name })}
        />
      </Card>
      <SectionTitle label="Step 1" title="Ingredients" />
      {draft.ingredients.length === 0 && (
        <Copy muted>No ingredients yet. Amounts are optional.</Copy>
      )}
      {draft.ingredients.map((ingredient, index) => (
        <Reveal key={index}>
          <IngredientCard
            index={index}
            ingredient={ingredient}
            edit={patch => editIngredient(index, patch)}
            remove={() => setIngredients(draft.ingredients.filter((_, i) => i !== index))}
          />
        </Reveal>
      ))}
      <Row>
        <Button
          label="Add ingredient"
          icon="plus"
          onPress={() => setIngredients([...draft.ingredients, { name: '', amount: '' }])}
        />
      </Row>
      <SectionTitle label="Step 2" title="Method" />
      <Card>
        <Field
          label="Instructions"
          value={draft.instructions}
          onChange={instructions => update({ instructions })}
          multiline
          maxLength={4000}
        />
        <Field
          label="Leave-on time (m:ss)"
          icon="clock"
          placeholder="Optional"
          value={leaveOn}
          maxLength={5}
          onChange={setLeaveOn}
        />
        <Copy small muted>
          A routine step that uses this recipe runs for this long, unless the step has a timer of
          its own.
        </Copy>
      </Card>
      {!!error && <Notice>{error}</Notice>}
      <Button primary="save" label="Save recipe" block onPress={submit} disabled={saving} />
    </>
  );
}

function IngredientCard({
  index,
  ingredient,
  edit,
  remove,
}: {
  index: number;
  ingredient: Ingredient;
  edit: (patch: Partial<Ingredient>) => void;
  remove: () => void;
}) {
  const t = usePalette();
  const number = index + 1;
  return (
    <Card>
      <View style={s.head}>
        <View style={[s.number, { backgroundColor: tint(t.sage, t.wash + 0.1) }]}>
          <Text style={[s.numberText, { color: t.ink }]}>{String(number).padStart(2, '0')}</Text>
        </View>
        <Label>Ingredient</Label>
        <View style={{ flex: 1 }} />
        <Button
          label="Remove"
          icon="trash"
          variant="ghost"
          accessibilityLabel={`Remove ingredient ${number}`}
          onPress={remove}
        />
      </View>
      <View style={s.pair}>
        <View style={{ flex: 2, minWidth: 180 }}>
          <Field
            label={`Ingredient ${number} name`}
            value={ingredient.name}
            onChange={name => edit({ name })}
          />
        </View>
        <View style={{ flex: 1, minWidth: 140 }}>
          <Field
            label={`Ingredient ${number} amount`}
            value={ingredient.amount}
            onChange={amount => edit({ amount })}
          />
        </View>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
