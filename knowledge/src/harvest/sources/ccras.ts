import { aboutSkin, emptyHarvest, route, type Harvest, type SeedSubstance } from '../model.ts';
import { lines, readPdf, type PdfPage, type TextItem } from '../pdf.ts';
import { collapse, despace, vocabularyOf, type NameMatcher } from '../text.ts';
import type { Http } from '../http.ts';

// "Ayurvedic Home Remedies", Central Council for Research in Ayurveda and Siddha (Government of India). One kitchen
// ingredient per page: a heading, its botanical and Sanskrit names, then conditions in a left column and the matching
// preparations in a right column, aligned by height.

export const source = {
  id: 'ccras-home-remedies',
  title: 'Ayurvedic Home Remedies',
  publisher: 'Central Council for Research in Ayurveda and Siddha, Government of India',
  kind: 'official_publication',
  url: 'https://ccras.nic.in/wp-content/uploads/2023/06/Ayurvedic-Home-Remedies-English.pdf',
  license: '© CCRAS. Facts and short quotations with citation.',
};

export type Use = { purpose: string; preparation: string };
export type RemedyPage = { heading: string; names: string; uses: Use[]; page?: string };

// Conditions sit left of this x; preparations to its right (page width 792).
const column = 330;

/** Reads one booklet page: heading, the parenthesised names under it, and condition-to-preparation pairs. */
export function parsePage(items: readonly TextItem[]): RemedyPage | undefined {
  const pageNumber = items.find((i) => i.size >= 13 && /^\d+$/.test(i.text.trim()));
  const content = items.filter((i) => i !== pageNumber);
  // The heading is the topmost line, centred across both columns. OCR varies it ("A drak/ Sonth", "1EERA") and may read
  // the opening bracket of the names as "{" or "f", or run the names into the heading ("M A PH U f Honey)").
  const all = lines(content);
  const opens = /^[({]/;
  if (!all.length || all[0].y > 110 || opens.test(all[0].text.trim())) return undefined;
  let heading = collapse(all[0].text);
  let names = '';
  const inline = /^(.*?)\s[f({]\s?([^)]*\))\s*$/.exec(heading);
  if (inline) [heading, names] = [inline[1], `(${inline[2]}`];
  let next = 1;
  if (!names && opens.test(all[1]?.text.trim() ?? '')) {
    for (; next < all.length && !names.includes(')'); next++) names = collapse(`${names} ${all[next].text}`);
    names = names.replace(/^\{/, '(');
  }
  const top = all[next - 1].y + 3;
  const body = content.filter((i) => i.y > top);
  const right = lines(body.filter((i) => i.x >= column));
  if (!right.length) return { heading, names, uses: [], page: pageNumber?.text.trim() };
  const firstRight = right[0].y;
  // Left lines above the first preparation are general notes, not conditions.
  const left = lines(body.filter((i) => i.x < column)).filter((l) => l.y >= firstRight - 3);
  const conditions: { y: number; text: string }[] = [];
  for (const line of left) {
    const previous = conditions[conditions.length - 1];
    const continues = previous && (/^[(/a-z]/.test(line.text.trim()) || /[/&-]\s*$/.test(previous.text));
    if (continues) previous.text = collapse(`${previous.text} ${line.text}`);
    else conditions.push({ y: line.y, text: line.text });
  }
  const uses = conditions.map((condition, i) => {
    const end = conditions[i + 1]?.y ?? Infinity;
    const text = right.filter((l) => l.y >= condition.y - 3 && l.y < end - 3).map((l) => l.text).join(' ');
    return { purpose: collapse(condition.text), preparation: collapse(text) };
  }).filter((use) => use.preparation);
  return { heading, names, uses, page: pageNumber?.text.trim() };
}

const amountPattern = /(\d+(?:[.\/]\d+)?)(?:\s*-\s*\d+(?:[.\/]\d+)?)?\s*(gm?|ml)\b\.?/i;

/** Turns the booklet into harvest rows: its substances' uses, and skin uses applied to the skin as recipe candidates. */
export function fromPages(pages: readonly PdfPage[], seed: readonly SeedSubstance[], matcher: NameMatcher): Harvest {
  const out = emptyHarvest();
  const text = pages.flatMap((p) => p.items.map((i) => i.text)).join(' ');
  const vocabulary = vocabularyOf(text);
  const fix = (value: string) => despace(value, vocabulary);
  const byId = new Map(seed.map((s) => [s.id, s]));
  for (const page of pages) {
    const parsed = parsePage(page.items);
    if (!parsed || !parsed.names) continue;
    // "(Zingiber officinale Rose., Ardraka/Sunthi)": botanical name first, Sanskrit names after the last comma.
    const inside = parsed.names.replace(/^\(|\)$/g, '');
    const sanskrit = inside.split(',').pop()!.trim();
    const botanical = inside.split(',')[0].trim().split(/\s+/).slice(0, 2).join(' ');
    const id = [...sanskrit.split('/'), botanical, ...parsed.heading.split('/')].map((n) => matcher.best(n)).find(Boolean);
    const locator = `p. ${parsed.page ?? page.number}`;
    const substanceId = id ?? slug(parsed.heading);
    if (!id) {
      out.substances.push({ id: substanceId, name: titleCase(parsed.heading), kind: 'plant', sanskrit_name: sanskrit, origin: source.id,
        notes: `Heading "${parsed.heading}", names "${parsed.names}" in the booklet; not matched to the seed list.` });
    }
    const name = byId.get(substanceId)?.name ?? titleCase(parsed.heading);
    parsed.uses.forEach((use, i) => {
      const preparation = fix(use.preparation);
      const purpose = fix(use.purpose);
      out.uses.push({ substance_id: substanceId, position: i + 1, purpose, preparation, route: route(preparation), source_id: source.id, locator });
      // "fruit skin" is peel, not skin.
      if (route(preparation) !== 'topical' || !aboutSkin(`${purpose} ${preparation.replace(/\b(fruit|outer|onion) skin\b/gi, '')}`)) return;
      const recipeId = `ccras-${substanceId}-${i + 1}`;
      out.recipes.push({ id: recipeId, name: `${name} for ${purpose.toLowerCase()} (CCRAS ${locator})`, kind: /paste/i.test(preparation) ? 'paste' : 'application',
        route: 'topical', purpose, instructions: preparation, source_id: source.id, locator, quote: `${purpose}: ${preparation}`,
        review_notes: 'Purpose is in the source\'s words; restate it as a skin goal (no conditions) before checking.' });
      const others = matcher.find(preparation).filter((m) => m.id !== substanceId);
      const amount = amountPattern.exec(preparation);
      [{ id: substanceId, text: name, amount }, ...others.map((m) => ({ id: m.id, text: m.text, amount: null }))].forEach((item, n) => {
        out.recipe_ingredients.push({
          recipe_id: recipeId, position: n + 1, substance_id: item.id, name_in_source: item.text,
          amount: item.amount ? number(item.amount[1]) : null,
          unit: item.amount ? (/ml/i.test(item.amount[2]) ? 'ml' : 'g') : null, amount_text: item.amount?.[0] ?? null,
        });
      });
    });
  }
  return out;
}

export async function harvest(http: Http, seed: readonly SeedSubstance[], matcher: NameMatcher): Promise<Harvest> {
  const pages = await readPdf(await http.bytes(source.url));
  const out = fromPages(pages, seed, matcher);
  out.sources.push({ ...source, retrieved: new Date().toISOString().slice(0, 10) });
  return out;
}

const number = (text: string) => text.includes('/') ? Number(text.split('/')[0]) / Number(text.split('/')[1]) : Number(text);
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const titleCase = (text: string) => text.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
