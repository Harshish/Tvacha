import { useState } from 'react';
import { View } from 'react-native';

import { listNames } from '@/domain/calendar';
import { routinesUsing } from '@/domain/plan';
import { stepDraft, stepSuggestions, validateStep, type StepDraft } from '@/domain/steps';
import { clock } from '@/domain/timer';
import type { AnyRecipe, Plan, Step } from '@/domain/types';
import { Reveal } from '@/motion';
import { Button, Card, Chip, Copy, Field, Heading, Label, Notice, Row, Toggle } from '@/ui';

import { StepSummary } from './StepSummary';

const noRecipe = { id: undefined, name: 'No recipe' };

// New or existing step. A new step can link a library step by name, or copy one as a template under a new name.
// `known` are all recipes a step may point at; `offered` are those it can choose besides the person's own.
// `use` links an existing library step; `save` gets a new or edited step.
export function StepForm({
  plan,
  known,
  offered,
  editing,
  saving,
  use,
  save,
}: {
  plan: Plan;
  known: AnyRecipe[];
  offered: AnyRecipe[];
  editing?: Step;
  saving: boolean;
  use: (stepId: string) => void;
  save: (step: Step) => void;
}) {
  const [draft, setDraft] = useState(() => stepDraft(editing));
  const [picked, setPicked] = useState<Step>();
  const [template, setTemplate] = useState<string>();
  const [error, setError] = useState<{ text: string; existing?: Step }>();
  const update = (patch: Partial<StepDraft>) => setDraft(current => ({ ...current, ...patch }));
  const suggestions = editing || picked ? [] : stepSuggestions(plan.steps, draft.name);
  const usedIn = editing ? routinesUsing(plan, editing.id) : [];
  const reps = Number(draft.reps);
  const current = known.find(item => item.id === draft.recipeId);
  const choices = [...plan.recipes, ...offered];
  // Keep a recipe the step already uses selectable, even if it is no longer offered.
  const recipes = current && !choices.includes(current) ? [current, ...choices] : choices;

  function submit() {
    const result = validateStep(draft, plan.steps, editing);
    if (result.error !== undefined) {
      setError({ text: result.error, existing: result.existing });
      return;
    }
    setError(undefined);
    save(result.step);
  }

  if (picked) {
    return (
      <>
        <Card>
          <Heading size="sm">{picked.name}</Heading>
          <StepSummary step={picked} recipe={known.find(r => r.id === picked.recipeId)} />
        </Card>
        <Copy small muted>
          Use the same step here, so an edit changes it everywhere, or copy it as a template under a
          new name.
        </Copy>
        <Button
          label="Use this step"
          icon="check"
          variant="solid"
          block
          disabled={saving}
          onPress={() => use(picked.id)}
        />
        <Button
          label="Use as template"
          icon="edit"
          block
          onPress={() => {
            setDraft({ ...stepDraft(picked), name: '' });
            setTemplate(picked.name);
            setPicked(undefined);
          }}
        />
        <Button label="Choose another" variant="ghost" onPress={() => setPicked(undefined)} />
      </>
    );
  }

  return (
    <>
      {template && (
        <Notice tone="info">{`Copied from ${template}. Give it a new name; ${template} stays as it is.`}</Notice>
      )}
      {usedIn.length > 0 && (
        <Notice tone="info">
          {`Used in ${listNames(usedIn)}. Saving changes it in ${usedIn.length === 1 ? 'that routine' : 'all of them'}.`}
        </Notice>
      )}
      <Field
        label="Step name"
        placeholder="Cleanse"
        value={draft.name}
        onChange={name => {
          update({ name });
          setError(undefined);
        }}
      />
      {suggestions.length > 0 && (
        <View style={{ gap: 8 }}>
          <Label>Your steps</Label>
          <Row>
            {suggestions.map(step => (
              <Chip
                key={step.id}
                label={step.name}
                accessibilityLabel={`Existing step ${step.name}`}
                selected={false}
                onPress={() => setPicked(step)}
              />
            ))}
          </Row>
        </View>
      )}
      <Field
        label="Step note"
        placeholder="Optional"
        value={draft.note}
        multiline
        maxLength={2000}
        onChange={note => update({ note })}
      />
      <Label icon="recipes">Recipe</Label>
      <Row>
        {[noRecipe, ...recipes].map(recipe => (
          <Chip
            key={recipe.id ?? 'none'}
            label={recipe.name}
            selected={recipe.id === draft.recipeId}
            onPress={() => update({ recipeId: recipe.id })}
          />
        ))}
      </Row>
      {recipes.length === 0 && (
        <Copy small muted>
          Save a personal recipe in Recipes to attach it here.
        </Copy>
      )}
      <Toggle
        label="Timer"
        icon="clock"
        hint="Repeat on-time and rest-time. The last rep has no rest."
        value={draft.timed}
        onChange={timed => update({ timed })}
      />
      {!draft.timed && current?.leaveOn && (
        <Copy small muted>
          {`Runs for ${current.name}'s leave-on time, ${clock(current.leaveOn)}. Turn on Timer to set your own.`}
        </Copy>
      )}
      {draft.timed && (
        <Reveal style={{ gap: 12 }}>
          <Field
            label="Reps"
            value={draft.reps}
            maxLength={2}
            onChange={value => update({ reps: value })}
          />
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1, minWidth: 130 }}>
              <Field
                label="On-time (m:ss)"
                value={draft.on}
                maxLength={5}
                onChange={on => update({ on })}
              />
            </View>
            {reps > 1 && (
              <View style={{ flex: 1, minWidth: 130 }}>
                <Field
                  label="Rest-time (m:ss)"
                  value={draft.rest}
                  maxLength={5}
                  onChange={value => update({ rest: value })}
                />
              </View>
            )}
          </Row>
        </Reveal>
      )}
      {error && <Notice>{error.text}</Notice>}
      {error?.existing && (
        <Button
          label="Use existing step"
          icon="check"
          onPress={() => {
            if (error.existing) use(error.existing.id);
          }}
        />
      )}
      <Button primary="save" label="Save step" block disabled={saving} onPress={submit} />
    </>
  );
}
