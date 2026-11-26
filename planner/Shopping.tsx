import { useState } from 'react';
import { Platform } from 'react-native';
import { ChapterTitle } from './Journal';
import { dateKey, ingredientLabel, timeKey, validTime, type Recipe, type ShoppingItem } from './planner';
import { Button, Card, Check, Copy, Field, Heading, Notice, Row } from './ui';

export function IngredientPicker({ recipe, saving, add }: {
  recipe: Recipe; saving: boolean; add: (labels: string[]) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  return <>
    <Heading>Choose ingredients</Heading>
    <Copy>{recipe.name}</Copy>
    {recipe.ingredients.map((ingredient, i) => <Check key={i} label={ingredientLabel(ingredient)} checked={selected.includes(i)}
      onPress={() => setSelected(current => current.includes(i) ? current.filter(index => index !== i) : [...current, i])} />)}
    <Button label="Add selected to shopping list" disabled={saving || !selected.length}
      onPress={() => add(recipe.ingredients.filter((_, i) => selected.includes(i)).map(ingredientLabel))} />
  </>;
}

export default function Shopping({ items, now, reminder, saving, add, check, setReminder }: {
  items: ShoppingItem[]; now: Date; reminder?: number; saving: boolean;
  add: (label: string, done: () => void) => void; check: (id: number) => void;
  setReminder: (date: number | undefined, done: () => void) => void;
}) {
  const [label, setLabel] = useState('');
  const [editing, setEditing] = useState(false);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  const scheduled = reminder !== undefined && reminder > now.getTime() ? new Date(reminder) : undefined;

  function edit() {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    setDay(dateKey(scheduled ?? tomorrow));
    setTime(scheduled ? timeKey(scheduled) : '10:00');
    setEditing(true);
  }

  function save() {
    const date = new Date(`${day}T${time}:00`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !validTime(time) || !Number.isFinite(+date) ||
      dateKey(date) !== day || timeKey(date) !== time || +date <= Date.now()) {
      setError('Enter a valid future date and time.');
      return;
    }
    setReminder(+date, () => { setEditing(false); setError(''); });
  }

  return <>
    <ChapterTitle title="Shopping list" folio="04" />
    {items.length === 0 && <Copy>No shopping items yet.</Copy>}
    {items.map(item => <Check key={item.id} label={item.label} checked={item.checked} disabled={saving} onPress={() => check(item.id)} />)}
    <Card>
      <Field label="Shopping item" value={label} onChange={setLabel} />
      <Button label="Add item" disabled={saving || !label.trim()} onPress={() => add(label.trim(), () => setLabel(''))} />
    </Card>
    {Platform.OS === 'web' ? <Copy>Phone reminders are not available in the browser.</Copy> : <Card>
      <Copy>{scheduled ? `Shopping reminder: ${dateKey(scheduled)} · ${timeKey(scheduled)}` : 'No upcoming shopping reminder'}</Copy>
      {editing ? <>
        <Field label="Shopping date (YYYY-MM-DD)" value={day} onChange={setDay} maxLength={10} />
        <Field label="Shopping time (HH:MM)" value={time} onChange={setTime} maxLength={5} />
        {!!error && <Notice>{error}</Notice>}
        <Row><Button label="Save shopping reminder" disabled={saving} onPress={save} />
          <Button label="Cancel" disabled={saving} onPress={() => { setEditing(false); setError(''); }} /></Row>
      </> : <Row>
        <Button label={scheduled ? 'Change shopping reminder' : 'Set shopping reminder'} disabled={saving} onPress={edit} />
        {scheduled && <Button label="Turn off shopping reminder" disabled={saving} onPress={() => setReminder(undefined, () => {})} />}
      </Row>}
    </Card>}
  </>;
}
