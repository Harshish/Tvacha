import { mkdirSync, writeFileSync } from 'node:fs';
import { toCsv } from './csv.ts';
import { Http } from './http.ts';
import { emptyHarvest, tables, type Harvest, type Row, type SeedSubstance, type Table } from './model.ts';
import { loadSeed, matcherFor } from './seed.ts';
import * as ccras from './sources/ccras.ts';
import * as commons from './sources/commons.ts';
import * as cosing from './sources/cosing.ts';
import * as pubmed from './sources/pubmed.ts';
import * as sushruta from './sources/sushruta.ts';
import * as wikidata from './sources/wikidata.ts';

// Harvests the knowledge base's raw material into harvest/data/*.csv: the seed substances, enriched from open and
// official sources, with every row traceable to its source. `--offline` uses only cached responses.

const root = new URL('../../harvest/', import.meta.url);
const log = (line: string) => console.log(line);

/** The seed as harvest rows: substances, and their Sanskrit and Hindi names as aliases. */
export function fromSeed(seed: readonly SeedSubstance[]): Harvest {
  const out = emptyHarvest();
  for (const s of seed) {
    out.substances.push({ id: s.id, name: s.name, kind: s.kind, botanical_name: s.botanical_name, sanskrit_name: s.sanskrit_name,
      hindi_name: s.hindi_name, hazard: s.hazard, ingredient_ids: s.ingredient_ids, origin: 'seed', notes: s.notes });
    const names = [[s.sanskrit_name, 'sa'], ...s.sanskrit_synonyms.split(';').map((n) => [n, 'sa']), [s.hindi_name, 'hi']];
    for (const [alias, language] of names) {
      if (alias?.trim()) out.substance_aliases.push({ substance_id: s.id, alias: alias.trim(), language, source_id: 'seed' });
    }
  }
  out.sources.push({ id: 'seed', title: 'Tvacha seed list of substances', publisher: 'Tvacha', kind: 'other',
    url: 'harvest/seed/substances.csv', license: 'Tvacha' });
  return out;
}

/** Combines harvests: substances merge by id (earlier values win), other rows append; duplicates are dropped. */
export function merge(...parts: Harvest[]): Harvest {
  const out = emptyHarvest();
  for (const part of parts) {
    for (const table of Object.keys(tables) as Table[]) (out[table] as Row<Table>[]).push(...(part[table] as Row<Table>[]));
  }
  const substances = new Map<string, Row<'substances'>>();
  for (const row of out.substances) {
    const existing = substances.get(String(row.id));
    if (!existing) substances.set(String(row.id), { ...row });
    else for (const [key, value] of Object.entries(row)) if (value !== undefined && value !== null && value !== '' && !existing[key as keyof typeof existing]) {
      (existing as Record<string, unknown>)[key] = value;
    }
  }
  out.substances = [...substances.values()];
  const unique = <T extends Table>(table: T, key: (row: Row<T>) => string) => {
    const seen = new Set<string>();
    (out[table] as Row<T>[]) = (out[table] as Row<T>[]).filter((row) => !seen.has(key(row)) && !!seen.add(key(row)));
  };
  unique('sources', (r) => String(r.id));
  unique('substance_aliases', (r) => `${r.substance_id}|${String(r.alias).toLowerCase()}`);
  // A Wikidata image counts only once Commons has confirmed its licence.
  out.photos = out.photos.filter((p) => p.license);
  unique('photos', (r) => `${r.substance_id}|${r.file_page}`);
  unique('studies', (r) => `${r.substance_id}|${r.pmid}`);
  unique('regulations', (r) => `${r.substance_id}|${r.annex}|${r.reference}`);
  return out;
}

const sortKeys: Record<Table, string[]> = {
  sources: ['id'], substances: ['id'], substance_aliases: ['substance_id', 'alias'], photos: ['substance_id', 'role', 'file_page'],
  uses: ['substance_id', 'source_id', 'position'], studies: ['substance_id', 'pmid'], regulations: ['substance_id', 'annex', 'reference'],
  passages: ['source_id', 'locator'], recipes: ['id'], recipe_ingredients: ['recipe_id', 'position'],
};
const compare = (keys: string[]) => (a: Record<string, unknown>, b: Record<string, unknown>) => {
  for (const key of keys) {
    const [x, y] = [a[key], b[key]];
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'en');
    if (order) return order;
  }
  return 0;
};

export function write(harvest: Harvest, dir: URL) {
  mkdirSync(dir, { recursive: true });
  for (const table of Object.keys(tables) as Table[]) {
    const rows = [...(harvest[table] as Record<string, unknown>[])].sort(compare(sortKeys[table]));
    writeFileSync(new URL(`${table}.csv`, dir), toCsv(tables[table], rows));
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const seed = loadSeed(new URL('seed/substances.csv', root));
  const matcher = matcherFor(seed);
  const http = new Http(new URL('.cache/', root), { offline: process.argv.includes('--offline'), log });
  const step = async (name: string, work: () => Promise<Harvest>) => {
    log(`${name}…`);
    const part = await work();
    log(`${name}: ${Object.entries(part).filter(([, rows]) => rows.length).map(([t, rows]) => `${rows.length} ${t}`).join(', ')}`);
    return part;
  };
  const seedRows = fromSeed(seed);
  const booklet = await step('CCRAS Ayurvedic Home Remedies', () => ccras.harvest(http, seed, matcher));
  const classical = await step('Sushruta Samhita', () => sushruta.harvest(http, seed, matcher));
  const wiki = await step('Wikidata and Wikipedia', () => wikidata.harvest(http, seed));
  const photos = await step('Wikimedia Commons', () => commons.harvest(http, seed, wiki.photos));
  const studies = await step('PubMed', () => pubmed.harvest(http, seed));
  const rules = await step('EU CosIng', () => cosing.harvest(http, seed));
  const all = merge(seedRows, booklet, classical, wiki, photos, studies, rules);
  write(all, new URL('data/', root));
  log(`Wrote harvest/data/: ${Object.entries(all).map(([t, rows]) => `${rows.length} ${t}`).join(', ')}.`);
}
