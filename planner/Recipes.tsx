import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { tint, usePalette } from './brand';
import { Icon, type IconName } from './Icons';
import { Eyebrow } from './Journal';
import { Reveal } from './motion';
import { clock, ingredientLabel, parseClock, recipeKind, type Recipe, type ReviewedRecipe } from './planner';
import { Button, Card, Copy, Field, Heading, Label, Notice, Pill, Row, SectionTitle } from './ui';

export function RecipeDetails({ recipe, nested }: { recipe: Recipe | ReviewedRecipe; nested?: boolean }) {
  const t = usePalette();
  const review = 'review' in recipe ? recipe.review : undefined;
  const body = <>
    {recipe.ingredients.length > 0 && <View style={s.block}>
      <Label icon="recipes">Ingredients</Label>
      {recipe.ingredients.map((ingredient, index) => <View key={index} style={s.ingredient}>
        <View aria-hidden style={[s.bullet, { backgroundColor: t.sage }]} />
        <View style={{ flex: 1 }}><Copy>{ingredientLabel(ingredient)}</Copy></View>
      </View>)}
    </View>}
    {!!recipe.instructions && <View style={s.block}><Label icon="book">Instructions</Label><Copy>{recipe.instructions}</Copy></View>}
    {review && <View style={{ gap: 10 }}>
      <ReviewNote icon="book" title="Traditional use" text={review.traditionalUse} />
      <ReviewNote icon="sparkle" title="Evidence in humans" text={review.humanEvidence} />
      <ReviewNote icon="alert" title="When to stop" text={review.stopInstructions} warn />
    </View>}
  </>;
  return <View style={{ gap: 12 }}>
    {nested ? <Heading size="sm">{recipe.name}</Heading> : <View style={{ gap: 8 }}>
      <Eyebrow label="Recipe" />
      <Reveal delay={50}><Heading size="xl">{recipe.name}</Heading></Reveal>
    </View>}
    <Pill {...pills[recipeKind(recipe)]} />
    {nested ? <View style={[s.inset, { backgroundColor: t.fill, borderColor: 'transparent' }]}>{body}</View> : <Card>{body}</Card>}
  </View>;
}

const pills = {
  tvacha: { tone: 'reviewed', icon: 'recipes', label: 'Tvacha recipe · Not reviewed by a skin professional' },
  reviewed: { tone: 'reviewed', icon: 'sparkle', label: 'Reviewed recipe' },
  personal: { tone: 'personal', icon: 'edit', label: 'Personal recipe · Not reviewed by Tvacha' },
} as const;

function ReviewNote({ icon, title, text, warn }: { icon: IconName; title: string; text: string; warn?: boolean }) {
  const t = usePalette();
  return <View style={[s.note, { backgroundColor: warn ? tint(t.accent, 0.1) : t.fill }]}>
    <Icon name={icon} size={20} />
    <View style={{ flex: 1, gap: 2 }}><Text style={[s.noteTitle, { color: t.ink }]}>{title}</Text><Copy>{text}</Copy></View>
  </View>;
}

export function RecipeEditor({ recipe, saving, save, copy }: {
  recipe: Recipe; saving: boolean; save: (recipe: Recipe) => void; copy?: boolean;
}) {
  const t = usePalette();
  const [draft, setDraft] = useState(recipe);
  const [leaveOn, setLeaveOn] = useState(recipe.leaveOn ? clock(recipe.leaveOn) : '');
  const [error, setError] = useState('');
  const update = (patch: Partial<Recipe>) => setDraft(current => ({ ...current, ...patch }));

  function submit() {
    const name = draft.name.trim();
    const ingredients = draft.ingredients.map(item => ({ name: item.name.trim(), amount: item.amount.trim() }));
    if (!name || ingredients.some(item => !item.name)) {
      setError('Name the recipe and each ingredient. Amounts are optional.');
      return;
    }
    const seconds = leaveOn.trim() ? parseClock(leaveOn) : undefined;
    if (leaveOn.trim() && !seconds) {
      setError('Enter a leave-on time in m:ss, such as 10:00, or leave it empty.');
      return;
    }
    setError('');
    save({ ...draft, name, ingredients, instructions: draft.instructions.trim(), leaveOn: seconds });
  }

  return <>
    <View style={{ gap: 8 }}>
      <Eyebrow label={copy ? 'Personal copy' : 'Recipe'} />
      <Heading size="xl">{copy ? 'Make a personal copy' : recipe.name ? 'Edit personal recipe' : 'Create personal recipe'}</Heading>
      {copy && <Copy muted>Changes are saved as a personal recipe, not reviewed by Tvacha.</Copy>}
    </View>
    <Card><Field label="Recipe name" icon="recipes" value={draft.name} onChange={name => update({ name })} /></Card>
    <SectionTitle label="Step 1" title="Ingredients" />
    {draft.ingredients.length === 0 && <Copy muted>No ingredients yet. Amounts are optional.</Copy>}
    {draft.ingredients.map((ingredient, index) => <Reveal key={index}><Card>
      <View style={s.ingredientHead}>
        <View style={[s.number, { backgroundColor: tint(t.sage, t.wash + 0.1) }]}><Text style={[s.numberText, { color: t.ink }]}>{String(index + 1).padStart(2, '0')}</Text></View>
        <Label>Ingredient</Label>
        <View style={{ flex: 1 }} />
        <Button label="Remove" icon="trash" variant="ghost" accessibilityLabel={`Remove ingredient ${index + 1}`}
          onPress={() => update({ ingredients: draft.ingredients.filter((_, i) => i !== index) })} />
      </View>
      <View style={s.pair}>
        <View style={{ flex: 2, minWidth: 180 }}><Field label={`Ingredient ${index + 1} name`} value={ingredient.name}
          onChange={name => update({ ingredients: draft.ingredients.map((item, i) => i === index ? { ...item, name } : item) })} /></View>
        <View style={{ flex: 1, minWidth: 140 }}><Field label={`Ingredient ${index + 1} amount`} value={ingredient.amount}
          onChange={amount => update({ ingredients: draft.ingredients.map((item, i) => i === index ? { ...item, amount } : item) })} /></View>
      </View>
    </Card></Reveal>)}
    <Row><Button label="Add ingredient" icon="plus" onPress={() => update({ ingredients: [...draft.ingredients, { name: '', amount: '' }] })} /></Row>
    <SectionTitle label="Step 2" title="Method" />
    <Card>
      <Field label="Instructions" value={draft.instructions} onChange={instructions => update({ instructions })} multiline maxLength={4000} />
      <Field label="Leave-on time (m:ss)" icon="clock" placeholder="Optional" value={leaveOn} maxLength={5} onChange={setLeaveOn} />
      <Copy small muted>A routine step that uses this recipe runs for this long, unless the step has a timer of its own.</Copy>
    </Card>
    {!!error && <Notice>{error}</Notice>}
    <Button primary="save" label="Save recipe" block onPress={submit} disabled={saving} />
  </>;
}

const s = StyleSheet.create({
  block: { gap: 8 },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bullet: { width: 8, height: 8, borderRadius: 4 },
  inset: { gap: 12, padding: 16, borderRadius: 18, borderWidth: 1 },
  note: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 18 },
  noteTitle: { fontSize: 15, lineHeight: 22, fontWeight: '700' },
  ingredientHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
