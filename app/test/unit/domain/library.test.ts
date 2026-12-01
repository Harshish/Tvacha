import {
  amountLabel,
  asRecipe,
  browseRecipes,
  featuredRecipe,
  missingIngredients,
  pantry,
  parts,
  type LibraryRecipe,
} from '@/domain/library';
import { toLibraryRecipes, type ExportedLibrary } from '@/services/knowledge/libraryMapper';

const exported: ExportedLibrary = require('../../fixtures/library.json');

it('maps the server response, keeping drafts only when asked', () => {
  const all = toLibraryRecipes(exported, { includeDrafts: true });
  expect(all.length).toBe(exported.recipes.length);
  const ubtan = all.find(r => r.name === 'Golden ubtan')!;
  expect(ubtan.id).toMatch(/^library:/);
  expect(ubtan).toMatchObject({ goal: 'even-tone-after-sun', draft: true });
  expect(ubtan.ingredients[0]).toEqual(
    expect.objectContaining({ name: expect.any(String), color: expect.any(String) }),
  );
  // The fixture holds drafts only, so a release build would see none.
  expect(toLibraryRecipes(exported, { includeDrafts: false })).toEqual([]);
});

it('drops recipes for goals the app does not know, and defaults missing cautions', () => {
  const [base] = exported.recipes;
  const mapped = toLibraryRecipes(
    {
      ...exported,
      recipes: [
        { ...base, status: 'published', goals: ['unknown'] },
        { ...base, id: 'other', status: 'published', cautions: undefined },
      ],
    },
    { includeDrafts: false },
  );
  expect(mapped.map(r => r.id)).toEqual(['library:other']);
  expect(mapped[0].cautions).toEqual([]);
});

it('labels amounts with fractions and measures parts in teaspoons', () => {
  expect(amountLabel({ amount: 0.5, unit: 'tsp' })).toBe('½ tsp');
  expect(amountLabel({ amount: 1.25, unit: 'tbsp' })).toBe('1¼ tbsp');
  expect(amountLabel({ amount: 2, unit: 'g' })).toBe('2 g');
  expect(parts({ amount: 1, unit: 'tbsp' })).toBe(3);
  expect(parts({ amount: 5, unit: 'ml' })).toBe(1);
});

describe('browsing', () => {
  const recipes = toLibraryRecipes(exported, { includeDrafts: true });

  it('converts a recipe to the planner shape with numbered steps and leave-on seconds', () => {
    const recipe = asRecipe(recipes[0]);
    expect(recipe.leaveOn).toBe(recipes[0].leaveOnMinutes * 60);
    expect(recipe.instructions.split('\n')[0]).toMatch(/^1\. /);
  });

  it('filters by goal and puts what you can make first', () => {
    const dry = browseRecipes(recipes, 'dry-feel', new Set());
    expect(dry.every(r => r.goals.includes('dry-feel'))).toBe(true);
    const have = new Set(dry[dry.length - 1].ingredients.map(i => i.id));
    const missing = browseRecipes(recipes, 'dry-feel', have).map(r => missingIngredients(r, have));
    expect(missing[0]).toBe(0);
    expect(missing).toEqual([...missing].sort((a, b) => a - b));
  });

  it('features a recipe for the time of day, stable within a day', () => {
    const morning = new Date(2027, 0, 4, 9);
    const evening = new Date(2027, 0, 4, 20);
    const pick = (now: Date) => featuredRecipe(recipes, now) as LibraryRecipe;
    expect(['am', 'either']).toContain(pick(morning).timeOfDay);
    expect(['pm', 'either']).toContain(pick(evening).timeOfDay);
    expect(pick(new Date(2027, 0, 4, 10))).toBe(pick(morning));
    expect(featuredRecipe([], morning)).toBeUndefined();
  });

  it('collects each pantry ingredient once', () => {
    const ids = pantry(recipes).map(i => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
