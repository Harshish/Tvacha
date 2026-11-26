import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/check.ts';
import { build, loadMigrations } from '../src/store.ts';

const migrations = loadMigrations(new URL('../migrations/', import.meta.url));
const photos = new Set(['ingredients/chickpea-flour.jpg', 'ingredients/rose-water.jpg', 'recipes/besan-pack.jpg']);
const photoExists = (path: string) => photos.has(path);
const problemsOf = (db: ReturnType<typeof build>, entry: string) =>
  check(db, photoExists).filter((p) => p.entry === entry).map((p) => p.problem);

/** A small knowledge base where everything is published and passes the checklist. */
function knowledgeBase() {
  const db = build('-- schema_version: 1\n', migrations);
  db.exec(`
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

test('a complete, published knowledge base has no problems', () => {
  assert.deepEqual(check(knowledgeBase(), photoExists), []);
});

test('a checked recipe must say how to prepare it, how long to leave it on, how often and when', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE recipe SET instructions = '  ', leave_on_seconds = NULL, max_per_week = NULL, time_of_day = NULL, status = 'checked'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), [
    'has no instructions', 'has no leave-on time', 'has no weekly limit', 'has no time of day',
  ]);
});

test('a draft can be incomplete', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE starter_routine SET status = 'draft'; UPDATE step SET status = 'draft' WHERE id = 'besan-pack';
           UPDATE recipe SET instructions = NULL, leave_on_seconds = NULL, status = 'draft'`);
  assert.deepEqual(check(db, photoExists), []);
});

test('a checked recipe needs a skin goal, a skin feel, ingredients and a source', () => {
  const db = knowledgeBase();
  db.exec(`DELETE FROM recipe_skin_goal; DELETE FROM recipe_skin_feel; DELETE FROM recipe_ingredient; DELETE FROM recipe_source;`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), [
    'has no skin goal', 'suits no skin feel', 'has no ingredients', 'cites no source',
  ]);
});

test('a grade above Traditional use needs a study among its sources', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE source SET kind = 'classical_text'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), ['is graded early research for dry-feel but cites no study']);
  db.exec(`UPDATE recipe_skin_goal SET evidence_grade = 'traditional_use'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), []);
});

test("a recipe's ingredients must be at least as far along as the recipe, and never retired", () => {
  const db = knowledgeBase();
  db.exec(`UPDATE ingredient SET status = 'checked' WHERE id = 'chickpea-flour'; UPDATE ingredient SET status = 'retired' WHERE id = 'rose-water'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), [
    'uses ingredient chickpea-flour, which is only checked',
    'uses ingredient rose-water, which is retired',
  ]);
  db.exec(`UPDATE recipe SET status = 'checked'; UPDATE ingredient SET status = 'checked'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), []);
});

test('a recipe cannot use an advised-against ingredient', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE ingredient SET advised_against_reason = 'Irritates.' WHERE id = 'rose-water'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), ['uses rose-water, which Tvacha advises against']);
});

test('a checked ingredient needs its form, grade, where to buy it and a price range', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE ingredient SET form = NULL, grade = NULL, price_min_eur = NULL, status = 'checked' WHERE id = 'rose-water';
           DELETE FROM ingredient_shop WHERE ingredient_id = 'rose-water'`);
  assert.deepEqual(problemsOf(db, 'ingredient rose-water'), [
    'has no form', 'has no grade (food or cosmetic)', 'has no shop to buy it in', 'has no price range',
  ]);
});

test('an advised-against ingredient only needs its reason', () => {
  const db = knowledgeBase();
  db.exec(`INSERT INTO ingredient (id, name, advised_against_reason, status) VALUES ('baking-soda', 'Baking soda', 'Too alkaline for skin.', 'published')`);
  assert.deepEqual(problemsOf(db, 'ingredient baking-soda'), []);
});

test('published ingredients and recipes need a photo that exists', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE ingredient SET photo = NULL WHERE id = 'rose-water'; UPDATE recipe SET photo = 'recipes/missing.jpg'`);
  assert.deepEqual(problemsOf(db, 'ingredient rose-water'), ['has no photo']);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), ['has no photo at photos/recipes/missing.jpg']);
});

test("a recipe step takes its timer from the recipe's leave-on time, and the recipe must keep up", () => {
  const db = knowledgeBase();
  db.exec(`UPDATE step SET timer_on_seconds = 60, timer_reps = 1 WHERE id = 'besan-pack'; UPDATE recipe SET status = 'checked'`);
  assert.deepEqual(problemsOf(db, 'step besan-pack'), [
    "has its own timer, but a recipe step uses the recipe's leave-on time",
    'uses recipe besan-pack, which is only checked',
  ]);
});

test('a starter routine needs steps, and its steps must keep up', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE step SET status = 'draft' WHERE id = 'rinse'`);
  assert.deepEqual(problemsOf(db, 'starter routine dry-pm'), ['uses step rinse, which is a draft']);
  db.exec(`DELETE FROM starter_routine_step`);
  assert.deepEqual(problemsOf(db, 'starter routine dry-pm'), ['has no steps']);
});

test('a starter routine leaves out the Patch test, which the app adds before new recipes', () => {
  const db = knowledgeBase();
  db.exec(`INSERT INTO starter_routine_step VALUES ('dry-pm', 3, 'patch-test')`);
  assert.deepEqual(problemsOf(db, 'starter routine dry-pm'), ['includes the Patch test step, which the app adds itself']);
});

test("a starter routine's recipes must be free and fit its skin goal, skin feel and time of day", () => {
  const db = knowledgeBase();
  db.exec(`INSERT INTO skin_goal VALUES ('even-tone-after-sun', 'Even tone after sun', 'Fading a sun tan.');
           UPDATE starter_routine SET skin_goal_id = 'even-tone-after-sun', skin_feel = 'oily';
           UPDATE recipe SET tier = 'paid', time_of_day = 'am'`);
  assert.deepEqual(problemsOf(db, 'starter routine dry-pm'), [
    'uses recipe besan-pack, which is paid: starter routines use free recipes only',
    'uses recipe besan-pack, which is not for even-tone-after-sun',
    'uses recipe besan-pack, which does not suit oily skin',
    'uses recipe besan-pack, which is for am only',
  ]);
});

test('the Patch test step must be published before any starter routine is', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE step SET status = 'checked' WHERE id = 'patch-test'`);
  assert.deepEqual(problemsOf(db, 'step patch-test'), ['must be published before any starter routine is']);
  db.exec(`DELETE FROM step WHERE id = 'patch-test'`);
  assert.deepEqual(problemsOf(db, 'step patch-test'), ['must be published before any starter routine is']);
});

test('text people see never claims safety, proof or cures, names a condition, or promises fairness', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE recipe SET instructions = 'Proven to cure Acne. Safe for everyone.';
           UPDATE recipe_source SET claim = 'A treatment for eczema.';
           UPDATE skin_goal SET description = 'Skin whitening.'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), [
    'uses the banned word "proven" in instructions',
    'uses the banned word "cure" in instructions',
    'uses the banned word "acne" in instructions',
    'uses the banned word "safe" in instructions',
    'uses the banned word "treatment" in its claim from study-1',
    'uses the banned word "eczema" in its claim from study-1',
  ]);
  assert.deepEqual(problemsOf(db, 'skin goal dry-feel'), ['uses the banned word "whitening" in description']);
});

test('banned words match whole words only', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE recipe SET instructions = 'Store it securely; it is unsafe to keep leftovers.'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), []);
});

test('lightening wording in any form is banned', () => {
  const db = knowledgeBase();
  db.exec(`UPDATE recipe SET instructions = 'Lightens spots for lighter skin.'`);
  assert.deepEqual(problemsOf(db, 'recipe besan-pack'), [
    'uses the banned word "lightens" in instructions',
    'uses the banned word "lighter skin" in instructions',
  ]);
});
