import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exclusions } from '../src/exclusions.ts';
import { knowledge } from './db.ts';

test("a recipe carries its own exclusions plus every one of its ingredients', each once", async (t) => {
  const db = await knowledge(t);
  await db.query(`
    INSERT INTO exclusion (id, question) VALUES
      ('legume-allergy', 'Are you allergic to chickpeas or other legumes?'),
      ('milk-allergy', 'Are you allergic to milk?'),
      ('broken-skin', 'Is the skin broken, irritated or freshly shaved?'),
      ('pregnancy', 'Are you pregnant?');
    INSERT INTO ingredient (id, name) VALUES ('chickpea-flour', 'Chickpea flour'), ('yogurt', 'Plain yogurt'), ('curd', 'Curd');
    INSERT INTO ingredient_exclusion VALUES ('chickpea-flour', 'legume-allergy'), ('yogurt', 'milk-allergy'), ('curd', 'milk-allergy');
    INSERT INTO recipe (id, name) VALUES ('besan-pack', 'Chickpea flour pack');
    INSERT INTO recipe_ingredient VALUES ('besan-pack', 1, 'chickpea-flour', 2, 'tbsp'), ('besan-pack', 2, 'yogurt', 1, 'tbsp'), ('besan-pack', 3, 'curd', 1, 'tsp');
    INSERT INTO recipe_exclusion VALUES ('besan-pack', 'broken-skin');
  `);
  assert.deepEqual(await exclusions(db, 'besan-pack'), [
    { id: 'broken-skin', question: 'Is the skin broken, irritated or freshly shaved?' },
    { id: 'legume-allergy', question: 'Are you allergic to chickpeas or other legumes?' },
    { id: 'milk-allergy', question: 'Are you allergic to milk?' },
  ]);
});

test('an unknown recipe has no exclusion list at all, rather than an empty one', async (t) => {
  assert.equal(await exclusions(await knowledge(t), 'besan_pack'), undefined);
});
