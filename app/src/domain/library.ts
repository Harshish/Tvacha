import { isEvening } from './calendar';
import type { Recipe } from './types';

// Tvacha recipes from the knowledge base, as the app models them. See services/knowledge for where they come from.

export type SkinGoal = 'dry-feel' | 'even-tone-after-sun';
export type SkinFeel = 'dry' | 'oily' | 'combination' | 'sensitive';
export type EvidenceGrade = 'traditional_use' | 'early_research' | 'clinical_evidence';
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
  goals: SkinGoal[];
  feels: SkinFeel[];
  grade: EvidenceGrade;
  leaveOnMinutes: number;
  perWeek: number;
  timeOfDay: TimeOfDay;
  ingredients: LibraryIngredient[];
  method: string[];
  // `exclusions` rule a person out; `cautions` are what to know before making it.
  exclusions: string[];
  cautions: string[];
  draft: boolean;
};

export const goals: Record<SkinGoal, { label: string; hint: string }> = {
  'dry-feel': { label: 'Less dry feel', hint: 'For skin that feels tight or rough' },
  'even-tone-after-sun': { label: 'Even tone after sun', hint: 'Detan, glow and a brighter look' },
};
export const skinGoals = Object.keys(goals) as SkinGoal[];
export const isSkinGoal = (goal: string): goal is SkinGoal => goal in goals;

export const grades: Record<EvidenceGrade, { label: string; level: 1 | 2 | 3; detail: string }> = {
  traditional_use: {
    label: 'Traditional use',
    level: 1,
    detail: 'Used in Ayurvedic practice. Not yet studied in people for this goal.',
  },
  early_research: {
    label: 'Early research',
    level: 2,
    detail: 'Small or early studies in people point the same way.',
  },
  clinical_evidence: {
    label: 'Clinical evidence',
    level: 3,
    detail: 'Controlled studies in people support it for this goal.',
  },
};

export const times: Record<TimeOfDay, string> = {
  am: 'Morning',
  pm: 'Evening',
  either: 'Any time',
};

const fractions: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
export const amountLabel = ({ amount, unit }: { amount: number; unit: Unit }) => {
  const whole = Math.floor(amount);
  const part = fractions[amount - whole] ?? '';
  return `${whole || !part ? whole : ''}${part} ${unit}`;
};

// Share of the bowl, in teaspoons (about 5 ml, or 4 g of powder).
export const parts = ({ amount, unit }: { amount: number; unit: Unit }) =>
  amount * { tsp: 1, tbsp: 3, ml: 0.2, g: 0.25 }[unit];

/** The recipe in the planner's shape, for shopping and personal copies. */
export const asRecipe = (recipe: LibraryRecipe): Recipe => ({
  id: recipe.id,
  name: recipe.name,
  ingredients: recipe.ingredients.map(item => ({ name: item.name, amount: amountLabel(item) })),
  instructions: recipe.method.map((line, i) => `${i + 1}. ${line}`).join('\n'),
  leaveOn: recipe.leaveOnMinutes * 60,
});

// --- Browsing.

export const missingIngredients = (recipe: LibraryRecipe, have: Set<PantryId>) =>
  recipe.ingredients.filter(item => !have.has(item.id)).length;

// Recipes for the goal (all when none), those you can make with `have` first.
export function browseRecipes(
  recipes: LibraryRecipe[],
  goal: SkinGoal | undefined,
  have: Set<PantryId>,
) {
  const list = recipes.filter(item => !goal || item.goals.includes(goal));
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
