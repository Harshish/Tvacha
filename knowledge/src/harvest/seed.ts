import { readFileSync } from 'node:fs';
import { parseCsv } from './csv.ts';
import type { SeedSubstance } from './model.ts';
import { NameMatcher } from './text.ts';

// English words for a few substances that the translations use instead of the seed's own name.
const englishSynonyms: Record<string, string[]> = {
  ghee: ['clarified butter'], yogurt: ['curd', 'curds'], 'rock-salt': ['rock salt', 'rock-salt'], milk: ['cream'],
  lead: ['lead'], mercury: ['mercury', 'quicksilver'], banyan: ['banyan'], lotus: ['lotus'], sesame: ['sesame oil', 'til oil'],
};

export function loadSeed(file: URL): SeedSubstance[] {
  return parseCsv(readFileSync(file, 'utf8')) as unknown as SeedSubstance[];
}

/** Names to match each seed substance by: transliterated (Sanskrit, Hindi, botanical) and English. */
export function matcherFor(seed: readonly SeedSubstance[]): NameMatcher {
  return new NameMatcher(seed.map((s) => ({
    id: s.id,
    names: [s.sanskrit_name, ...s.sanskrit_synonyms.split(';'), s.hindi_name, s.botanical_name].filter(Boolean),
    english: [s.name.toLowerCase(), ...(englishSynonyms[s.id] ?? [])],
  })));
}
