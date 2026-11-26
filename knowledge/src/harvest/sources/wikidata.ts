import { emptyHarvest, type Harvest, type SeedSubstance } from '../model.ts';
import type { Http } from '../http.ts';

// Wikidata (CC0) for each substance's item: taxon and family names, labels and aliases in English, Hindi, Sanskrit and
// Dutch, and its main image; English Wikipedia (CC BY-SA 4.0) for a short summary. Items are found through the seed's
// English Wikipedia title.

export const sources = [
  { id: 'wikidata', title: 'Wikidata', publisher: 'Wikimedia Foundation', kind: 'database', url: 'https://www.wikidata.org/',
    license: 'CC0 1.0' },
  { id: 'wikipedia-en', title: 'English Wikipedia', publisher: 'Wikimedia Foundation', kind: 'database', url: 'https://en.wikipedia.org/',
    license: 'CC BY-SA 4.0: credit Wikipedia contributors and link the article' },
];

type Binding = Record<string, { value: string; 'xml:lang'?: string } | undefined>;
const sparql = async (http: Http, query: string) =>
  (await http.json<{ results: { bindings: Binding[] } }>('https://query.wikidata.org/sparql', {
    accept: 'application/sparql-results+json', body: `query=${encodeURIComponent(query)}`,
  })).results.bindings;
const literal = (text: string) => `"${text.replace(/["\\]/g, '\\$&')}"@en`;

// Aliases too generic to identify a substance.
const generic = /^(medicinal |culinary )?(plant|herb|spice|tree|shrub|species|fruit|flower|seed|oil)s?$/i;

/** Follows Wikipedia redirects ("Castor oil plant" → "Ricinus communis"), since Wikidata links the article, not the redirect. */
async function resolve(http: Http, titles: string[]): Promise<Map<string, string>> {
  const resolved = new Map(titles.map((t) => [t, t]));
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const { query } = await http.json<{ query?: { normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[] } }>(
      `https://en.wikipedia.org/w/api.php?format=json&action=query&redirects=1&titles=${encodeURIComponent(batch.join('|'))}`);
    const step = (title: string, list?: { from: string; to: string }[]) => list?.find((r) => r.from === title)?.to ?? title;
    for (const title of batch) resolved.set(title, step(step(title, query?.normalized), query?.redirects));
  }
  return resolved;
}

export async function harvest(http: Http, seed: readonly SeedSubstance[]): Promise<Harvest> {
  const out = emptyHarvest();
  const articles = await resolve(http, seed.filter((s) => s.wikipedia).map((s) => s.wikipedia));
  const titled = seed.filter((s) => s.wikipedia).map((s) => ({ ...s, wikipedia: articles.get(s.wikipedia) ?? s.wikipedia }));
  const items = new Map<string, { item: string; substance: SeedSubstance }>();
  for (let i = 0; i < titled.length; i += 40) {
    const batch = titled.slice(i, i + 40);
    const rows = await sparql(http, `
      SELECT ?title ?item ?taxon ?image WHERE {
        VALUES ?title { ${batch.map((s) => literal(s.wikipedia)).join(' ')} }
        ?article schema:about ?item; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?title.
        OPTIONAL { ?item wdt:P225 ?taxon }
        OPTIONAL { ?item wdt:P18 ?image }
      }`);
    for (const row of rows) {
      const substance = batch.find((s) => s.wikipedia === row.title?.value);
      const item = row.item?.value.split('/').pop();
      if (!substance || !item || items.has(substance.id)) continue;
      items.set(substance.id, { item, substance });
      out.substances.push({ id: substance.id, wikidata_id: item, botanical_name: row.taxon?.value,
        wikipedia_url: `https://en.wikipedia.org/wiki/${encodeURIComponent(substance.wikipedia.replaceAll(' ', '_'))}` });
      if (row.image) {
        const file = decodeURIComponent(row.image.value.split('/Special:FilePath/').pop()!);
        out.photos.push({ substance_id: substance.id, role: 'wikidata', file_page: `https://commons.wikimedia.org/wiki/File:${file.replaceAll(' ', '_')}` });
      }
    }
  }
  const ids = [...items.values()];
  for (let i = 0; i < ids.length; i += 40) {
    const batch = ids.slice(i, i + 40);
    const values = batch.map((b) => `wd:${b.item}`).join(' ');
    const families = await sparql(http, `
      SELECT ?item ?family WHERE {
        VALUES ?item { ${values} }
        ?item wdt:P171/wdt:P171?/wdt:P171?/wdt:P171? ?f. ?f wdt:P105 wd:Q35409; wdt:P225 ?family.
      }`);
    for (const row of families) {
      const entry = batch.find((b) => b.item === row.item?.value.split('/').pop());
      const substance = entry && out.substances.find((s) => s.id === entry.substance.id);
      if (substance && !substance.family) substance.family = row.family?.value;
    }
    const labels = await sparql(http, `
      SELECT ?item ?label WHERE {
        VALUES ?item { ${values} }
        { ?item rdfs:label ?label } UNION { ?item skos:altLabel ?label }
        FILTER(LANG(?label) IN ("en", "hi", "sa", "nl"))
      }`);
    for (const row of labels) {
      const entry = batch.find((b) => b.item === row.item?.value.split('/').pop());
      const alias = row.label?.value.trim();
      if (!entry || !alias || alias.length > 60 || generic.test(alias)) continue;
      out.substance_aliases.push({ substance_id: entry.substance.id, alias, language: row.label?.['xml:lang'], source_id: 'wikidata' });
    }
  }
  for (const { substance } of ids) {
    const title = encodeURIComponent(substance.wikipedia.replaceAll(' ', '_'));
    const summary = await http.json<{ type: string; extract?: string }>(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`)
      .catch(() => undefined);
    const row = out.substances.find((s) => s.id === substance.id);
    if (row && summary?.type === 'standard' && summary.extract) {
      row.summary = summary.extract;
      row.summary_license = `CC BY-SA 4.0, Wikipedia contributors: ${row.wikipedia_url}`;
    }
  }
  out.sources.push(...sources.map((s) => ({ ...s, retrieved: new Date().toISOString().slice(0, 10) })));
  return out;
}
