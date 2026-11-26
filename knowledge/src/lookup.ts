import type { Db } from './store.ts';

export type Status = 'draft' | 'checked' | 'published' | 'retired';
export type Match =
  | { kind: 'ingredient'; id: string; name: string; status: Status; advisedAgainst?: string }
  | { kind: 'skin_goal'; id: string; name: string }
  | { kind: 'substance'; id: string; name: string; hazard?: string };

/** Finds the entry a name refers to, by canonical name or alias, ignoring case and surrounding spaces: an ingredient first,
 * then a skin goal, then the substance something is made of. */
export async function lookup(db: Db, name: string): Promise<Match | undefined> {
  const params = [name.trim()];
  const { rows: [ingredient] } = await db.query<{ id: string; name: string; status: Status; advisedAgainst: string | null }>(`
    SELECT id, name, status, advised_against_reason AS "advisedAgainst" FROM ingredient
    WHERE name = $1 OR id IN (SELECT ingredient_id FROM alias WHERE alias = $1)`, params);
  if (ingredient) {
    const { advisedAgainst, ...entry } = ingredient;
    return { kind: 'ingredient', ...entry, ...(advisedAgainst ? { advisedAgainst } : {}) };
  }
  const { rows: [goal] } = await db.query<{ id: string; name: string }>(`
    SELECT id, name FROM skin_goal
    WHERE name = $1 OR id IN (SELECT skin_goal_id FROM alias WHERE alias = $1)`, params);
  if (goal) return { kind: 'skin_goal', ...goal };
  const { rows: [substance] } = await db.query<{ id: string; name: string; hazard: string | null }>(`
    SELECT id, name, hazard FROM substance
    WHERE name = $1 OR lower(botanical_name) = lower($1) OR id IN (SELECT substance_id FROM substance_alias WHERE alias = $1)
    ORDER BY id LIMIT 1`, params);
  if (!substance) return undefined;
  const { hazard, ...entry } = substance;
  return { kind: 'substance', ...entry, ...(hazard ? { hazard } : {}) };
}
