export type Ingredient = { name: string; amount: string };
export type Recipe = { id: string; name: string; ingredients: Ingredient[]; instructions: string };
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
export type Step = { id: number; name: string; note: string; recipeId?: string };
export type Routine = { id: number; name: string; steps: Step[]; days: number[]; time: string; reminder: boolean };
export type Occurrence = {
  routineId: number; date: string; time: string; name: string; status: 'Completed' | 'Skipped';
  steps: (Step & { recipe?: Recipe | ReviewedRecipe })[];
};
export type ShoppingItem = { id: number; label: string; checked: boolean };
export type Plan = {
  routines: Routine[]; recipes: Recipe[]; history: Occurrence[]; shopping: ShoppingItem[];
  shoppingReminder?: number;
};

export const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const weekOrder = [1, 2, 3, 4, 5, 6, 0];
export const validTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
const pad = (number: number) => String(number).padStart(2, '0');
export const dateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const timeKey = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
export const ingredientLabel = ({ name, amount }: Ingredient) => amount ? `${name} · ${amount}` : name;
export const emptyPlan: Plan = { routines: [], recipes: [], history: [], shopping: [] };

// Consecutive days with at least one completed routine, counting back from today (or yesterday if today has none yet).
export function streak(history: Occurrence[], now: Date) {
  const done = new Set(history.filter(item => item.status === 'Completed').map(item => item.date));
  const day = new Date(now);
  if (!done.has(dateKey(day))) day.setDate(day.getDate() - 1);
  let count = 0;
  while (done.has(dateKey(day))) { count++; day.setDate(day.getDate() - 1); }
  return count;
}
