import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lookup } from '../src/lookup.ts';
import { build, loadMigrations } from '../src/store.ts';

const migrations = loadMigrations(new URL('../migrations/', import.meta.url));

function knowledgeBase() {
  const db = build('-- schema_version: 1\n', migrations);
  db.exec(`
    INSERT INTO ingredient (id, name, form, grade, status) VALUES ('turmeric-powder', 'Turmeric, dried powder', 'Powder', 'food', 'published');
    INSERT INTO alias (alias, language, ingredient_id) VALUES ('haldi', 'hi', 'turmeric-powder'), ('kurkuma', 'nl', 'turmeric-powder');
  `);
  return db;
}

test('an ingredient is found by any of its aliases, ignoring case and surrounding spaces', () => {
  assert.deepEqual(lookup(knowledgeBase(), '  HALDI '), {
    kind: 'ingredient', id: 'turmeric-powder', name: 'Turmeric, dried powder', status: 'published',
  });
});

test('an ingredient is found by its canonical name', () => {
  assert.equal(lookup(knowledgeBase(), 'turmeric, dried POWDER')?.id, 'turmeric-powder');
});

test('an advised-against ingredient comes with the reason, so a personal recipe can warn', () => {
  const db = knowledgeBase();
  db.exec(`
    INSERT INTO ingredient (id, name, advised_against_reason, status)
      VALUES ('lemon-juice', 'Lemon juice, fresh', 'Acidic enough to irritate, and can cause dark patches in sunlight.', 'published');
    INSERT INTO alias (alias, language, ingredient_id) VALUES ('nimbu', 'hi', 'lemon-juice');
  `);
  assert.deepEqual(lookup(db, 'Nimbu'), {
    kind: 'ingredient', id: 'lemon-juice', name: 'Lemon juice, fresh', status: 'published',
    advisedAgainst: 'Acidic enough to irritate, and can cause dark patches in sunlight.',
  });
});

test('a skin goal is found by a search word such as "detan"', () => {
  const db = knowledgeBase();
  db.exec(`
    INSERT INTO skin_goal (id, name, description) VALUES ('even-tone-after-sun', 'Even tone after sun', 'Fading a sun tan.');
    INSERT INTO alias (alias, skin_goal_id) VALUES ('detan', 'even-tone-after-sun');
  `);
  assert.deepEqual(lookup(db, 'Detan'), { kind: 'skin_goal', id: 'even-tone-after-sun', name: 'Even tone after sun' });
});

test('an unknown name finds nothing', () => {
  assert.equal(lookup(knowledgeBase(), 'saffron'), undefined);
});
