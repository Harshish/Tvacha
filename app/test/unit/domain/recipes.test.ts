import { emptyPlan } from '@/domain/plan';
import {
  ingredientLabel,
  isReviewed,
  nextPersonalRecipeId,
  personalCopy,
  recipeKind,
  saveRecipe,
  validateRecipe,
} from '@/domain/recipes';
import type { Recipe, ReviewedRecipe } from '@/domain/types';

const recipe: Recipe = {
  id: 'personal:1',
  name: 'Paste',
  ingredients: [{ name: 'Gram flour', amount: '1 tbsp' }],
  instructions: 'Mix.',
  leaveOn: 600,
};
const reviewed: ReviewedRecipe = {
  ...recipe,
  id: 'reviewed:qa:v1',
  review: { traditionalUse: 't', humanEvidence: 'h', stopInstructions: 's' },
};

it('tells personal, reviewed and Tvacha recipes apart', () => {
  expect(recipeKind(recipe)).toBe('personal');
  expect(recipeKind(reviewed)).toBe('reviewed');
  expect(recipeKind({ ...recipe, id: 'library:ubtan' })).toBe('tvacha');
  expect(isReviewed(reviewed)).toBe(true);
  expect(isReviewed(recipe)).toBe(false);
  expect(isReviewed(undefined)).toBe(false);
});

it('labels an ingredient with its amount when it has one', () => {
  expect(ingredientLabel({ name: 'Honey', amount: '1 tsp' })).toBe('Honey · 1 tsp');
  expect(ingredientLabel({ name: 'Honey', amount: '' })).toBe('Honey');
});

it('copies a recipe as personal, without its review', () => {
  const copy = personalCopy(reviewed, 'personal:2');
  expect(copy).toEqual({ ...recipe, id: 'personal:2', name: 'Paste (personal)' });
  expect(recipeKind(copy)).toBe('personal');
});

it('adds a new recipe and replaces one with the same id', () => {
  const added = saveRecipe(emptyPlan, recipe);
  expect(added.recipes).toEqual([recipe]);
  expect(nextPersonalRecipeId(added)).toBe('personal:2');
  const edited = { ...recipe, name: 'Paste, thinner' };
  expect(saveRecipe(added, edited).recipes).toEqual([edited]);
});

describe('validateRecipe', () => {
  it('trims fields and parses the leave-on time', () =>
    expect(
      validateRecipe({
        id: 'personal:1',
        name: ' Paste ',
        ingredients: [{ name: ' Gram flour ', amount: ' 1 tbsp ' }],
        instructions: ' Mix. ',
        leaveOnText: '10:00',
      }),
    ).toEqual({ recipe }));

  it('allows no leave-on time', () =>
    expect(validateRecipe({ ...recipe, leaveOnText: ' ' }).recipe?.leaveOn).toBeUndefined());

  it.each([
    [{ name: '' }, 'Name the recipe and each ingredient. Amounts are optional.'],
    [
      { ingredients: [{ name: ' ', amount: '1' }] },
      'Name the recipe and each ingredient. Amounts are optional.',
    ],
    [{ leaveOnText: '0:00' }, 'Enter a leave-on time in m:ss, such as 10:00, or leave it empty.'],
    [{ leaveOnText: 'soon' }, 'Enter a leave-on time in m:ss, such as 10:00, or leave it empty.'],
  ])('rejects %p', (patch, error) =>
    expect(validateRecipe({ ...recipe, leaveOnText: '', ...patch })).toEqual({ error }),
  );
});
