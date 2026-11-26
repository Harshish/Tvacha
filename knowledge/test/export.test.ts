import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { exportLibrary } from '../src/export.ts';
import { libraryServer } from '../src/serve.ts';
import { knowledge } from './db.ts';

async function kb(t: TestContext) {
  const db = await knowledge(t);
  await db.query(`
    INSERT INTO skin_goal VALUES ('dry-feel', 'Less dry feel', 'Skin that feels less tight.');
    INSERT INTO exclusion VALUES ('milk-allergy', 'Are you allergic to milk?'), ('broken-skin', 'Is the skin broken?');
    INSERT INTO ingredient (id, name, form, color, status) VALUES
      ('plain-yogurt', 'Plain yogurt', 'Full-fat', '#f3ebdc', 'draft'), ('turmeric-powder', 'Turmeric, dried powder', 'Powder', NULL, 'draft');
    INSERT INTO ingredient (id, name, advised_against_reason, status) VALUES ('lemon-juice', 'Lemon juice', 'Irritates.', 'draft');
    INSERT INTO ingredient_exclusion VALUES ('plain-yogurt', 'milk-allergy');
    INSERT INTO recipe (id, name, summary, instructions, leave_on_seconds, max_per_week, time_of_day, status, version) VALUES
      ('curd-mask', 'Curd mask', 'Cool and simple.', E'1. Stir well.\\n2. Apply thinly.', 900, 3, 'pm', 'draft', 2),
      ('glow-paste', 'Glow paste', NULL, 'Mix.', 600, 2, 'either', 'published', 1),
      ('half-done', 'Half done', NULL, 'Mix.', NULL, 2, 'am', 'draft', 1),
      ('sour-mask', 'Sour mask', NULL, 'Mix.', 600, 2, 'am', 'draft', 1),
      ('old-mask', 'Old mask', NULL, 'Mix.', 600, 2, 'am', 'retired', 1);
    INSERT INTO recipe (id, name, instructions, leave_on_seconds, max_per_week, time_of_day, status, hazards) VALUES
      ('classic', 'Classic', 'Mix.', 600, 2, 'am', 'draft', 'Mercury');
    INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, amount, unit) VALUES
      ('curd-mask', 1, 'plain-yogurt', 1, 'tbsp'), ('curd-mask', 2, 'turmeric-powder', 0.25, 'tsp'),
      ('glow-paste', 1, 'turmeric-powder', 0.5, 'tsp'), ('half-done', 1, 'plain-yogurt', 1, 'tbsp'),
      ('sour-mask', 1, 'lemon-juice', 1, 'tsp'), ('old-mask', 1, 'plain-yogurt', 1, 'tbsp'), ('classic', 1, 'plain-yogurt', 1, 'tbsp');
    INSERT INTO recipe_skin_goal SELECT id, 'dry-feel', 'traditional_use' FROM recipe;
    INSERT INTO recipe_skin_feel VALUES ('curd-mask', 'dry'), ('curd-mask', 'sensitive');
    INSERT INTO recipe_exclusion VALUES ('curd-mask', 'broken-skin');
    INSERT INTO caution VALUES ('turmeric-stains', 'Turmeric stains skin and cloth yellow.'), ('rinse-cool', 'Rinse with cool water.');
    INSERT INTO ingredient_caution VALUES ('turmeric-powder', 'turmeric-stains');
    INSERT INTO recipe_caution VALUES ('curd-mask', 'rinse-cool');`);
  return db;
}

test('the library holds published recipes only, unless drafts are asked for', async (t) => {
  const library = await exportLibrary(await kb(t));
  assert.deepEqual(library.recipes.map((r) => r.id), ['glow-paste']);
  assert.deepEqual(Object.keys(library.ingredients), ['turmeric-powder']);
});

test('with drafts, the library adds complete drafts, in the shape the app reads', async (t) => {
  const library = await exportLibrary(await kb(t), { drafts: true });
  assert.deepEqual(library.recipes.map((r) => r.id), ['curd-mask', 'glow-paste']);
  assert.deepEqual(library.recipes[0], {
    id: 'curd-mask', status: 'draft', version: 2, name: 'Curd mask', summary: 'Cool and simple.', goals: ['dry-feel'],
    grade: 'traditional_use', feels: ['dry', 'sensitive'], leaveOnMinutes: 15, perWeek: 3, timeOfDay: 'pm',
    ingredients: [{ id: 'plain-yogurt', amount: 1, unit: 'tbsp' }, { id: 'turmeric-powder', amount: 0.25, unit: 'tsp' }],
    method: ['Stir well.', 'Apply thinly.'],
    exclusions: ['Is the skin broken?', 'Are you allergic to milk?'],
    cautions: ['Rinse with cool water.', 'Turmeric stains skin and cloth yellow.'],
  });
});

test("a recipe carries its ingredients' cautions plus its own", async (t) => {
  const library = await exportLibrary(await kb(t), { drafts: true });
  assert.deepEqual(library.recipes.map((r) => [r.id, r.cautions]), [
    ['curd-mask', ['Rinse with cool water.', 'Turmeric stains skin and cloth yellow.']],
    ['glow-paste', ['Turmeric stains skin and cloth yellow.']],
  ]);
});

test('ingredients the recipes use come with how to draw them: their colour, and specks for powders', async (t) => {
  const library = await exportLibrary(await kb(t), { drafts: true });
  assert.deepEqual(library.ingredients, {
    'plain-yogurt': { name: 'Plain yogurt', color: '#f3ebdc', speck: false },
    'turmeric-powder': { name: 'Turmeric, dried powder', color: '#d2b68c', speck: true },
  });
});

test('the server answers GET /library live from the database, drafts only when asked', async (t) => {
  const db = await kb(t);
  const server = libraryServer((drafts) => exportLibrary(db, { drafts }));
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  const { port } = server.address() as { port: number };
  const get = (path: string) => fetch(`http://127.0.0.1:${port}${path}`);

  const published = await get('/library');
  assert.equal(published.status, 200);
  assert.equal(published.headers.get('access-control-allow-origin'), '*');
  assert.deepEqual((await published.json()).recipes.map((r: { id: string }) => r.id), ['glow-paste']);
  assert.deepEqual((await (await get('/library?drafts=1')).json()).recipes.map((r: { id: string }) => r.id), ['curd-mask', 'glow-paste']);

  await db.query(`UPDATE recipe SET name = 'Glow paste, renamed' WHERE id = 'glow-paste'`);
  assert.equal((await (await get('/library')).json()).recipes[0].name, 'Glow paste, renamed');
  assert.equal((await get('/recipes')).status, 404);
});

test('the server reports an unavailable database as 503', async (t) => {
  const server = libraryServer(async () => { throw new Error('connection refused'); });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  t.after(() => server.close());
  t.mock.method(console, 'error', () => {});
  const { port } = server.address() as { port: number };
  assert.equal((await fetch(`http://127.0.0.1:${port}/library`)).status, 503);
});
