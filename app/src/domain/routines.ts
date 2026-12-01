import { validTime, weekOrder, weekdayNames } from './calendar';
import { nameKey, prune } from './plan';
import type { Plan, Routine, Step } from './types';

export const schedulePresets: Record<string, number[]> = {
  'Every day': weekOrder,
  Weekdays: weekOrder.slice(0, 5),
  Unscheduled: [],
};

export const defaultRoutineTime = '20:00';

export const blankRoutine = (id: number): Routine => ({
  id,
  name: '',
  steps: [],
  days: [],
  time: defaultRoutineTime,
  reminder: false,
});

// "Mon, Tue" or "Not scheduled".
export const dayLabel = (routine: Routine) =>
  routine.days.length ? weekdayNames(routine.days).join(', ') : 'Not scheduled';

// "Mon, Tue · 20:00" or "Not scheduled".
export const scheduleLabel = (routine: Routine) =>
  routine.days.length
    ? `${weekdayNames(routine.days).join(', ')} · ${routine.time}`
    : 'Not scheduled';

export const isScheduledOn = (routine: Routine, date: Date) => routine.days.includes(date.getDay());

// Trims the routine settings form, or explains what to fix. `others` are the plan's other routines.
export function validateRoutine(
  draft: Routine,
  others: Routine[],
): { routine: Routine; error?: undefined } | { error: string; routine?: undefined } {
  const name = draft.name.trim();
  if (!name) return { error: 'Give the routine a name.' };
  if (others.some(item => nameKey(item.name) === nameKey(name))) {
    return { error: `A routine named “${name}” already exists.` };
  }
  if (!validTime(draft.time))
    return { error: 'Enter a time in 24-hour HH:MM format, such as 20:00.' };
  if (draft.reminder && !draft.days.length)
    return { error: 'Choose at least one day for the reminder.' };
  return { routine: { ...draft, name } };
}

// --- Plan updates. Each returns the next plan and leaves the given one untouched.

export const addRoutine = (plan: Plan, routine: Routine): Plan => ({
  ...plan,
  routines: [...plan.routines, routine],
});

// Replaces the routine with the same id; `extra` merges further plan changes first. Unused steps are dropped.
export const replaceRoutine = (plan: Plan, routine: Routine, extra: Partial<Plan> = {}): Plan =>
  prune({
    ...plan,
    ...extra,
    routines: plan.routines.map(item => (item.id === routine.id ? routine : item)),
  });

// Past occurrences stay in history; steps no other routine uses are dropped.
export const deleteRoutine = (plan: Plan, id: number): Plan =>
  prune({ ...plan, routines: plan.routines.filter(item => item.id !== id) });

export function insertStep(
  plan: Plan,
  routine: Routine,
  stepId: string,
  at: number,
  newStep?: Step,
) {
  const steps = [...routine.steps];
  steps.splice(at, 0, stepId);
  return replaceRoutine(
    plan,
    { ...routine, steps },
    newStep ? { steps: [...plan.steps, newStep] } : {},
  );
}

// Swaps the step at `index` with its neighbour `offset` away.
export function moveStep(plan: Plan, routine: Routine, index: number, offset: number) {
  const steps = [...routine.steps];
  [steps[index], steps[index + offset]] = [steps[index + offset], steps[index]];
  return replaceRoutine(plan, { ...routine, steps });
}

export const removeStepAt = (plan: Plan, routine: Routine, index: number) =>
  replaceRoutine(plan, { ...routine, steps: routine.steps.filter((_, i) => i !== index) });

// Saves an edit to a library step, so every routine listing it changes.
export const updateStep = (plan: Plan, step: Step): Plan => ({
  ...plan,
  steps: plan.steps.map(item => (item.id === step.id ? step : item)),
});
