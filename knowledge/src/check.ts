import type { DatabaseSync } from 'node:sqlite';

export type Problem = { entry: string; problem: string };

type Row = Record<string, string | number | null>;
const reviewed = "status IN ('checked', 'published')";
// The shared step the app puts before any recipe a person has not used yet.
const patchTest = 'patch-test';
const rank: Record<string, number> = { draft: 0, checked: 1, published: 2 };

// Claims Tvacha never makes, medical conditions it never names, and fairness promises it never gives.
const banned = new RegExp(String.raw`\b(${[
  'safe', 'safer', 'safest', 'safely', 'proven', 'expert[- ]reviewed', 'dermatologist[- ](?:approved|recommended|tested)',
  'cure[sd]?', 'curing', 'treat(?:s|ed|ing|ment|ments)?', 'heal(?:s|ed|ing)?',
  'acne', 'eczema', 'rosacea', 'psoriasis', 'dermatitis', 'melasma', 'vitiligo', 'hyperpigmentation',
  'fairness', 'fair(?:er)? skin', 'whiten\\w*', 'lighten\\w*', 'lighter skin', 'skin[- ]lighten\\w*',
].join('|')})\b`, 'gi');

/** The banned words in a text, lower-cased, each once, in the order they appear. */
function bannedWords(text: unknown): string[] {
  return [...new Set([...String(text ?? '').matchAll(banned)].map((match) => match[0].toLowerCase()))];
}

/** Text people see, per entry, for entries that are Checked or Published (or have no status). */
const shownText: { label: string; table: string; fields: string[]; where: string }[] = [
  { label: 'skin goal', table: 'skin_goal', fields: ['name', 'description'], where: '1' },
  { label: 'exclusion', table: 'exclusion', fields: ['question'], where: '1' },
  { label: 'ingredient', table: 'ingredient', fields: ['name', 'advised_against_reason'], where: reviewed },
  { label: 'recipe', table: 'recipe', fields: ['name', 'instructions'], where: reviewed },
  { label: 'step', table: 'step', fields: ['name', 'note'], where: reviewed },
  { label: 'starter routine', table: 'starter_routine', fields: ['name', 'description'], where: reviewed },
];

/** Why an entry cannot rely on another, if it cannot: the other must be at least as far along and not retired. */
function behind(parent: unknown, child: unknown): string | undefined {
  if (child === 'retired') return 'which is retired';
  if (rank[String(child)] < rank[String(parent)]) return child === 'draft' ? 'which is a draft' : `which is only ${child}`;
  return undefined;
}

/** Runs the entry checklist on every Checked and Published entry. An empty list means all pass. */
export function check(db: DatabaseSync, photoExists: (path: string) => boolean): Problem[] {
  const problems: Problem[] = [];
  const all = (sql: string, ...params: string[]) => db.prepare(sql).all(...params) as Row[];
  const photo = (entry: Row, flag: (problem: string) => void) => {
    if (entry.status !== 'published') return;
    if (entry.photo === null) flag('has no photo');
    else if (!photoExists(String(entry.photo))) flag(`has no photo at photos/${entry.photo}`);
  };

  for (const ingredient of all(`SELECT * FROM ingredient WHERE ${reviewed} AND advised_against_reason IS NULL ORDER BY id`)) {
    const flag = (problem: string) => problems.push({ entry: `ingredient ${ingredient.id}`, problem });
    if (!String(ingredient.form ?? '').trim()) flag('has no form');
    if (ingredient.grade === null) flag('has no grade (food or cosmetic)');
    if (!all('SELECT 1 FROM ingredient_shop WHERE ingredient_id = ?', String(ingredient.id)).length) flag('has no shop to buy it in');
    if (ingredient.price_min_eur === null || ingredient.price_max_eur === null) flag('has no price range');
    else if (Number(ingredient.price_min_eur) > Number(ingredient.price_max_eur)) flag('has a price range whose minimum is above its maximum');
    photo(ingredient, flag);
  }

  for (const recipe of all(`SELECT * FROM recipe WHERE ${reviewed} ORDER BY id`)) {
    const flag = (problem: string) => problems.push({ entry: `recipe ${recipe.id}`, problem });
    if (!String(recipe.instructions ?? '').trim()) flag('has no instructions');
    if (recipe.leave_on_seconds === null) flag('has no leave-on time');
    if (recipe.max_per_week === null) flag('has no weekly limit');
    if (recipe.time_of_day === null) flag('has no time of day');
    photo(recipe, flag);
    const id = String(recipe.id);
    const goals = all('SELECT skin_goal_id, evidence_grade FROM recipe_skin_goal WHERE recipe_id = ? ORDER BY skin_goal_id', id);
    if (!goals.length) flag('has no skin goal');
    if (!all('SELECT 1 FROM recipe_skin_feel WHERE recipe_id = ?', id).length) flag('suits no skin feel');
    const ingredients = all(`
      SELECT i.id, i.status, i.advised_against_reason FROM recipe_ingredient ri JOIN ingredient i ON i.id = ri.ingredient_id
      WHERE ri.recipe_id = ? GROUP BY i.id ORDER BY i.id`, id);
    if (!ingredients.length) flag('has no ingredients');
    for (const ingredient of ingredients) {
      const why = behind(recipe.status, ingredient.status);
      if (why) flag(`uses ingredient ${ingredient.id}, ${why}`);
      if (ingredient.advised_against_reason !== null) flag(`uses ${ingredient.id}, which Tvacha advises against`);
    }
    const sources = all('SELECT s.kind FROM recipe_source rs JOIN source s ON s.id = rs.source_id WHERE rs.recipe_id = ?', id);
    if (!sources.length) flag('cites no source');
    else if (!sources.some((s) => s.kind === 'study')) {
      for (const goal of goals.filter((g) => g.evidence_grade !== 'traditional_use')) {
        flag(`is graded ${String(goal.evidence_grade).replace('_', ' ')} for ${goal.skin_goal_id} but cites no study`);
      }
    }
  }

  for (const step of all(`
    SELECT s.*, r.status AS recipe_status FROM step s LEFT JOIN recipe r ON r.id = s.recipe_id
    WHERE s.${reviewed} ORDER BY s.id`)) {
    const flag = (problem: string) => problems.push({ entry: `step ${step.id}`, problem });
    if (step.recipe_id === null) continue;
    if (step.timer_on_seconds !== null) flag("has its own timer, but a recipe step uses the recipe's leave-on time");
    const why = behind(step.status, step.recipe_status);
    if (why) flag(`uses recipe ${step.recipe_id}, ${why}`);
  }

  const starters = all(`SELECT * FROM starter_routine WHERE ${reviewed} ORDER BY id`);
  for (const starter of starters) {
    const flag = (problem: string) => problems.push({ entry: `starter routine ${starter.id}`, problem });
    const id = String(starter.id);
    const steps = all(`
      SELECT s.id, s.status FROM starter_routine_step rs JOIN step s ON s.id = rs.step_id
      WHERE rs.starter_routine_id = ? GROUP BY s.id ORDER BY MIN(rs.position)`, id);
    if (!steps.length) flag('has no steps');
    for (const step of steps) {
      if (step.id === patchTest) flag('includes the Patch test step, which the app adds itself');
      const why = behind(starter.status, step.status);
      if (why) flag(`uses step ${step.id}, ${why}`);
    }
    const recipes = all(`
      SELECT r.id, r.tier, r.time_of_day,
        EXISTS (SELECT 1 FROM recipe_skin_goal g WHERE g.recipe_id = r.id AND g.skin_goal_id = ?2) AS fits_goal,
        EXISTS (SELECT 1 FROM recipe_skin_feel f WHERE f.recipe_id = r.id AND f.skin_feel = ?3) AS fits_feel
      FROM starter_routine_step rs JOIN step s ON s.id = rs.step_id JOIN recipe r ON r.id = s.recipe_id
      WHERE rs.starter_routine_id = ?1 GROUP BY r.id ORDER BY MIN(rs.position)`, id, String(starter.skin_goal_id), String(starter.skin_feel));
    for (const recipe of recipes) {
      const uses = `uses recipe ${recipe.id}, which`;
      if (recipe.tier !== 'free') flag(`${uses} is paid: starter routines use free recipes only`);
      if (!recipe.fits_goal) flag(`${uses} is not for ${starter.skin_goal_id}`);
      if (!recipe.fits_feel) flag(`${uses} does not suit ${starter.skin_feel} skin`);
      if (recipe.time_of_day !== null && recipe.time_of_day !== 'either' && recipe.time_of_day !== starter.time_of_day) {
        flag(`${uses} is for ${recipe.time_of_day} only`);
      }
    }
  }

  const patchTestStatus = (db.prepare('SELECT status FROM step WHERE id = ?').get(patchTest) as Row | undefined)?.status;
  if (starters.some((s) => s.status === 'published') && patchTestStatus !== 'published') {
    problems.push({ entry: `step ${patchTest}`, problem: 'must be published before any starter routine is' });
  }

  for (const { label, table, fields, where } of shownText) {
    for (const entry of all(`SELECT id, ${fields.join(', ')} FROM ${table} WHERE ${where} ORDER BY id`)) {
      for (const field of fields) {
        for (const word of bannedWords(entry[field])) {
          problems.push({ entry: `${label} ${entry.id}`, problem: `uses the banned word "${word}" in ${field.replaceAll('_', ' ')}` });
        }
      }
      if (table !== 'recipe') continue;
      for (const source of all('SELECT source_id, claim FROM recipe_source WHERE recipe_id = ? ORDER BY source_id', String(entry.id))) {
        for (const word of bannedWords(source.claim)) {
          problems.push({ entry: `recipe ${entry.id}`, problem: `uses the banned word "${word}" in its claim from ${source.source_id}` });
        }
      }
    }
  }
  return problems;
}
