import { emptyHarvest, type Harvest, type SeedSubstance } from '../model.ts';
import type { Http } from '../http.ts';

// PubMed (NCBI E-utilities): how many human studies mention each substance with skin or topical use, and the five most
// relevant. A starting point for grading evidence, not a grade: titles are not read here.

export const source = { id: 'pubmed', title: 'PubMed', publisher: 'U.S. National Library of Medicine', kind: 'database',
  url: 'https://pubmed.ncbi.nlm.nih.gov/', license: 'Citation metadata, free to reuse' };

const base = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const tool = '&tool=tvacha-knowledge-harvester';

export const queryFor = (s: Pick<SeedSubstance, 'botanical_name' | 'name'>) =>
  `"${s.botanical_name || s.name}"[tiab] AND (skin[tiab] OR topical[tiab] OR dermal[tiab] OR facial[tiab] OR cosmetic[tiab]) AND humans[mh]`;

export async function harvest(http: Http, seed: readonly SeedSubstance[]): Promise<Harvest> {
  const out = emptyHarvest();
  // Minerals and hazards are not studied as skin care; skip them.
  for (const substance of seed.filter((s) => s.kind !== 'mineral' && !s.hazard)) {
    const query = queryFor(substance);
    const { esearchresult } = await http.json<{ esearchresult: { count: string; idlist: string[] } }>(
      `${base}/esearch.fcgi?db=pubmed&retmode=json&retmax=5&sort=relevance&term=${encodeURIComponent(query)}${tool}`);
    if (!esearchresult.idlist.length) continue;
    const { result } = await http.json<{ result: Record<string, { title: string; fulljournalname: string; pubdate: string }> }>(
      `${base}/esummary.fcgi?db=pubmed&retmode=json&id=${esearchresult.idlist.join(',')}${tool}`);
    for (const pmid of esearchresult.idlist) {
      const paper = result[pmid];
      if (!paper) continue;
      out.studies.push({ substance_id: substance.id, pmid, title: paper.title, journal: paper.fulljournalname,
        year: Number(paper.pubdate.slice(0, 4)) || null, query, total_matches: Number(esearchresult.count) });
    }
  }
  out.sources.push({ ...source, retrieved: new Date().toISOString().slice(0, 10) });
  return out;
}
