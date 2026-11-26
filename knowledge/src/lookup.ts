import type { DatabaseSync } from 'node:sqlite';

export type Status = 'draft' | 'checked' | 'published' | 'retired';
export type Match =
  | { kind: 'ingredient'; id: string; name: string; status: Status; advisedAgainst?: string }
  | { kind: 'skin_goal'; id: string; name: string };

/** Finds the entry a name refers to, by canonical name or alias, ignoring case and surrounding spaces. */
export function lookup(db: DatabaseSync, name: string): Match | undefined {
  const params = { name: name.trim() };
  const ingredient = db.prepare(`
    SELECT id, name, status, advised_against_reason AS advisedAgainst FROM ingredient
    WHERE name = :name OR id IN (SELECT ingredient_id FROM alias WHERE alias = :name)
  `).get(params) as { id: string; name: string; status: Status; advisedAgainst: string | null } | undefined;
  if (ingredient) {
    const { advisedAgainst, ...entry } = ingredient;
    return { kind: 'ingredient', ...entry, ...(advisedAgainst ? { advisedAgainst } : {}) };
  }
  const goal = db.prepare(`
    SELECT id, name FROM skin_goal
    WHERE name = :name OR id IN (SELECT skin_goal_id FROM alias WHERE alias = :name)
  `).get(params) as { id: string; name: string } | undefined;
  return goal && { kind: 'skin_goal', ...goal };
}
