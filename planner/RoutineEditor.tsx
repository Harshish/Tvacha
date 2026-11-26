import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { tint, usePalette } from './brand';
import { Eyebrow } from './Journal';
import { days, weekOrder, validTime, type Recipe, type Routine, type Step } from './planner';
import { Reveal } from './motion';
import { Button, Card, Chip, Copy, Field, Heading, Label, Meta, Notice, Row, SectionTitle, Toggle } from './ui';

const schedules = { 'Every day': weekOrder, Weekdays: weekOrder.slice(0, 5), Unscheduled: [] };

export default function RoutineEditor({ routine, recipes, reviewed, saving, save }: {
  routine: Routine; recipes: Recipe[]; reviewed: Recipe[]; saving: boolean; save: (routine: Routine, askPermission: boolean) => void;
}) {
  const t = usePalette();
  const [draft, setDraft] = useState(routine);
  const [choosingStep, setChoosingStep] = useState<number>();
  const [error, setError] = useState('');
  const [arranging, setArranging] = useState(false);
  const update = (patch: Partial<Routine>) => setDraft(current => ({ ...current, ...patch }));
  const updateStep = (id: number, patch: Partial<Step>) =>
    update({ steps: draft.steps.map(step => step.id === id ? { ...step, ...patch } : step) });

  function moveStep(index: number, offset: number) {
    const steps = [...draft.steps];
    [steps[index], steps[index + offset]] = [steps[index + offset], steps[index]];
    update({ steps });
  }

  function submit() {
    const name = draft.name.trim();
    const steps = draft.steps.map(step => ({ ...step, name: step.name.trim(), note: step.note.trim() }));
    if (!name || !steps.length || steps.some(step => !step.name)) {
      setArranging(false);
      setError('Give the routine a name and add at least one named step.');
      return;
    }
    if (!validTime(draft.time)) {
      setError('Enter a time in 24-hour HH:MM format, such as 20:00.');
      return;
    }
    if (draft.reminder && !draft.days.length) {
      setError('Choose at least one day for the reminder.');
      return;
    }
    setError('');
    save({ ...draft, name, steps }, draft.reminder && !routine.reminder);
  }

  return <>
    <View style={{ gap: 8 }}>
      <Eyebrow label="Routine" />
      <Heading size="xl">{routine.name ? 'Edit routine' : 'Create my routine'}</Heading>
    </View>
    <Card><Field label="Routine name" icon="routines" placeholder="Evening care" value={draft.name} onChange={name => update({ name })} /></Card>

    <View style={s.sectionHead}>
      <SectionTitle label="Step 1" title="Sequence" />
      {draft.steps.length > 1 && <Button label={arranging ? 'Edit steps' : 'Arrange steps'} icon={arranging ? 'edit' : 'up'}
        variant={arranging ? 'solid' : 'tonal'} onPress={() => setArranging(!arranging)} />}
    </View>
    {draft.steps.length === 0 && <Copy muted>Add a step to start your routine.</Copy>}
    {draft.steps.map((step, index) => <Reveal key={step.id}><Card>
      <View style={s.stepHead}>
        <View style={[s.number, { backgroundColor: tint(t.accent, t.wash) }]}><Text style={[s.numberText, { color: t.ink }]}>{String(index + 1).padStart(2, '0')}</Text></View>
        <Label>Step {String(index + 1).padStart(2, '0')} of {draft.steps.length}</Label>
      </View>
      {arranging ? <View style={s.arrange}>
        <View style={{ flex: 1, minWidth: 140 }}><Heading size="sm">{step.name.trim() || 'Unnamed step'}</Heading></View>
        <Row>
          <Button label="Up" icon="up" accessibilityLabel={`Move step ${index + 1} up`} disabled={!index} onPress={() => moveStep(index, -1)} />
          <Button label="Down" icon="down" accessibilityLabel={`Move step ${index + 1} down`} disabled={index === draft.steps.length - 1}
            onPress={() => moveStep(index, 1)} />
        </Row>
      </View> : <>
      <Field label={`Step ${index + 1} name`} value={step.name}
        onChange={name => updateStep(step.id, { name })} />
      <Field label={`Step ${index + 1} note`} placeholder="Optional" value={step.note} multiline maxLength={2000}
        onChange={note => updateStep(step.id, { note })} />
      <Meta icon="recipes">Recipe: {(recipes.find(recipe => recipe.id === step.recipeId) ?? reviewed.find(recipe => recipe.id === step.recipeId))?.name ?? (step.recipeId ? 'Unavailable' : 'None')}</Meta>
      <Row>
        <Button label={choosingStep === step.id ? 'Hide recipes' : `Choose recipe for step ${index + 1}`} icon="recipes"
          variant={choosingStep === step.id ? 'ghost' : 'tonal'} onPress={() => setChoosingStep(choosingStep === step.id ? undefined : step.id)} />
        <Button label="Remove" icon="trash" variant="ghost" accessibilityLabel={`Remove step ${index + 1}`} onPress={() => {
          if (choosingStep === step.id) setChoosingStep(undefined);
          update({ steps: draft.steps.filter(s => s.id !== step.id) });
        }} />
      </Row>
      {choosingStep === step.id && <Reveal style={[s.chooser, { backgroundColor: t.fill }]}>
        {recipes.length === 0 && <Copy small muted>No saved recipes. Create one from Recipes first.</Copy>}
        <Row>{[{ id: undefined, name: 'No recipe' }, ...recipes].map(recipe => <Chip key={recipe.id ?? 'none'}
          label={recipe.name} selected={recipe.id === step.recipeId} onPress={() => {
            updateStep(step.id, { recipeId: recipe.id });
            setChoosingStep(undefined);
          }} />)}</Row>
      </Reveal>}
      </>}
    </Card></Reveal>)}
    {!arranging && <Row><Button label="Add step" icon="plus" onPress={() => update({ steps: [
      ...draft.steps, { id: Math.max(0, ...draft.steps.map(step => step.id)) + 1, name: '', note: '' },
    ] })} /></Row>}

    <SectionTitle label="Step 2" title="Schedule" />
    <Card>
      <Row>{Object.entries(schedules).map(([label, preset]) => <Chip key={label} label={label}
        selected={draft.days.length === preset.length && preset.every(day => draft.days.includes(day))}
        onPress={() => update({ days: preset })} />)}</Row>
      <Copy small muted>Or choose individual days.</Copy>
      <View style={s.days}>{weekOrder.map(day => <Chip key={day} round label={days[day]} selected={draft.days.includes(day)}
        onPress={() => update({ days: draft.days.includes(day) ? draft.days.filter(d => d !== day) : [...draft.days, day] })} />)}</View>
      <Field label="Routine time (HH:MM)" icon="clock" value={draft.time} maxLength={5} onChange={time => update({ time })} />
      {Platform.OS === 'web' ? <Notice tone="info">Phone reminders are not available in the browser.</Notice>
        : <Toggle label="Routine reminder" hint="Notifies you at the routine time" value={draft.reminder} onChange={reminder => update({ reminder })} />}
    </Card>
    {error !== '' && <Notice>{error}</Notice>}
    <Button primary="save" label="Save routine" block disabled={saving} onPress={submit} />
  </>;
}

const s = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  numberText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  arrange: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  chooser: { gap: 10, padding: 14, borderRadius: 18 },
  days: { flexDirection: 'row', gap: 6 },
});
