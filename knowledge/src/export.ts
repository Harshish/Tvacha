import type { Db } from './store.ts';

// The recipe library the planner app reads, live from the knowledge base (served by serve.ts). Published recipes always
// go in. With `drafts`, so do drafts that are complete and safe to show in development builds, which the app labels as
// drafts (ADR 0003). Retired recipes, and drafts still raw from a harvest, always stay out.

export type LibraryRecipe = {
  id: string; status: 'draft' | 'checked' | 'published'; version: number; name: string; summary: string | null;
  goals: string[]; grade: string; feels: string[]; leaveOnMinutes: number; perWeek: number; timeOfDay: 'am' | 'pm' | 'either';
  ingredients: { id: string; amount: number; unit: string }[]; method: string[]; exclusions: string[]; cautions: string[];
};
export type Library = { ingredients: Record<string, { name: string; color: string; speck: boolean }>; recipes: LibraryRecipe[] };

// Ingredients without a colour of their own are drawn in warm sand.
const fallbackColor = '#d2b68c';

export async function exportLibrary(db: Db, { drafts = false } = {}): Promise<Library> {
  const { rows } = await db.query<{
    id: string; status: LibraryRecipe['status']; version: number; name: string; summary: string | null; instructions: string;
    leave_on_seconds: number; max_per_week: number; time_of_day: LibraryRecipe['timeOfDay'];
  }>(`
    SELECT r.* FROM recipe r
    WHERE r.status = 'published' OR ($1::boolean AND
      r.status IN ('draft', 'checked') AND coalesce(r.hazards, '') = ''
      AND r.leave_on_seconds IS NOT NULL AND r.max_per_week IS NOT NULL AND r.time_of_day IS NOT NULL
      AND EXISTS (SELECT 1 FROM recipe_skin_goal g WHERE g.recipe_id = r.id)
      AND EXISTS (SELECT 1 FROM recipe_ingredient i WHERE i.recipe_id = r.id)
      AND NOT EXISTS (
        SELECT 1 FROM recipe_ingredient i LEFT JOIN ingredient n ON n.id = i.ingredient_id
        WHERE i.recipe_id = r.id AND (n.id IS NULL OR i.amount IS NULL OR i.unit IS NULL OR n.advised_against_reason IS NOT NULL)))
    ORDER BY r.id`, [drafts]);
  const library: Library = { ingredients: {}, recipes: [] };
  for (const recipe of rows) {
    const goals = (await db.query<{ skin_goal_id: string; evidence_grade: string }>(
      'SELECT skin_goal_id, evidence_grade FROM recipe_skin_goal WHERE recipe_id = $1 ORDER BY skin_goal_id', [recipe.id])).rows;
    const feels = (await db.query<{ skin_feel: string }>(
      'SELECT skin_feel FROM recipe_skin_feel WHERE recipe_id = $1 ORDER BY skin_feel', [recipe.id])).rows;
    const ingredients = (await db.query<{ id: string; name: string; form: string | null; color: string | null; amount: string; unit: string }>(`
      SELECT n.id, n.name, n.form, n.color, i.amount, i.unit FROM recipe_ingredient i JOIN ingredient n ON n.id = i.ingredient_id
      WHERE i.recipe_id = $1 ORDER BY i.position`, [recipe.id])).rows;
    const exclusions = (await db.query<{ question: string }>(`
      SELECT e.question FROM exclusion e WHERE e.id IN (SELECT exclusion_id FROM recipe_all_exclusion WHERE recipe_id = $1)
      ORDER BY e.id`, [recipe.id])).rows;
    const cautions = (await db.query<{ text: string }>(`
      SELECT c.text FROM caution c WHERE c.id IN (SELECT caution_id FROM recipe_all_caution WHERE recipe_id = $1)
      ORDER BY c.id`, [recipe.id])).rows;
    for (const n of ingredients) {
      library.ingredients[n.id] = { name: n.name, color: n.color ?? fallbackColor, speck: /powder/i.test(`${n.form ?? ''} ${n.name}`) };
    }
    library.recipes.push({
      id: recipe.id, status: recipe.status, version: recipe.version, name: recipe.name, summary: recipe.summary,
      goals: goals.map((g) => g.skin_goal_id), grade: goals[0]?.evidence_grade ?? 'traditional_use', feels: feels.map((f) => f.skin_feel),
      leaveOnMinutes: Math.round(recipe.leave_on_seconds / 60), perWeek: recipe.max_per_week, timeOfDay: recipe.time_of_day,
      ingredients: ingredients.map((n) => ({ id: n.id, amount: Number(n.amount), unit: n.unit })),
      // Steps are one per line; numbering written into the text is dropped.
      method: (recipe.instructions ?? '').split('\n').map((line) => line.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean),
      exclusions: exclusions.map((e) => e.question),
      cautions: cautions.map((c) => c.text),
    });
  }
  library.ingredients = Object.fromEntries(Object.entries(library.ingredients).sort(([a], [b]) => a.localeCompare(b)));
  return library;
}
