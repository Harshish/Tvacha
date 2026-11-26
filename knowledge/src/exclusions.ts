import type { Db } from './store.ts';

export type Exclusion = { id: string; question: string };

/** A recipe's own exclusions plus those of all its ingredients, each once, by id; undefined for an unknown recipe. */
export async function exclusions(db: Db, recipeId: string): Promise<Exclusion[] | undefined> {
  const { rowCount } = await db.query('SELECT 1 FROM recipe WHERE id = $1', [recipeId]);
  if (!rowCount) return undefined;
  const { rows } = await db.query<Exclusion>(`
    SELECT e.id, e.question FROM exclusion e
    WHERE e.id IN (SELECT exclusion_id FROM recipe_all_exclusion WHERE recipe_id = $1)
    ORDER BY e.id`, [recipeId]);
  return rows;
}
