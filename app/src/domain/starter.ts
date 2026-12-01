import { nameKey, newStepId, nextRoutineId, stepNamed } from './plan';
import { defaultRoutineTime } from './routines';
import type { Plan, ResolvedStep, ReviewedStarter, Routine, Step } from './types';

const filled = (text: string) => !!text.trim();

// The starter, only when it is approved and every part of its review is filled in.
export function approvedStarter(starter: ReviewedStarter | null) {
  if (!starter?.approved) return null;
  const complete =
    filled(starter.name) &&
    filled(starter.sourceVerification) &&
    filled(starter.safetySignOff) &&
    starter.exclusions.every(filled) &&
    starter.steps.some(step => step.recipe) &&
    starter.steps.every(
      ({ name, recipe }) =>
        filled(name) &&
        (!recipe ||
          (recipe.id.startsWith('reviewed:') &&
            filled(recipe.name) &&
            [
              recipe.review.traditionalUse,
              recipe.review.humanEvidence,
              recipe.review.stopInstructions,
            ].every(filled))),
    );
  return complete ? starter : null;
}

// The starter's steps as a routine shows them.
export const starterSteps = (starter: ReviewedStarter): ResolvedStep[] =>
  starter.steps.map(({ name, recipe }, i) => ({
    id: `starter:${i}`,
    name,
    note: '',
    recipeId: recipe?.id,
    recipe,
  }));

export const starterRecipes = (starter: ReviewedStarter | null) =>
  starter?.steps.flatMap(step => (step.recipe ? [step.recipe] : [])) ?? [];

// Adds the starter as a new unscheduled routine. Reuses an identical library step; otherwise keeps the reviewed
// step intact under a free name, listed in `renamed` as "<name> is <new name>".
export function adoptStarter(plan: Plan, starter: ReviewedStarter) {
  let steps = plan.steps;
  const renamed: string[] = [];
  const ids = starter.steps.map(({ name, recipe }) => {
    for (let n = 1; ; n++) {
      const label = n === 1 ? name : `${name} (${n})`;
      const same = stepNamed(steps, label);
      if (same && !same.note && !same.timer && same.recipeId === recipe?.id) return same.id;
      if (same) continue;
      if (n > 1) renamed.push(`${name} is ${label}`);
      const step: Step = { id: newStepId(), name: label, note: '', recipeId: recipe?.id };
      steps = [...steps, step];
      return step.id;
    }
  });
  let name = starter.name;
  for (let n = 2; plan.routines.some(item => nameKey(item.name) === nameKey(name)); n++) {
    name = `${starter.name} (${n})`;
  }
  const routine: Routine = {
    id: nextRoutineId(plan),
    name,
    days: [],
    time: defaultRoutineTime,
    reminder: false,
    steps: ids,
  };
  return { plan: { ...plan, steps, routines: [...plan.routines, routine] }, routine, renamed };
}
