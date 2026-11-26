import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, type TestContext } from 'node:test';
import { toCsv } from '../src/harvest/csv.ts';
import { tables, type Table } from '../src/harvest/model.ts';
import { importHarvest } from '../src/import.ts';
import { knowledge } from './db.ts';

function harvestDir(t: TestContext, data: Partial<Record<Table, Record<string, unknown>[]>>): URL {
  const dir = mkdtempSync(join(tmpdir(), 'tvacha-harvest-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [table, rows] of Object.entries(data)) writeFileSync(join(dir, `${table}.csv`), toCsv(tables[table as Table], rows));
  return pathToFileURL(`${dir}/`);
}

const harvest = {
  sources: [{ id: 'ccras-home-remedies', title: 'Ayurvedic Home Remedies', publisher: 'CCRAS', kind: 'official_publication',
    url: 'https://ccras.nic.in/x.pdf', license: '© CCRAS', retrieved: '2026-11-26' }],
  substances: [{ id: 'turmeric', name: 'Turmeric', kind: 'plant', botanical_name: 'Curcuma longa', sanskrit_name: 'Haridra',
    summary: 'Turmeric is a flowering plant.', summary_license: 'CC BY-SA 4.0', ingredient_ids: 'turmeric-powder', origin: 'seed' }],
  substance_aliases: [{ substance_id: 'turmeric', alias: 'Haldi', language: 'hi', source_id: 'ccras-home-remedies' }],
  photos: [{ substance_id: 'turmeric', role: 'search', file_page: 'https://commons.wikimedia.org/wiki/File:T.jpg', image_url: 'https://u/T.jpg',
    width: 800, height: 600, license: 'CC0', attribution_required: false, source_id: 'ccras-home-remedies' }],
  uses: [{ substance_id: 'turmeric', position: 4, purpose: 'Skin disease', preparation: 'Paste applied.', route: 'topical',
    source_id: 'ccras-home-remedies', locator: 'p. 9' }],
  recipes: [
    { id: 'ccras-turmeric-2', name: 'Turmeric for acne (CCRAS p. 9)', route: 'topical', purpose: 'Acne', instructions: 'Harvested again.',
      source_id: 'ccras-home-remedies', locator: 'p. 9', quote: 'Acne: paste' },
    { id: 'ccras-turmeric-4', name: 'Turmeric paste (CCRAS p. 9)', kind: 'paste', route: 'topical', purpose: 'Skin disease',
      instructions: 'Paste of haldi with ghee applied.', source_id: 'ccras-home-remedies', locator: 'p. 9', quote: 'Skin disease: paste' },
  ],
  recipe_ingredients: [
    { recipe_id: 'ccras-turmeric-4', position: 1, substance_id: 'turmeric', name_in_source: 'Haldi', amount: 5, unit: 'g', amount_text: '5 gm.' },
    { recipe_id: 'ccras-turmeric-4', position: 2, name_in_source: 'Ghee', amount_text: 'a little', unit: 'drops' },
  ],
};

async function kb(t: TestContext) {
  const db = await knowledge(t);
  await db.query(`
    INSERT INTO ingredient (id, name, status) VALUES ('turmeric-powder', 'Turmeric, dried powder', 'draft');
    INSERT INTO recipe (id, name, instructions, status) VALUES ('ccras-turmeric-2', 'Turmeric glow paste', 'Curated by hand.', 'published');`);
  return db;
}

test('a harvest adds substances with their reference rows, links ingredients, and adds new recipes as drafts', async (t) => {
  const db = await kb(t);
  const report = await importHarvest(db, harvestDir(t, harvest));
  assert.deepEqual(report, { sources: 1, substances: 1, 'ingredient links': 1, substance_aliases: 1, photos: 1, uses: 1, studies: 0,
    regulations: 0, passages: 0, recipes: 1, recipe_ingredients: 2 });
  const one = async (sql: string) => (await db.query(sql)).rows[0];
  assert.deepEqual(await one(`SELECT substance_id FROM ingredient WHERE id = 'turmeric-powder'`), { substance_id: 'turmeric' });
  assert.deepEqual(await one(`SELECT status, kind, origin, purpose FROM recipe WHERE id = 'ccras-turmeric-4'`),
    { status: 'draft', kind: 'paste', origin: 'harvest:ccras-home-remedies', purpose: 'Skin disease' });
  assert.deepEqual((await db.query(`SELECT position, substance_id, amount, unit, amount_text FROM recipe_ingredient
    WHERE recipe_id = 'ccras-turmeric-4' ORDER BY position`)).rows,
  [{ position: 1, substance_id: 'turmeric', amount: '5.00', unit: 'g', amount_text: '5 gm.' },
    { position: 2, substance_id: null, amount: null, unit: null, amount_text: 'a little' }]);
  assert.deepEqual(await one(`SELECT claim, locator FROM recipe_source WHERE recipe_id = 'ccras-turmeric-4'`),
    { claim: 'Skin disease: paste', locator: 'p. 9' });
});

test('a recipe already in the knowledge base is left as it is', async (t) => {
  const db = await kb(t);
  await importHarvest(db, harvestDir(t, harvest));
  assert.deepEqual((await db.query(`SELECT name, instructions, status FROM recipe WHERE id = 'ccras-turmeric-2'`)).rows,
    [{ name: 'Turmeric glow paste', instructions: 'Curated by hand.', status: 'published' }]);
});

test('importing again changes nothing, and keeps edits made in the database', async (t) => {
  const db = await kb(t);
  const dir = harvestDir(t, harvest);
  await importHarvest(db, dir);
  await db.query(`UPDATE substance SET summary = 'Edited by hand.' WHERE id = 'turmeric'`);
  const again = await importHarvest(db, dir);
  assert.deepEqual(again, { sources: 1, substances: 0, 'ingredient links': 0, substance_aliases: 0, photos: 0, uses: 0, studies: 0,
    regulations: 0, passages: 0, recipes: 0, recipe_ingredients: 0 });
  assert.equal((await db.query(`SELECT summary FROM substance WHERE id = 'turmeric'`)).rows[0].summary, 'Edited by hand.');
});
