import { aboutSkin, emptyHarvest, type Harvest, type SeedSubstance } from '../model.ts';
import { collapse, type NameMatcher } from '../text.ts';
import type { Http } from '../http.ts';

// Kunja Lal Bhishagratna's English translation of the Sushruta Samhita, volume II (Calcutta, 1911), as the Internet
// Archive's OCR text. Chapters of the Chikitsita Sthanam that prescribe face and skin applications are cut out by their
// closing lines ("Thus ends the twentieth Chapter of the Chikitsita Sthanam"), split into verses by their numbers, and
// each alternative preparation ("...; or ...", "As an alternative, ...") becomes a recipe candidate.

export const source = {
  id: 'sushruta-samhita-vol2',
  title: 'An English Translation of the Sushruta Samhita, Vol. II (Nidana, Sharira, Chikitsita Sthanam)',
  publisher: 'Kaviraj Kunja Lal Bhishagratna, Calcutta (1911)',
  kind: 'classical_text',
  url: 'https://archive.org/details/englishtranslati02susr',
  license: 'Public domain (Internet Archive: not in copyright)',
};
const textUrl = 'https://archive.org/download/englishtranslati02susr/englishtranslati02susr_djvu.txt';

export const chapters = [
  { number: 20, ordinal: 'twentieth', previous: 'nineteenth', title: 'Minor ailments (Kshudra-roga)' },
  { number: 24, ordinal: 'twenty-fourth', previous: 'twenty-third', title: 'Prophylaxis and daily regimen (Anagata-badha)' },
  { number: 25, ordinal: 'twenty-fifth', previous: 'twenty-fourth', title: 'Miscellaneous ailments (Mishraka)' },
];

// OCR varies the rest of the line ("Cbikitsita", "Ihe"); in this volume, ordinals past the sixteenth are Chikitsita chapters only.
const closing = (ordinal: string) => new RegExp(`Thus\\s+ends\\s+[tI]he\\s+${ordinal.replace('-', '[\\s-]*')}\\s+Chapter`, 'i');

/** The text of one chapter: after the previous chapter's closing line, up to its own. */
export function chapterText(book: string, chapter: { ordinal: string; previous: string }): string | undefined {
  const start = closing(chapter.previous).exec(book);
  const end = closing(chapter.ordinal).exec(book);
  if (!start || !end || end.index < start.index) return undefined;
  return clean(book.slice(start.index, end.index).replace(/^.*?\n/, ''));
}

/** Drops running heads, page numbers and footnotes, joins words broken over lines, and collapses whitespace. */
export function clean(text: string): string {
  const kept: string[] = [];
  let footnote = false;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) { footnote = false; kept.push(''); continue; }
    if (/STHANAM|SUSHRUTA\s+SAMHITA|^\d+$|^CHAPTER\b/i.test(trimmed) && trimmed.length < 70) continue;
    // Footnotes open with a mark (*, t or + for the dagger, X for the double dagger) and run to the next blank line.
    if (/^[*†‡+tX§]\s{1,3}\S/.test(trimmed) || footnote) { footnote = true; continue; }
    kept.push(trimmed);
  }
  return collapse(kept.join('\n').replace(/(\w)-\n\s*(\w)/g, '$1-$2').replace(/\n+/g, ' '));
}

export type Verse = { verses: string; text: string; topic?: string };

/** Splits a chapter at its verse numbers ("... with benefit 20 21."), keeping each section's heading as its topic. */
export function verses(chapter: string): Verse[] {
  const out: Verse[] = [];
  const marker = /\s(\d{1,3}(?:\s*[-\s]\s*\d{1,3})?)\.(?=\s|$)/g;
  let from = 0;
  for (const m of chapter.matchAll(marker)) {
    const text = collapse(chapter.slice(from, m.index));
    from = m.index + m[0].length;
    if (!text) continue;
    const topic = /Treatment\s+of\s+([^:—]{2,60}?)\s*[:.;]\s*[-—–]+/i.exec(text)?.[1]
      ?? /^([A-Z][A-Za-z']+)\s*\.?\s*:\s*[-—–]/.exec(text)?.[1];
    out.push({ verses: m[1].replace(/\s*[-\s]\s*/, '-'), text, topic: topic && collapse(topic.replace(/[^\w\s,'-]/g, '')) });
  }
  return out;
}

const applied = /plaster|paste|unguent|smear|lepa|appl(y|ied)|anoint|rubbed|chaf(e|ing)|utsadana|udvartana/i;

export function fromBook(book: string, seed: readonly SeedSubstance[], matcher: NameMatcher): Harvest {
  const out = emptyHarvest();
  const hazards = new Map(seed.filter((s) => s.hazard).map((s) => [s.id, s.name]));
  const names = new Map(seed.map((s) => [s.id, s.name]));
  for (const chapter of chapters) {
    const text = chapterText(book, chapter);
    if (!text) continue;
    for (const verse of verses(text)) {
      if (!aboutSkin(verse.text) || !applied.test(verse.text)) continue;
      const locator = `Chikitsita Sthanam ${chapter.number}.${verse.verses}`;
      const found = matcher.find(verse.text);
      out.passages.push({ source_id: source.id, locator, topic: verse.topic ?? chapter.title, text: verse.text,
        substance_ids: found.map((m) => m.id).join(';') });
      // Each sentence, and each alternative within one ("...; or ...", "As an alternative", "or of ..."), is its own preparation.
      const options = verse.text.split(/(?<=\.)\s+(?=[A-Z])/)
        .flatMap((sentence) => sentence.split(/;\s*or\b|\bAs an alternative,?|,?\s+or\s+(?=of\b|with\b)/i))
        .filter((option) => applied.test(option));
      let letter = 0;
      for (const option of options) {
        const items = matcher.find(option);
        if (items.length < 2) continue;
        const id = `sushruta-cs${chapter.number}-${verse.verses}-${String.fromCharCode(97 + letter++)}`;
        const risky = items.filter((i) => hazards.has(i.id)).map((i) => hazards.get(i.id));
        out.recipes.push({
          id, name: `${items.map((i) => names.get(i.id) ?? i.text).join(', ')} (Sushruta ${chapter.number}.${verse.verses})`,
          kind: /cook/i.test(option) && /clarified butter|ghee|oil/i.test(option) ? 'medicated fat' : 'paste',
          route: 'topical', purpose: verse.topic ?? chapter.title, instructions: collapse(option), source_id: source.id, locator,
          quote: verse.text, hazards: risky.join('; '),
          review_notes: 'Ingredients were matched automatically in OCR text; check each against the source. Amounts are not given.'
            + (risky.length ? ' Contains hazardous substances: never publish as written.' : ''),
        });
        items.forEach((item, n) => out.recipe_ingredients.push({ recipe_id: id, position: n + 1, substance_id: item.id, name_in_source: item.text }));
      }
    }
  }
  return out;
}

export async function harvest(http: Http, seed: readonly SeedSubstance[], matcher: NameMatcher): Promise<Harvest> {
  const out = fromBook(await http.text(textUrl), seed, matcher);
  out.sources.push({ ...source, retrieved: new Date().toISOString().slice(0, 10) });
  return out;
}
