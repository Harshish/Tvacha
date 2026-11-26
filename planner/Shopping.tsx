import { Fragment, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { usePalette } from './brand';
import { ChapterTitle, Eyebrow } from './Journal';
import { Reveal } from './motion';
import { dateKey, ingredientLabel, timeKey, validTime, type Recipe, type ShoppingItem } from './planner';
import { Button, Card, Check, Copy, Field, Heading, Label, Meta, Notice, Row } from './ui';
import { EmptyState, Meter } from './Widgets';

export function IngredientPicker({ recipe, saving, add }: {
  recipe: Recipe; saving: boolean; add: (labels: string[]) => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const all = selected.length === recipe.ingredients.length;
  return <>
    <View style={{ gap: 8 }}>
      <Eyebrow label="Shopping" />
      <Heading size="xl">Choose ingredients</Heading>
      <Meta icon="recipes">{recipe.name}</Meta>
    </View>
    <Card flush>
      <View style={[s.listHead, { padding: 12, paddingLeft: 18 }]}><Label>{`${selected.length} of ${recipe.ingredients.length} selected`}</Label>
        <Button label={all ? 'Clear all' : 'Select all'} variant="ghost" accessibilityLabel={all ? 'Clear all ingredients' : 'Select all ingredients'}
          onPress={() => setSelected(all ? [] : recipe.ingredients.map((_, i) => i))} /></View>
      {recipe.ingredients.map((ingredient, i) => <Check key={i} label={ingredientLabel(ingredient)} checked={selected.includes(i)}
        onPress={() => setSelected(current => current.includes(i) ? current.filter(index => index !== i) : [...current, i])} />)}
    </Card>
    <Button label="Add selected to shopping list" icon="basket" variant="solid" block disabled={saving || !selected.length}
      onPress={() => add(recipe.ingredients.filter((_, i) => selected.includes(i)).map(ingredientLabel))} />
  </>;
}

export default function Shopping({ items, now, reminder, saving, add, check, setReminder }: {
  items: ShoppingItem[]; now: Date; reminder?: number; saving: boolean;
  add: (label: string, done: () => void) => void; check: (id: number) => void;
  setReminder: (date: number | undefined, done: () => void) => void;
}) {
  const t = usePalette();
  const [label, setLabel] = useState('');
  const [editing, setEditing] = useState(false);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');
  const scheduled = reminder !== undefined && reminder > now.getTime() ? new Date(reminder) : undefined;
  const picked = items.filter(item => item.checked).length;
  // Unchecked first. One keyed list, so items keep their state when they move.
  const ordered = [...items].sort((a, b) => Number(a.checked) - Number(b.checked));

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
    <ChapterTitle title="Shopping list" hindi="खरीदारी" eyebrow="Errands" color={t.sky} sprig="ashwagandha" detail="Ingredients from your recipes and anything else you need." />
    <Card>
      <View style={s.add}>
        <View style={{ flex: 1, minWidth: 200 }}><Field label="Shopping item" icon="basket" placeholder="Cotton towel" value={label} onChange={setLabel} /></View>
        <Button primary="add" label="Add item" disabled={saving || !label.trim()} onPress={() => add(label.trim(), () => setLabel(''))} />
      </View>
    </Card>
    {items.length === 0 ? <Card><EmptyState title="No shopping items yet" sprig="turmeric" color={t.sky}
      body="Add items here, or pick ingredients from a recipe." /></Card>
      : <Reveal delay={60}><Card flush>
        <View style={s.progress}>
          <View style={s.listHead}><Label icon="shopping">To pick up</Label><Copy small muted>{`${picked} of ${items.length} picked up`}</Copy></View>
          <Meter value={items.length ? picked / items.length : 0} label={`${picked} of ${items.length} items picked up`} />
        </View>
        {ordered.map((item, i) => <Fragment key={item.id}>
          {item.checked && (i === 0 || !ordered[i - 1].checked) && <View style={[s.divider, { borderColor: t.line }]}><Label icon="basket">In the basket</Label></View>}
          <Check label={item.label} checked={item.checked} disabled={saving} onPress={() => check(item.id)} />
        </Fragment>)}
      </Card></Reveal>}
    {Platform.OS === 'web' ? <Notice tone="info">Phone reminders are not available in the browser.</Notice> : <Card>
      <Label icon="bell">Shopping reminder</Label>
      <Copy>{scheduled ? `Shopping reminder: ${dateKey(scheduled)} · ${timeKey(scheduled)}` : 'No upcoming shopping reminder'}</Copy>
      {editing ? <>
        <View style={s.add}>
          <View style={{ flex: 1, minWidth: 160 }}><Field label="Shopping date (YYYY-MM-DD)" icon="calendar" value={day} onChange={setDay} maxLength={10} /></View>
          <View style={{ flex: 1, minWidth: 120 }}><Field label="Shopping time (HH:MM)" icon="clock" value={time} onChange={setTime} maxLength={5} /></View>
        </View>
        {!!error && <Notice>{error}</Notice>}
        <Row><Button label="Save shopping reminder" icon="check" variant="solid" disabled={saving} onPress={save} />
          <Button label="Cancel" variant="ghost" disabled={saving} onPress={() => { setEditing(false); setError(''); }} /></Row>
      </> : <Row>
        <Button label={scheduled ? 'Change shopping reminder' : 'Set shopping reminder'} icon="bell" disabled={saving} onPress={edit} />
        {scheduled && <Button label="Turn off shopping reminder" variant="ghost" disabled={saving} onPress={() => setReminder(undefined, () => {})} />}
      </Row>}
    </Card>}
  </>;
}

const s = StyleSheet.create({
  add: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 12 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  progress: { gap: 10, padding: 18, paddingBottom: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth * 2, paddingTop: 14, paddingBottom: 4, marginTop: 6, paddingHorizontal: 18 },
});
