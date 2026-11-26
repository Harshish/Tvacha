export type Ingredient = { name: string; amount: string };
// `leaveOn` (seconds) is how long the preparation stays on; see `stepTimer`.
export type Recipe = { id: string; name: string; ingredients: Ingredient[]; instructions: string; leaveOn?: number };
export type ReviewedRecipe = Recipe & {
  review: { traditionalUse: string; humanEvidence: string; stopInstructions: string };
};
export type ReviewedStarter = {
  approved: true;
  sourceVerification: string;
  safetySignOff: string;
  name: string;
  exclusions: string[];
  steps: (Pick<Step, 'name'> & { recipe?: ReviewedRecipe })[];
};
// Seconds. The last rep has no rest.
export type Timer = { on: number; rest: number; reps: number };
// A library step, shared by every routine that lists its id.
export type Step = { id: string; name: string; note: string; recipeId?: string; timer?: Timer };
// `steps` is the ordered chain of library step ids; an id may repeat.
export type Routine = { id: number; name: string; steps: string[]; days: number[]; time: string; reminder: boolean };
export type Occurrence = {
  routineId: number; date: string; time: string; name: string; status: 'Completed' | 'Skipped';
  steps: (Step & { recipe?: Recipe | ReviewedRecipe })[];
};
export type ShoppingItem = { id: number; label: string; checked: boolean };
export type Plan = {
  routines: Routine[]; steps: Step[]; recipes: Recipe[]; history: Occurrence[]; shopping: ShoppingItem[];
  shoppingReminder?: number;
};

export const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const weekOrder = [1, 2, 3, 4, 5, 6, 0];
export const validTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
const pad = (number: number) => String(number).padStart(2, '0');
export const dateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const timeKey = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
export const ingredientLabel = ({ name, amount }: Ingredient) => amount ? `${name} · ${amount}` : name;

// Where a recipe comes from. Tvacha recipes (the knowledge-base library) have `library:` ids; a personal copy gets a new id.
export const recipeKind = (recipe: Recipe | ReviewedRecipe) =>
  recipe.id.startsWith('library:') ? 'tvacha' : 'review' in recipe ? 'reviewed' : 'personal';
// A step without a timer of its own runs for its recipe's leave-on time, so editing the recipe updates every step using it.
export const stepTimer = (step: Step, recipe?: Recipe): Timer | undefined =>
  step.timer ?? (recipe?.leaveOn ? { on: recipe.leaveOn, rest: 0, reps: 1 } : undefined);
// A personal recipe copied from a Tvacha or reviewed one: same content, none of its review.
export const personalCopy = ({ name, ingredients, instructions, leaveOn }: Recipe, id: string): Recipe =>
  ({ id, name: `${name} (personal)`, ingredients, instructions, leaveOn });
export const emptyPlan: Plan = { routines: [], steps: [], recipes: [], history: [], shopping: [] };

// Step and routine names are unique ignoring case and surrounding spaces.
export const nameKey = (name: string) => name.trim().toLocaleLowerCase();
export const stepNamed = (steps: Step[], name: string) => steps.find(step => nameKey(step.name) === nameKey(name));
export const newStepId = () => `step:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
// Never reuse a deleted routine's id: its occurrences stay in history under it.
export const nextRoutineId = (plan: Plan) => Math.max(0, ...plan.routines.map(r => r.id), ...plan.history.map(h => h.routineId)) + 1;
// Drops library steps that no routine lists.
export function prune(plan: Plan): Plan {
  const used = new Set(plan.routines.flatMap(routine => routine.steps));
  return { ...plan, steps: plan.steps.filter(step => used.has(step.id)) };
}

// Consecutive days with at least one completed routine, counting back from today (or yesterday if today has none yet).
export function streak(history: Occurrence[], now: Date) {
  const done = new Set(history.filter(item => item.status === 'Completed').map(item => item.date));
  const day = new Date(now);
  if (!done.has(dateKey(day))) day.setDate(day.getDate() - 1);
  let count = 0;
  while (done.has(dateKey(day))) { count++; day.setDate(day.getDate() - 1); }
  return count;
}

// "m:ss" or plain seconds, up to 99:59.
export function parseClock(text: string) {
  const match = /^(?:(\d{1,2}):)?(\d{1,2})$/.exec(text.trim());
  if (!match) return undefined;
  const [minutes, seconds] = [Number(match[1] ?? 0), Number(match[2])];
  return match[1] !== undefined && seconds > 59 ? undefined : minutes * 60 + seconds;
}
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${pad(Math.floor(seconds % 60))}`;

// Where a timer is after `elapsed` seconds: on, rest between reps, or done. `left` counts down the current phase.
export function timerAt({ on, rest, reps }: Timer, elapsed: number) {
  let start = 0;
  for (let rep = 1; rep <= reps; rep++) {
    if (elapsed < start + on) return { rep, phase: 'on' as const, left: start + on - elapsed };
    start += on;
    if (rep === reps) break;
    if (elapsed < start + rest) return { rep, phase: 'rest' as const, left: start + rest - elapsed };
    start += rest;
  }
  return { rep: reps, phase: 'done' as const, left: 0 };
}
export const timerLabel = ({ on, rest, reps }: Timer) =>
  reps === 1 ? clock(on) : `${reps} × ${clock(on)}${rest ? ` on, ${clock(rest)} rest` : ''}`;
