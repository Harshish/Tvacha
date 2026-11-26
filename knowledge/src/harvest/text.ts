// Text clean-up and name matching for scanned sources, whose OCR splits words ("pow der") and mangles
// italic transliterations ("KusJitJia" for Kushtha, "Haridrd" for Haridra).

export const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

// Short words that are real on their own, so never treated as split-off fragments.
const shortWords = new Set(['a', 'an', 'as', 'at', 'be', 'by', 'if', 'in', 'is', 'it', 'of', 'on', 'or', 'to', 'up']);

/**
 * Rejoins words that OCR split with spaces. A run of up to nine adjacent tokens is joined when the document also spells
 * the joined word whole more often than some piece and no less often than any (fragments like "pow" and "der" occur,
 * but rarely), and no piece is a short word that is real on its own.
 */
export function despace(text: string, vocabulary: ReadonlyMap<string, number>): string {
  const tokens = collapse(text).split(' ');
  const key = (word: string) => word.toLowerCase().replace(/[^a-z]/g, '');
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    let joined = 0;
    for (let span = Math.min(9, tokens.length - i); span >= 2 && !joined; span--) {
      const pieces = tokens.slice(i, i + span).map(key);
      const whole = vocabulary.get(pieces.join('')) ?? 0;
      const counts = pieces.map((p) => vocabulary.get(p) ?? 0);
      // A short word next to a real word ("paste of") is two words; in a letter-spaced run ("A p p lic a tio n") it is not.
      const twoWords = pieces.some((p) => shortWords.has(p)) && pieces.every((p, n) => shortWords.has(p) || (p.length >= 3 && counts[n] > 0));
      if (whole && !twoWords && pieces.every((p, n) => p && counts[n] <= whole) && counts.some((c) => c < whole)) joined = span;
    }
    // Two lone letters that spell a short word ("o f").
    if (!joined && /^[a-z]$/i.test(tokens[i]) && /^[a-z]$/i.test(tokens[i + 1] ?? '') && shortWords.has(key(tokens[i] + tokens[i + 1]))) joined = 2;
    out.push(joined ? tokens.slice(i, i + joined).join('') : tokens[i]);
    i += Math.max(0, joined - 1);
  }
  return out.join(' ');
}

/** How often each word is spelled whole in a text: lower-case letters only, at least three long. */
export function vocabularyOf(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const raw of text.split(/\s+/)) {
    const word = raw.toLowerCase().replace(/[^a-z]/g, '');
    if (word.length >= 3) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}

/**
 * A comparable form of a transliterated name: diacritics and punctuation dropped, the OCR misreadings of italic type
 * undone ("Ji" for h, "ii" for u), lower-case.
 */
export function skeleton(name: string): string {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/Ji/g, 'h').toLowerCase().replace(/ii/g, 'u').replace(/[^a-z]/g, '');
}

// Edit distance where OCR's "d" for a long "ā" costs little.
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const swap = a[i - 1] === b[j - 1] ? 0 : (a[i - 1] === 'd' && b[j - 1] === 'a') || (a[i - 1] === 'a' && b[j - 1] === 'd') ? 0.2 : 1;
      const next = Math.min(row[j] + 1, row[j - 1] + 1, previous + swap);
      previous = row[j];
      row[j] = next;
    }
  }
  return row[b.length];
}

export type NameEntry = { id: string; names: string[]; english: string[] };
export type Match = { id: string; text: string };

/** Finds known substances named in a passage, by English name exactly or by transliterated name allowing OCR errors. */
export class NameMatcher {
  private readonly transliterated: { id: string; key: string }[];
  private readonly english: { id: string; pattern: RegExp }[];

  constructor(entries: readonly NameEntry[]) {
    this.transliterated = entries.flatMap(({ id, names }) =>
      names.map((name) => ({ id, key: skeleton(name) })).filter(({ key }) => key.length >= 4));
    this.english = entries.flatMap(({ id, english }) => english.filter(Boolean).map((name) =>
      ({ id, pattern: new RegExp(`\\b${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, 'i') })));
  }

  /** The closest known name to one word or two-word phrase (or an exact English name), if close enough. */
  best(phrase: string): string | undefined {
    const english = this.english.find(({ pattern }) => pattern.test(phrase) && phrase.trim().split(/\s+/).length <= 2);
    if (english) return english.id;
    const key = skeleton(phrase);
    if (key.length < 4) return undefined;
    let found: { id: string; cost: number } | undefined;
    let tied = false;
    for (const entry of this.transliterated) {
      const cost = distance(key, entry.key);
      // Short names tolerate only OCR's d-for-a slips; longer ones a real error per five letters.
      if (cost > (entry.key.length >= 7 ? entry.key.length * 0.2 : 0.4)) continue;
      if (!found || cost < found.cost) { found = { id: entry.id, cost }; tied = false; }
      else if (cost === found.cost && entry.id !== found.id) tied = true;
    }
    return found && !tied ? found.id : undefined;
  }

  /** Every substance the passage names, once each, in order of first mention. */
  find(passage: string): Match[] {
    const matches = new Map<string, Match>();
    for (const { id, pattern } of this.english) {
      const hit = pattern.exec(passage);
      if (hit) matches.set(id, { id, text: hit[0] });
    }
    // Transliterated names are capitalised in the translations; a name may span two words ("Manah s'ild").
    const words = passage.split(/[\s,;:.()]+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      if (!/^[A-Z]/.test(words[i])) continue;
      const single = this.best(words[i]);
      const pair = !single && words[i + 1] ? this.best(`${words[i]} ${words[i + 1]}`) : undefined;
      const id = single ?? pair;
      if (id && !matches.has(id)) matches.set(id, { id, text: single ? words[i] : `${words[i]} ${words[i + 1]}` });
    }
    return [...matches.values()].sort((a, b) => passage.indexOf(a.text) - passage.indexOf(b.text));
  }
}
