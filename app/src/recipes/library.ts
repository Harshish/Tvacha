// Tvacha recipes as the app models them. api.ts fetches them from the knowledge server.

export type SkinGoal = 'dry-feel' | 'even-tone-after-sun';
export type TimeOfDay = 'am' | 'pm' | 'either';
export type Unit = 'tsp' | 'tbsp' | 'g' | 'ml';

export type PantryId = string;
// `color` is the ingredient as it looks in the bowl; `speck` scatters it as grains, like a powder.
export type LibraryIngredient = {
  id: PantryId;
  name: string;
  color: string;
  speck: boolean;
  amount: number;
  unit: Unit;
};

export type LibraryRecipe = {
  id: string;
  name: string;
  summary: string;
  goal: SkinGoal;
  timeOfDay: TimeOfDay;
  leaveOnMinutes: number;
  ingredients: LibraryIngredient[];
  method: string[];
};

export const goals: Record<SkinGoal, { label: string; hint: string }> = {
  'dry-feel': { label: 'Less dry feel', hint: 'For skin that feels tight or rough' },
  'even-tone-after-sun': { label: 'Even tone after sun', hint: 'Detan, glow and a brighter look' },
};
export const skinGoals = Object.keys(goals) as SkinGoal[];

export const times: Record<TimeOfDay, string> = {
  am: 'Morning',
  pm: 'Evening',
  either: 'Any time',
};

export const isEvening = (now: Date) => now.getHours() >= 17 || now.getHours() < 5;

const fractions: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
export const amountLabel = ({ amount, unit }: { amount: number; unit: Unit }) => {
  const whole = Math.floor(amount);
  const part = fractions[amount - whole] ?? '';
  return `${whole || !part ? whole : ''}${part} ${unit}`;
};

// Share of the bowl, in teaspoons (about 5 ml, or 4 g of powder).
export const parts = ({ amount, unit }: { amount: number; unit: Unit }) =>
  amount * { tsp: 1, tbsp: 3, ml: 0.2, g: 0.25 }[unit];

// --- Browsing.

export const missingIngredients = (recipe: LibraryRecipe, have: Set<PantryId>) =>
  recipe.ingredients.filter(item => !have.has(item.id)).length;

// Recipes for the goal (all when none), those you can make with `have` first.
export function browseRecipes(
  recipes: LibraryRecipe[],
  goal: SkinGoal | undefined,
  have: Set<PantryId>,
) {
  const list = recipes.filter(item => !goal || item.goal === goal);
  return have.size
    ? [...list].sort((a, b) => missingIngredients(a, have) - missingIngredients(b, have))
    : list;
}

// One recipe a day: prefer one for this part of the day, then rotate daily.
export function featuredRecipe(recipes: LibraryRecipe[], now: Date) {
  const part = isEvening(now) ? 'pm' : 'am';
  const fit = recipes.filter(item => item.timeOfDay === part || item.timeOfDay === 'either');
  const pool = fit.length ? fit : recipes;
  const day = Math.floor((+now - now.getTimezoneOffset() * 60_000) / 86_400_000);
  return pool[day % Math.max(1, pool.length)];
}

// Every distinct ingredient across the recipes, in first-seen order.
export const pantry = (recipes: LibraryRecipe[]) => [
  ...new Map(recipes.flatMap(item => item.ingredients.map(i => [i.id, i] as const))).values(),
];
