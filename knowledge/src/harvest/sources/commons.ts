import { emptyHarvest, type Harvest, type Row, type SeedSubstance } from '../model.ts';
import type { Http } from '../http.ts';

// Wikimedia Commons photos, kept only under a free licence (public domain, CC0, CC BY or CC BY-SA) with the author,
// credit and licence the reuse terms require. These are reference candidates: the app ships its own house-style photos.

export const source = { id: 'wikimedia-commons', title: 'Wikimedia Commons', publisher: 'Wikimedia Foundation', kind: 'database',
  url: 'https://commons.wikimedia.org/', license: 'Per file: see each photo\'s licence and attribution' };

type Info = { url: string; thumburl?: string; width: number; height: number; descriptionurl: string;
  extmetadata?: Record<string, { value: string } | undefined> };
type Page = { title: string; imageinfo?: Info[] };

const free = /^(cc0|cc[- ]zero|public domain|pd\b|pd-|cc[- ]by(-sa)?[- ]\d|cc[- ]by(-sa)?$)/i;
const plain = (html = '') => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const api = 'https://commons.wikimedia.org/w/api.php?format=json&action=query&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=800';

/** A photo row if the file's licence is free, with what attribution needs. */
export function photo(substanceId: string, role: string, page: Page): Row<'photos'> | undefined {
  const info = page.imageinfo?.[0];
  const meta = info?.extmetadata ?? {};
  const license = plain(meta.LicenseShortName?.value);
  if (!info || !free.test(license)) return undefined;
  return {
    substance_id: substanceId, role, file_page: info.descriptionurl, image_url: info.url, thumb_url: info.thumburl,
    width: info.width, height: info.height, license, license_url: meta.LicenseUrl?.value ?? '', author: plain(meta.Artist?.value),
    credit: plain(meta.Credit?.value), attribution_required: meta.AttributionRequired?.value !== 'false', source_id: source.id,
  };
}

/** Licence details for the Wikidata images already found, plus up to three search results per substance's photo search. */
export async function harvest(http: Http, seed: readonly SeedSubstance[], found: readonly Row<'photos'>[]): Promise<Harvest> {
  const out = emptyHarvest();
  const titles = found.map((p) => decodeURIComponent(String(p.file_page).split('/wiki/').pop()!).replaceAll('_', ' '));
  for (let i = 0; i < titles.length; i += 40) {
    const batch = titles.slice(i, i + 40);
    const { query } = await http.json<{ query?: { pages: Record<string, Page>; normalized?: { from: string; to: string }[] } }>(
      `${api}&titles=${encodeURIComponent(batch.join('|'))}`);
    for (const page of Object.values(query?.pages ?? {})) {
      const index = titles.findIndex((t) => t === page.title || query?.normalized?.some((n) => n.from === t && n.to === page.title));
      const row = index >= 0 && photo(String(found[index].substance_id), 'wikidata', page);
      if (row) out.photos.push(row);
    }
  }
  for (const substance of seed.filter((s) => s.photo_search)) {
    const search = encodeURIComponent(`${substance.photo_search} filetype:bitmap`);
    const { query } = await http.json<{ query?: { pages: Record<string, Page & { index: number }> } }>(
      `${api}&generator=search&gsrnamespace=6&gsrlimit=6&gsrsearch=${search}`);
    const pages = Object.values(query?.pages ?? {}).sort((a, b) => a.index - b.index);
    out.photos.push(...pages.map((page) => photo(substance.id, 'search', page)).filter((p) => !!p).slice(0, 3));
  }
  out.sources.push({ ...source, retrieved: new Date().toISOString().slice(0, 10) });
  return out;
}
