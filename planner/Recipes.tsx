import { useState } from 'react';
import { ingredientLabel, type Recipe, type ReviewedRecipe } from './planner';
import { Button, Card, Copy, Field, Heading, Notice } from './ui';

export function RecipeDetails({ recipe }: { recipe: Recipe | ReviewedRecipe }) {
  const review = 'review' in recipe ? recipe.review : undefined;
  return <>
    <Heading>{recipe.name}</Heading>
    <Copy>{review ? 'Reviewed recipe' : 'Personal recipe · Not reviewed by Tvacha'}</Copy>
    {recipe.ingredients.length > 0 && <Copy>Ingredients</Copy>}
    {recipe.ingredients.map((ingredient, index) => <Copy key={index}>{ingredientLabel(ingredient)}</Copy>)}
    {!!recipe.instructions && <><Copy>Instructions</Copy><Copy>{recipe.instructions}</Copy></>}
    {review && <>
      <Copy>Traditional use</Copy><Copy>{review.traditionalUse}</Copy>
      <Copy>Evidence in humans</Copy><Copy>{review.humanEvidence}</Copy>
      <Copy>When to stop</Copy><Copy>{review.stopInstructions}</Copy>
    </>}
  </>;
}

export function RecipeEditor({ recipe, saving, save, copy }: {
  recipe: Recipe; saving: boolean; save: (recipe: Recipe) => void; copy?: boolean;
}) {
  const [draft, setDraft] = useState(recipe);
  const [error, setError] = useState('');
  const update = (patch: Partial<Recipe>) => setDraft(current => ({ ...current, ...patch }));

  function submit() {
    const name = draft.name.trim();
    const ingredients = draft.ingredients.map(item => ({ name: item.name.trim(), amount: item.amount.trim() }));
    if (!name || ingredients.some(item => !item.name)) {
      setError('Name the recipe and each ingredient. Amounts are optional.');
      return;
    }
    setError('');
    save({ ...draft, name, ingredients, instructions: draft.instructions.trim() });
  }

  return <>
    <Heading>{copy ? 'Make a personal copy' : recipe.name ? 'Edit personal recipe' : 'Create personal recipe'}</Heading>
    {copy && <Copy>Changes are saved as a personal recipe, not reviewed by Tvacha.</Copy>}
    <Field label="Recipe name" value={draft.name} onChange={name => update({ name })} />
    {draft.ingredients.map((ingredient, index) => <Card key={index}>
      <Field label={`Ingredient ${index + 1} name`} value={ingredient.name}
        onChange={name => update({ ingredients: draft.ingredients.map((item, i) => i === index ? { ...item, name } : item) })} />
      <Field label={`Ingredient ${index + 1} amount`} value={ingredient.amount}
        onChange={amount => update({ ingredients: draft.ingredients.map((item, i) => i === index ? { ...item, amount } : item) })} />
      <Button label={`Remove ingredient ${index + 1}`} onPress={() => update({ ingredients: draft.ingredients.filter((_, i) => i !== index) })} />
    </Card>)}
    <Button label="Add ingredient" onPress={() => update({ ingredients: [...draft.ingredients, { name: '', amount: '' }] })} />
    <Field label="Instructions" value={draft.instructions} onChange={instructions => update({ instructions })} multiline maxLength={4000} />
    {!!error && <Notice>{error}</Notice>}
    <Button label="Save recipe" onPress={submit} disabled={saving} />
  </>;
}