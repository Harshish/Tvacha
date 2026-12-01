import { nameKey, newStepId, stepNamed } from './plan';
import { clock, parseClock } from './timer';
import type { Step, Timer } from './types';

// The step form as typed: times as "m:ss" text, reps as text.
export type StepDraft = {
  name: string;
  note: string;
  recipeId?: string;
  timed: boolean;
  on: string;
  rest: string;
  reps: string;
};

const defaults = { on: '1:00', rest: '0:15', reps: 1 };
const maxReps = 20;

export const stepDraft = (step?: Step): StepDraft => ({
  name: step?.name ?? '',
  note: step?.note ?? '',
  recipeId: step?.recipeId,
  timed: !!step?.timer,
  on: step?.timer ? clock(step.timer.on) : defaults.on,
  rest: step?.timer ? clock(step.timer.rest) : defaults.rest,
  reps: String(step?.timer?.reps ?? defaults.reps),
});

// Library steps whose names contain what has been typed, for linking instead of duplicating.
export const stepSuggestions = (steps: Step[], typed: string, limit = 5) => {
  const key = nameKey(typed);
  return key ? steps.filter(step => nameKey(step.name).includes(key)).slice(0, limit) : [];
};

export type StepResult =
  { step: Step; error?: undefined } | { error: string; existing?: Step; step?: undefined };

// Turns the form into a step, or explains what to fix. `editing` is the step being changed, if any. A clash with
// another step's name offers that step (`existing`) when adding, so it can be used instead.
export function validateStep(draft: StepDraft, steps: Step[], editing?: Step): StepResult {
  const name = draft.name.trim();
  if (!name) return { error: 'Give the step a name.' };
  const existing = stepNamed(steps, name);
  if (existing && existing.id !== editing?.id) {
    return {
      error: `A step named “${existing.name}” already exists.`,
      existing: editing ? undefined : existing,
    };
  }
  let timer: Timer | undefined;
  if (draft.timed) {
    const reps = Number(draft.reps);
    const on = parseClock(draft.on);
    const rest = reps > 1 ? parseClock(draft.rest) : 0;
    if (!Number.isInteger(reps) || reps < 1 || reps > maxReps)
      return { error: `Enter reps from 1 to ${maxReps}.` };
    if (!on) return { error: 'Enter an on-time in m:ss, longer than 0:00.' };
    if (rest === undefined) return { error: 'Enter a rest-time in m:ss, such as 0:15.' };
    timer = { on, rest, reps };
  }
  return {
    step: {
      id: editing?.id ?? newStepId(),
      name,
      note: draft.note.trim(),
      recipeId: draft.recipeId,
      ...(timer && { timer }),
    },
  };
}
