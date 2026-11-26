import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { check } from '../src/check.ts';
import type { Db } from '../src/store.ts';
import { knowledge } from './db.ts';
const photos = new Set(['ingredients/chickpea-flour.jpg', 'ingredients/rose-water.jpg', 'recipes/besan-pack.jpg']);
const photoExists = (path: string) => photos.has(path);
const problemsOf = async (db: Db, entry: string) =>
  (await check(db, photoExists)).filter((p) => p.entry === entry).map((p) => p.problem);

/** A small knowledge base where everything is published and passes the checklist. */
async function knowledgeBase(t: TestContext) {
  const db = await knowledge(t);
  await db.query(`
    INSERT INTO skin_goal VALUES ('dry-feel', 'Less dry feel', 'Skin that feels less tight and dry.');
    INSERT INTO exclusion VALUES ('legume-allergy', 'Are you allergic to chickpeas or other legumes?');
    INSERT INTO source VALUES ('study-1', 'study', 'A. Author (2020). A study. Journal 1(1).', 'p. 3', NULL);
    INSERT INTO ingredient VALUES
      ('chickpea-flour', 'Chickpea flour', 'Fine flour', 'food', NULL, 1.5, 3.0, 'ingredients/chickpea-flour.jpg', NULL, 'published'),
      ('rose-water', 'Rose water', 'Distilled water', 'cosmetic', NULL, 2.0, 5.0, 'ingredients/rose-water.jpg', NULL, 'published');
    INSERT INTO ingredient_shop VALUES ('chickpea-flour', 'indian_grocer'), ('rose-water', 'tokos');
    INSERT INTO ingredient_exclusion VALUES ('chickpea-flour', 'legume-allergy');
    INSERT INTO recipe VALUES ('besan-pack', 'Chickpea flour pack', 'Mix into a paste and spread thinly.', 600, 2, 'either', 'free', 'recipes/besan-pack.jpg', 1, 'published');
    INSERT INTO recipe_ingredient VALUES ('besan-pack', 1, 'chickpea-flour', 2, 'tbsp'), ('besan-pack', 2, 'rose-water', 1, 'tbsp');
    INSERT INTO recipe_skin_goal VALUES ('besan-pack', 'dry-feel', 'early_research');
    INSERT INTO recipe_skin_feel VALUES ('besan-pack', 'dry');
    INSERT INTO recipe_source VALUES ('besan-pack', 'study-1', 'Chickpea flour paste left skin feeling softer.');
    INSERT INTO step VALUES
      ('patch-test', 'Patch test', 'Dab a little on your inner arm and wait a day.', NULL, NULL, NULL, NULL, 'published'),
      ('rinse', 'Rinse with cool water', '', NULL, 30, 0, 1, 'published'),
      ('besan-pack', 'Chickpea flour pack', '', 'besan-pack', NULL, NULL, NULL, 'published');
    INSERT INTO starter_routine VALUES ('dry-pm', 'Evening comfort', 'For skin that feels dry.', 'dry-feel', 'dry', 'pm', 'published');
    INSERT INTO starter_routine_step VALUES ('dry-pm', 1, 'besan-pack'), ('dry-pm', 2, 'rinse');
  `);
  return db;
}

test('a complete, published knowledge base has no problems', async (t) => {
  assert.deepEqual(await check(await knowledgeBase(t), photoExists), []);
});

test('a checked recipe must say how to prepare it, how long to leave it on, how often and when', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE recipe SET instructions = '  ', leave_on_seconds = NULL, max_per_week = NULL, time_of_day = NULL, status = 'checked'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), [
    'has no instructions', 'has no leave-on time', 'has no weekly limit', 'has no time of day',
  ]);
});

test('a draft can be incomplete', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE starter_routine SET status = 'draft'; UPDATE step SET status = 'draft' WHERE id = 'besan-pack';
           UPDATE recipe SET instructions = NULL, leave_on_seconds = NULL, status = 'draft'`);
  assert.deepEqual(await check(db, photoExists), []);
});

test('a checked recipe needs a skin goal, a skin feel, ingredients and a source', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`DELETE FROM recipe_skin_goal; DELETE FROM recipe_skin_feel; DELETE FROM recipe_ingredient; DELETE FROM recipe_source;`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), [
    'has no skin goal', 'suits no skin feel', 'has no ingredients', 'cites no source',
  ]);
});

test('a grade above Traditional use needs a study among its sources', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE source SET kind = 'classical_text'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), ['is graded early research for dry-feel but cites no study']);
  await db.query(`UPDATE recipe_skin_goal SET evidence_grade = 'traditional_use'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), []);
});

test("a recipe's ingredients must be at least as far along as the recipe, and never retired", async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE ingredient SET status = 'checked' WHERE id = 'chickpea-flour'; UPDATE ingredient SET status = 'retired' WHERE id = 'rose-water'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), [
    'uses ingredient chickpea-flour, which is only checked',
    'uses ingredient rose-water, which is retired',
  ]);
  await db.query(`UPDATE recipe SET status = 'checked'; UPDATE ingredient SET status = 'checked'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), []);
});

test('a recipe cannot use an advised-against ingredient', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE ingredient SET advised_against_reason = 'Irritates.' WHERE id = 'rose-water'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), ['uses rose-water, which Tvacha advises against']);
});

test('a checked ingredient needs its form, grade, where to buy it and a price range', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE ingredient SET form = NULL, grade = NULL, price_min_eur = NULL, status = 'checked' WHERE id = 'rose-water';
           DELETE FROM ingredient_shop WHERE ingredient_id = 'rose-water'`);
  assert.deepEqual(await problemsOf(db, 'ingredient rose-water'), [
    'has no form', 'has no grade (food or cosmetic)', 'has no shop to buy it in', 'has no price range',
  ]);
});

test('an advised-against ingredient only needs its reason', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`INSERT INTO ingredient (id, name, advised_against_reason, status) VALUES ('baking-soda', 'Baking soda', 'Too alkaline for skin.', 'published')`);
  assert.deepEqual(await problemsOf(db, 'ingredient baking-soda'), []);
});

test('published ingredients and recipes need a photo that exists', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE ingredient SET photo = NULL WHERE id = 'rose-water'; UPDATE recipe SET photo = 'recipes/missing.jpg'`);
  assert.deepEqual(await problemsOf(db, 'ingredient rose-water'), ['has no photo']);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), ['has no photo at photos/recipes/missing.jpg']);
});

test("a recipe step takes its timer from the recipe's leave-on time, and the recipe must keep up", async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE step SET timer_on_seconds = 60, timer_reps = 1 WHERE id = 'besan-pack'; UPDATE recipe SET status = 'checked'`);
  assert.deepEqual(await problemsOf(db, 'step besan-pack'), [
    "has its own timer, but a recipe step uses the recipe's leave-on time",
    'uses recipe besan-pack, which is only checked',
  ]);
});

test('a starter routine needs steps, and its steps must keep up', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE step SET status = 'draft' WHERE id = 'rinse'`);
  assert.deepEqual(await problemsOf(db, 'starter routine dry-pm'), ['uses step rinse, which is a draft']);
  await db.query(`DELETE FROM starter_routine_step`);
  assert.deepEqual(await problemsOf(db, 'starter routine dry-pm'), ['has no steps']);
});

test('a starter routine leaves out the Patch test, which the app adds before new recipes', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`INSERT INTO starter_routine_step VALUES ('dry-pm', 3, 'patch-test')`);
  assert.deepEqual(await problemsOf(db, 'starter routine dry-pm'), ['includes the Patch test step, which the app adds itself']);
});

test("a starter routine's recipes must be free and fit its skin goal, skin feel and time of day", async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`INSERT INTO skin_goal VALUES ('even-tone-after-sun', 'Even tone after sun', 'Fading a sun tan.');
           UPDATE starter_routine SET skin_goal_id = 'even-tone-after-sun', skin_feel = 'oily';
           UPDATE recipe SET tier = 'paid', time_of_day = 'am'`);
  assert.deepEqual(await problemsOf(db, 'starter routine dry-pm'), [
    'uses recipe besan-pack, which is paid: starter routines use free recipes only',
    'uses recipe besan-pack, which is not for even-tone-after-sun',
    'uses recipe besan-pack, which does not suit oily skin',
    'uses recipe besan-pack, which is for am only',
  ]);
});

test('the Patch test step must be published before any starter routine is', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE step SET status = 'checked' WHERE id = 'patch-test'`);
  assert.deepEqual(await problemsOf(db, 'step patch-test'), ['must be published before any starter routine is']);
  await db.query(`DELETE FROM step WHERE id = 'patch-test'`);
  assert.deepEqual(await problemsOf(db, 'step patch-test'), ['must be published before any starter routine is']);
});

test('text people see never claims safety, proof or cures, names a condition, or promises fairness', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE recipe SET instructions = 'Proven to cure Acne. Safe for everyone.';
           UPDATE recipe_source SET claim = 'A treatment for eczema.';
           UPDATE skin_goal SET description = 'Skin whitening.'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), [
    'uses the banned word "proven" in instructions',
    'uses the banned word "cure" in instructions',
    'uses the banned word "acne" in instructions',
    'uses the banned word "safe" in instructions',
    'uses the banned word "treatment" in its claim from study-1',
    'uses the banned word "eczema" in its claim from study-1',
  ]);
  assert.deepEqual(await problemsOf(db, 'skin goal dry-feel'), ['uses the banned word "whitening" in description']);
});

test('cautions are checked for banned words too', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`INSERT INTO caution VALUES ('scrub', 'Scrubbing is not safe on acne.'), ('stain', 'Turmeric stains cloth.');
           INSERT INTO ingredient_caution VALUES ('chickpea-flour', 'scrub'), ('chickpea-flour', 'stain');`);
  assert.deepEqual(await problemsOf(db, 'caution scrub'), ['uses the banned word "safe" in text', 'uses the banned word "acne" in text']);
  assert.deepEqual(await problemsOf(db, 'caution stain'), []);
});

test('banned words match whole words only', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE recipe SET instructions = 'Store it securely; it is unsafe to keep leftovers.'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), []);
});

test('lightening wording in any form is banned', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`UPDATE recipe SET instructions = 'Lightens spots for lighter skin.'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), [
    'uses the banned word "lightens" in instructions',
    'uses the banned word "lighter skin" in instructions',
  ]);
});

test('a checked recipe names each ingredient with an amount, and contains nothing hazardous', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`
    INSERT INTO substance (id, name, kind, origin) VALUES ('licorice', 'Licorice', 'plant', 'seed');
    INSERT INTO recipe_ingredient (recipe_id, position, substance_id, name_in_source) VALUES ('besan-pack', 3, 'licorice', 'Yashtimadhii');
    UPDATE recipe_ingredient SET amount = NULL, unit = NULL, amount_text = 'a little' WHERE position = 2;
    UPDATE recipe SET hazards = 'Mercury'`);
  assert.deepEqual(await problemsOf(db, 'recipe besan-pack'), [
    'ingredient 2 (rose-water) needs an amount and a unit',
    'ingredient 3 (Yashtimadhii) is not yet a Tvacha ingredient',
    'contains hazardous substances: Mercury',
  ]);
});
