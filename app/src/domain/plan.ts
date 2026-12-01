import { stepTimer } from './timer';
import type { AnyRecipe, Plan, ResolvedStep, Routine, Step } from './types';

export const emptyPlan: Plan = { routines: [], steps: [], recipes: [], history: [], shopping: [] };

// Step and routine names are unique ignoring case and surrounding spaces.
export const nameKey = (name: string) => name.trim().toLocaleLowerCase();
export const stepNamed = (steps: Step[], name: string) =>
  steps.find(step => nameKey(step.name) === nameKey(name));

export const newStepId = () =>
  `step:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// Never reuse a deleted routine's id: its occurrences stay in history under it.
export const nextRoutineId = (plan: Plan) =>
  Math.max(0, ...plan.routines.map(r => r.id), ...plan.history.map(h => h.routineId)) + 1;

// Drops library steps that no routine lists.
export function prune(plan: Plan): Plan {
  const used = new Set(plan.routines.flatMap(routine => routine.steps));
  return { ...plan, steps: plan.steps.filter(step => used.has(step.id)) };
}

export const findStep = (plan: Plan, id: string) => plan.steps.find(step => step.id === id);
export const findRoutine = (plan: Plan, id: number) => plan.routines.find(item => item.id === id);

// Names of the routines that list the step.
export const routinesUsing = (plan: Plan, stepId: string) =>
  plan.routines.filter(item => item.steps.includes(stepId)).map(item => item.name);

export type RecipeLookup = (id?: string) => AnyRecipe | undefined;

// The routine's steps in order, each with its recipe and effective timer. Dangling ids are skipped.
export const resolveSteps = (
  plan: Plan,
  routine: Routine,
  recipeFor: RecipeLookup,
): ResolvedStep[] =>
  routine.steps.flatMap(id => {
    const step = findStep(plan, id);
    const recipe = recipeFor(step?.recipeId);
    return step ? [{ ...step, timer: stepTimer(step, recipe), recipe }] : [];
  });

// A routine without steps has nothing to follow yet.
export const activeRoutines = (plan: Plan) => plan.routines.filter(item => item.steps.length > 0);
