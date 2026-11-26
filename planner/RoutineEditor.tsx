import { useState } from 'react';
import { Platform } from 'react-native';
import { days, weekOrder, validTime, type Recipe, type Routine, type Step } from './planner';
import { Reveal } from './motion';
import { Button, Card, Copy, Field, Heading, Label, Notice, Row, Toggle } from './ui';

const schedules = { 'Every day': weekOrder, Weekdays: weekOrder.slice(0, 5), Unscheduled: [] };

export default function RoutineEditor({ routine, recipes, reviewed, saving, save }: {
  routine: Routine; recipes: Recipe[]; reviewed: Recipe[]; saving: boolean; save: (routine: Routine, askPermission: boolean) => void;
}) {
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
    <Label>Routine notebook</Label>
    <Heading>{routine.name ? 'Edit routine' : 'Create my routine'}</Heading>
    <Field label="Routine name" value={draft.name} onChange={name => update({ name })} />
    <Label>01　/　Sequence</Label>
    {draft.steps.length === 0 && <Copy>Add a step to start your routine.</Copy>}
    {draft.steps.length > 1 && <Row><Button label={arranging ? 'Edit steps' : 'Arrange steps'}
      onPress={() => setArranging(!arranging)} /></Row>}
    {draft.steps.map((step, index) => <Reveal key={step.id}><Card>
      <Label>Step {String(index + 1).padStart(2, '0')} of {draft.steps.length}</Label>
      {arranging ? <>
        <Heading>{step.name.trim() || 'Unnamed step'}</Heading>
        <Row>
          <Button label="↑ Up" accessibilityLabel={`Move step ${index + 1} up`} disabled={!index} onPress={() => moveStep(index, -1)} />
          <Button label="↓ Down" accessibilityLabel={`Move step ${index + 1} down`} disabled={index === draft.steps.length - 1}
            onPress={() => moveStep(index, 1)} />
        </Row>
      </> : <>
      <Field label={`Step ${index + 1} name`} value={step.name}
        onChange={name => updateStep(step.id, { name })} />
      <Field label={`Step ${index + 1} note`} value={step.note} multiline maxLength={2000}
        onChange={note => updateStep(step.id, { note })} />
      <Copy>Recipe: {[...recipes, ...reviewed].find(recipe => recipe.id === step.recipeId)?.name ?? (step.recipeId ? 'Unavailable' : 'None')}</Copy>
      <Button label={choosingStep === step.id ? 'Hide recipes' : `Choose recipe for step ${index + 1}`}
        onPress={() => setChoosingStep(choosingStep === step.id ? undefined : step.id)} />
      {choosingStep === step.id && <>
        {recipes.length === 0 && <Copy>No saved recipes. Create one from Recipes first.</Copy>}
        {[{ id: undefined, name: 'No recipe' }, ...recipes].map(recipe => <Button key={recipe.id ?? 'none'}
          label={recipe.name} selected={recipe.id === step.recipeId} onPress={() => {
            updateStep(step.id, { recipeId: recipe.id });
            setChoosingStep(undefined);
          }} />)}
      </>}
      <Row><Button label="Remove" accessibilityLabel={`Remove step ${index + 1}`} onPress={() => {
        if (choosingStep === step.id) setChoosingStep(undefined);
        update({ steps: draft.steps.filter(s => s.id !== step.id) });
      }} /></Row>
      </>}
    </Card></Reveal>)}
    {!arranging && <Button label="Add step" onPress={() => update({ steps: [
      ...draft.steps, { id: Math.max(0, ...draft.steps.map(step => step.id)) + 1, name: '', note: '' },
    ] })} />}
    <Label>02　/　Schedule</Label>
    <Card>
      <Heading>Set a rhythm</Heading>
      <Row>{Object.entries(schedules).map(([label, preset]) => <Button key={label} label={label}
        selected={draft.days.length === preset.length && preset.every(day => draft.days.includes(day))}
        onPress={() => update({ days: preset })} />)}</Row>
      <Copy>Or choose individual days.</Copy>
      <Row>{weekOrder.map(day => <Button key={day} label={days[day]} selected={draft.days.includes(day)}
        onPress={() => update({ days: draft.days.includes(day) ? draft.days.filter(d => d !== day) : [...draft.days, day] })} />)}</Row>
      <Field label="Routine time (HH:MM)" value={draft.time} maxLength={5} onChange={time => update({ time })} />
      {Platform.OS === 'web' ? <Copy>Phone reminders are not available in the browser.</Copy>
        : <Toggle label="Routine reminder" value={draft.reminder} onChange={reminder => update({ reminder })} />}
    </Card>
    {error !== '' && <Notice>{error}</Notice>}
    <Button primary="save" label="Save routine" disabled={saving} onPress={submit} />
  </>;
}
