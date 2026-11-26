import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { lookup } from '../src/lookup.ts';
import { knowledge } from './db.ts';

async function knowledgeBase(t: TestContext) {
  const db = await knowledge(t);
  await db.query(`
    INSERT INTO ingredient (id, name, form, grade, status) VALUES ('turmeric-powder', 'Turmeric, dried powder', 'Powder', 'food', 'published');
    INSERT INTO alias (alias, language, ingredient_id) VALUES ('haldi', 'hi', 'turmeric-powder'), ('kurkuma', 'nl', 'turmeric-powder');
  `);
  return db;
}

test('an ingredient is found by any of its aliases, ignoring case and surrounding spaces', async (t) => {
  assert.deepEqual(await lookup(await knowledgeBase(t), '  HALDI '), {
    kind: 'ingredient', id: 'turmeric-powder', name: 'Turmeric, dried powder', status: 'published',
  });
});

test('an ingredient is found by its canonical name', async (t) => {
  assert.equal((await lookup(await knowledgeBase(t), 'turmeric, dried POWDER'))?.id, 'turmeric-powder');
});

test('an advised-against ingredient comes with the reason, so a personal recipe can warn', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`
    INSERT INTO ingredient (id, name, advised_against_reason, status)
      VALUES ('lemon-juice', 'Lemon juice, fresh', 'Acidic enough to irritate, and can cause dark patches in sunlight.', 'published');
    INSERT INTO alias (alias, language, ingredient_id) VALUES ('nimbu', 'hi', 'lemon-juice');
  `);
  assert.deepEqual(await lookup(db, 'Nimbu'), {
    kind: 'ingredient', id: 'lemon-juice', name: 'Lemon juice, fresh', status: 'published',
    advisedAgainst: 'Acidic enough to irritate, and can cause dark patches in sunlight.',
  });
});

test('a skin goal is found by a search word such as "detan"', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`
    INSERT INTO skin_goal (id, name, description) VALUES ('even-tone-after-sun', 'Even tone after sun', 'Fading a sun tan.');
    INSERT INTO alias (alias, skin_goal_id) VALUES ('detan', 'even-tone-after-sun');
  `);
  assert.deepEqual(await lookup(db, 'Detan'), { kind: 'skin_goal', id: 'even-tone-after-sun', name: 'Even tone after sun' });
});

test('an unknown name finds nothing', async (t) => {
  assert.equal(await lookup(await knowledgeBase(t), 'saffron'), undefined);
});

test('a substance is found by any of its harvested names, with its hazard if it has one', async (t) => {
  const db = await knowledgeBase(t);
  await db.query(`
    INSERT INTO substance (id, name, kind, botanical_name, hazard, origin) VALUES
      ('saffron', 'Saffron', 'plant', 'Crocus sativus', NULL, 'seed'),
      ('realgar', 'Realgar', 'mineral', NULL, 'Arsenic compound; toxic.', 'seed');
    INSERT INTO substance_alias (substance_id, alias, language) VALUES ('saffron', 'Kumkuma', 'sa'), ('realgar', 'Manahshila', 'sa');`);
  assert.deepEqual(await lookup(db, 'kumkuma'), { kind: 'substance', id: 'saffron', name: 'Saffron' });
  assert.deepEqual(await lookup(db, 'Crocus sativus'), { kind: 'substance', id: 'saffron', name: 'Saffron' });
  assert.deepEqual(await lookup(db, 'MANAHSHILA'), { kind: 'substance', id: 'realgar', name: 'Realgar', hazard: 'Arsenic compound; toxic.' });
});
