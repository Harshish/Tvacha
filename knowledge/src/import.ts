import { existsSync, readFileSync } from 'node:fs';
import { parseCsv, type CsvRow } from './harvest/csv.ts';
import { tables, type Table } from './harvest/model.ts';
import { transaction, type Db } from './store.ts';

// Loads harvest/data/*.csv into the knowledge base, in one transaction. Safe to re-run: it only adds. Existing substances
// get blank fields filled, never overwritten, so edits made in the database win; reference rows (names, photos, uses,
// studies, rules, passages) are added when new; a harvested recipe is added once, as a Draft, and never touched again.

export type ImportReport = Record<Table | 'ingredient links', number>;

const read = (dir: URL, table: Table): CsvRow[] => {
  const file = new URL(`${table}.csv`, dir);
  return existsSync(file) ? parseCsv(readFileSync(file, 'utf8')) : [];
};
const value = (text: string | undefined) => (text === undefined || text === '' ? null : text);

export async function importHarvest(db: Db, dir: URL): Promise<ImportReport> {
  const data = Object.fromEntries((Object.keys(tables) as Table[]).map((t) => [t, read(dir, t)])) as Record<Table, CsvRow[]>;
  // Rows added or filled in, per table.
  const report: ImportReport = { sources: 0, substances: 0, 'ingredient links': 0, substance_aliases: 0, photos: 0, uses: 0, studies: 0,
    regulations: 0, passages: 0, recipes: 0, recipe_ingredients: 0 };
  const count = async (key: keyof ImportReport, sql: string, params: unknown[]) => {
    const { rowCount } = await db.query(sql, params);
    report[key] += rowCount ?? 0;
  };

  await transaction(db, async () => {
    for (const s of data.sources) {
      await count('sources', `
        INSERT INTO source (id, kind, citation, url, license, retrieved) VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO UPDATE SET license = coalesce(source.license, excluded.license), retrieved = excluded.retrieved`,
        [s.id, s.kind, [s.title, s.publisher].filter(Boolean).join('. '), value(s.url), value(s.license), value(s.retrieved)]);
    }
    const fields = ['name', 'kind', 'botanical_name', 'family', 'sanskrit_name', 'hindi_name', 'wikidata_id', 'wikipedia_url',
      'summary', 'summary_license', 'hazard', 'origin', 'notes'];
    for (const s of data.substances) {
      // Blank fields are filled; anything already set is kept.
      await count('substances', `
        INSERT INTO substance (id, ${fields.join(', ')}) VALUES ($1, ${fields.map((_, i) => `$${i + 2}`).join(', ')})
        ON CONFLICT (id) DO UPDATE SET ${fields.map((f) => `${f} = coalesce(substance.${f}, excluded.${f})`).join(', ')}
        WHERE ${fields.map((f) => `(substance.${f} IS NULL AND excluded.${f} IS NOT NULL)`).join(' OR ')}`,
        [s.id, ...fields.map((f) => value(s[f]))]);
      for (const ingredient of (s.ingredient_ids ?? '').split(';').filter(Boolean)) {
        await count('ingredient links', 'UPDATE ingredient SET substance_id = $1 WHERE id = $2 AND substance_id IS NULL', [s.id, ingredient]);
      }
    }
    const add = async (table: Table, target: string, columns: string[], rows: CsvRow[], cast: Record<string, string> = {}) => {
      for (const row of rows) {
        await count(table, `
          INSERT INTO ${target} (${columns.join(', ')}) VALUES (${columns.map((c, i) => `$${i + 1}${cast[c] ?? ''}`).join(', ')})
          ON CONFLICT DO NOTHING`, columns.map((c) => value(row[c])));
      }
    };
    await add('substance_aliases', 'substance_alias', ['substance_id', 'alias', 'language', 'source_id'], data.substance_aliases);
    await add('photos', 'substance_photo', ['substance_id', 'file_page', 'role', 'image_url', 'thumb_url', 'width', 'height', 'license',
      'license_url', 'author', 'credit', 'attribution_required', 'source_id'], data.photos, { width: '::integer', height: '::integer',
      attribution_required: '::boolean' });
    await add('uses', 'substance_use', ['substance_id', 'source_id', 'position', 'purpose', 'preparation', 'route', 'locator'], data.uses,
      { position: '::integer' });
    await add('studies', 'substance_study', ['substance_id', 'pmid', 'title', 'journal', 'year', 'query', 'total_matches'], data.studies,
      { year: '::integer', total_matches: '::integer' });
    await add('regulations', 'substance_regulation', ['substance_id', 'annex', 'reference', 'substance_name', 'conditions', 'source_id'],
      data.regulations);
    await add('passages', 'source_passage', ['source_id', 'locator', 'topic', 'text', 'substance_ids'], data.passages);

    for (const r of data.recipes) {
      const { rowCount } = await db.query(`
        INSERT INTO recipe (id, name, instructions, kind, route, purpose, hazards, review_notes, origin)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT DO NOTHING`,
        [r.id, r.name, value(r.instructions), value(r.kind), value(r.route), value(r.purpose), value(r.hazards), value(r.review_notes),
          `harvest:${r.source_id}`]);
      if (!rowCount) continue;
      report.recipes += 1;
      await db.query('INSERT INTO recipe_source (recipe_id, source_id, claim, locator) VALUES ($1, $2, $3, $4)',
        [r.id, r.source_id, r.quote || r.purpose, value(r.locator)]);
      for (const line of data.recipe_ingredients.filter((l) => l.recipe_id === r.id)) {
        await count('recipe_ingredients', `
          INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, substance_id, name_in_source, amount, unit, amount_text)
          VALUES ($1, $2::integer, $3, $4, $5, $6::numeric, $7, $8)`,
          [r.id, line.position, value(line.ingredient_id), value(line.substance_id), value(line.name_in_source), value(line.amount),
            // The knowledge base measures in tsp, tbsp, g and ml; anything else stays as the source's wording.
            ['tsp', 'tbsp', 'g', 'ml'].includes(line.unit) ? line.unit : null, value(line.amount_text)]);
      }
    }
  });
  return report;
}
