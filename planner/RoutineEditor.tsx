import { useState } from 'react';
import { days, weekOrder, validTime, type Recipe, type Routine, type Step } from './planner';
import { Button, Card, Copy, Field, Heading, Notice, Row, Toggle } from './ui';

export default function RoutineEditor({ routine, recipes, reviewed, saving, save }: {
  routine: Routine; recipes: Recipe[]; reviewed: Recipe[]; saving: boolean; save: (routine: Routine, askPermission: boolean) => void;
}) {
  const [draft, setDraft] = useState(routine);
  const [choosingStep, setChoosingStep] = useState<number>();
  const [error, setError] = useState('');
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
    <Heading>{routine.name ? 'Edit routine' : 'Create my routine'}</Heading>
    <Field label="Routine name" value={draft.name} onChange={name => update({ name })} />
    {draft.steps.map((step, index) => <Card key={step.id}>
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
      <Row>
        <Button label={`Move step ${index + 1} up`} disabled={!index} onPress={() => moveStep(index, -1)} />
        <Button label={`Move step ${index + 1} down`} disabled={index === draft.steps.length - 1}
          onPress={() => moveStep(index, 1)} />
        <Button label={`Remove step ${index + 1}`} onPress={() => update({ steps: draft.steps.filter(s => s.id !== step.id) })} />
      </Row>
    </Card>)}
    <Button label="Add step" onPress={() => update({ steps: [
      ...draft.steps, { id: Math.max(0, ...draft.steps.map(step => step.id)) + 1, name: '', note: '' },
    ] })} />
    <Card>
      <Copy>Schedule days (optional)</Copy>
      <Row>{weekOrder.map(day => <Button key={day} label={days[day]} selected={draft.days.includes(day)}
        onPress={() => update({ days: draft.days.includes(day) ? draft.days.filter(d => d !== day) : [...draft.days, day] })} />)}</Row>
      <Field label="Routine time (HH:MM)" value={draft.time} maxLength={5} onChange={time => update({ time })} />
      <Toggle label="Routine reminder" value={draft.reminder} onChange={reminder => update({ reminder })} />
    </Card>
    {error !== '' && <Notice>{error}</Notice>}
    <Button label="Save routine" disabled={saving} onPress={submit} />
  </>;
}
