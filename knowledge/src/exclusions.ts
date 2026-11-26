import type { DatabaseSync } from 'node:sqlite';

export type Exclusion = { id: string; question: string };

/** A recipe's own exclusions plus those of all its ingredients, each once, by id; undefined for an unknown recipe. */
export function exclusions(db: DatabaseSync, recipeId: string): Exclusion[] | undefined {
  if (!db.prepare('SELECT 1 FROM recipe WHERE id = ?').get(recipeId)) return undefined;
  const rows = db.prepare(`
    SELECT e.id, e.question FROM exclusion e
    WHERE e.id IN (SELECT exclusion_id FROM recipe_all_exclusion WHERE recipe_id = ?)
    ORDER BY e.id
  `).all(recipeId) as Exclusion[];
  return rows.map((row) => ({ ...row }));
}
