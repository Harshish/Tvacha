import { parseClock } from './timer';
import type { AnyRecipe, Ingredient, Plan, Recipe } from './types';

export type RecipeKind = 'tvacha' | 'reviewed' | 'personal';

export const ingredientLabel = ({ name, amount }: Ingredient) =>
  amount ? `${name} · ${amount}` : name;

// Where a recipe comes from. Tvacha recipes (the knowledge-base library) have `library:` ids; a personal copy gets a new id.
export const recipeKind = (recipe: AnyRecipe): RecipeKind =>
  recipe.id.startsWith('library:') ? 'tvacha' : 'review' in recipe ? 'reviewed' : 'personal';

export const isReviewed = (recipe?: AnyRecipe): recipe is AnyRecipe & { review: object } =>
  !!recipe && 'review' in recipe;

// A personal recipe copied from a Tvacha or reviewed one: same content, none of its review.
export const personalCopy = (
  { name, ingredients, instructions, leaveOn }: Recipe,
  id: string,
): Recipe => ({ id, name: `${name} (personal)`, ingredients, instructions, leaveOn });

export const blankRecipe = (id: string): Recipe => ({
  id,
  name: '',
  ingredients: [],
  instructions: '',
});

// The id the next new personal recipe gets.
export const nextPersonalRecipeId = (plan: Plan) => `personal:${plan.recipes.length + 1}`;

// Adds the recipe, or replaces the one with the same id.
export const saveRecipe = (plan: Plan, recipe: Recipe): Plan => ({
  ...plan,
  recipes: plan.recipes.some(item => item.id === recipe.id)
    ? plan.recipes.map(item => (item.id === recipe.id ? recipe : item))
    : [...plan.recipes, recipe],
});

export type RecipeDraft = Recipe & { leaveOnText: string };

// Trims a recipe form, or explains what to fix.
export function validateRecipe(
  draft: RecipeDraft,
): { recipe: Recipe; error?: undefined } | { error: string; recipe?: undefined } {
  const name = draft.name.trim();
  const ingredients = draft.ingredients.map(item => ({
    name: item.name.trim(),
    amount: item.amount.trim(),
  }));
  if (!name || ingredients.some(item => !item.name)) {
    return { error: 'Name the recipe and each ingredient. Amounts are optional.' };
  }
  const leaveOnText = draft.leaveOnText.trim();
  const leaveOn = leaveOnText ? parseClock(leaveOnText) : undefined;
  if (leaveOnText && !leaveOn) {
    return { error: 'Enter a leave-on time in m:ss, such as 10:00, or leave it empty.' };
  }
  const { leaveOnText: _text, ...recipe } = draft;
  return {
    recipe: { ...recipe, name, ingredients, instructions: draft.instructions.trim(), leaveOn },
  };
}
