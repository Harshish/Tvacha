import { parseCsv } from '../csv.ts';
import { emptyHarvest, type Harvest, type SeedSubstance } from '../model.ts';
import type { Http } from '../http.ts';

// The European Commission's CosIng annexes of the Cosmetics Regulation: Annex II lists substances cosmetics must not
// contain, Annex III those allowed only under restrictions. A substance is matched by its botanical name, or by the
// chemical names given here for minerals.

export const source = { id: 'eu-cosing', title: 'CosIng: Annexes II and III to Regulation (EC) No 1223/2009',
  publisher: 'European Commission', kind: 'official_publication', url: 'https://ec.europa.eu/growth/tools-databases/cosing/',
  license: '© European Union, reuse authorised with acknowledgement' };

const chemical: Record<string, string[]> = {
  mercury: ['mercury'], lead: ['lead'], realgar: ['arsenic'], orpiment: ['arsenic'], camphor: ['camphor'],
};

/** The rows of an annex export: the header row is the one naming "Reference Number". */
export function annexRows(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/);
  const header = lines.findIndex((l) => l.includes('"Reference Number"'));
  return header < 0 ? [] : parseCsv(lines.slice(header).join('\n'));
}

export function matches(rows: readonly Record<string, string>[], annex: string, seed: readonly SeedSubstance[]): Harvest['regulations'] {
  const out: Harvest['regulations'] = [];
  for (const substance of seed) {
    const terms = substance.botanical_name ? [substance.botanical_name] : chemical[substance.id] ?? [];
    for (const term of terms) {
      const pattern = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      for (const row of rows) {
        const name = row['Chemical name / INN'] || row['Chemical name/INN'] || '';
        const glossary = row['Name of Common Ingredients Glossary'] || '';
        if (!pattern.test(`${name} ${glossary}`)) continue;
        const conditions = annex === 'II' ? 'Prohibited in cosmetic products.'
          : ['Product Type, body parts', 'Maximum concentration in ready for use preparation', 'Other', 'Wording of conditions of use and warnings']
            .map((key) => row[key]?.trim()).filter(Boolean).join(' | ');
        out.push({ substance_id: substance.id, annex, reference: row['Reference Number'], substance_name: name || glossary, conditions,
          source_id: source.id });
      }
    }
  }
  return out;
}

export async function harvest(http: Http, seed: readonly SeedSubstance[]): Promise<Harvest> {
  const out = emptyHarvest();
  for (const annex of ['II', 'III']) {
    const text = await http.text(`https://api.tech.ec.europa.eu/cosing20/1.0/api/annexes/${annex}/export-csv`);
    out.regulations.push(...matches(annexRows(text), annex, seed));
  }
  out.sources.push({ ...source, retrieved: new Date().toISOString().slice(0, 10) });
  return out;
}
