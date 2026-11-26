// The harvest's output: one CSV per table, all rows traceable to a source. Columns are listed so files keep a stable
// shape and order across runs.

export const tables = {
  sources: ['id', 'title', 'publisher', 'kind', 'url', 'license', 'retrieved', 'notes'],
  substances: ['id', 'name', 'kind', 'botanical_name', 'family', 'sanskrit_name', 'hindi_name', 'wikidata_id', 'wikipedia_url',
    'summary', 'summary_license', 'hazard', 'ingredient_ids', 'origin', 'notes'],
  substance_aliases: ['substance_id', 'alias', 'language', 'source_id'],
  photos: ['substance_id', 'role', 'file_page', 'image_url', 'thumb_url', 'width', 'height', 'license', 'license_url', 'author',
    'credit', 'attribution_required', 'source_id'],
  uses: ['substance_id', 'position', 'purpose', 'preparation', 'route', 'source_id', 'locator'],
  studies: ['substance_id', 'pmid', 'title', 'journal', 'year', 'query', 'total_matches'],
  regulations: ['substance_id', 'annex', 'reference', 'substance_name', 'conditions', 'source_id'],
  passages: ['source_id', 'locator', 'topic', 'text', 'substance_ids'],
  recipes: ['id', 'name', 'kind', 'route', 'purpose', 'instructions', 'source_id', 'locator', 'quote', 'hazards', 'review_notes'],
  recipe_ingredients: ['recipe_id', 'position', 'substance_id', 'ingredient_id', 'name_in_source', 'amount', 'unit', 'amount_text'],
} as const;

export type Table = keyof typeof tables;
export type Row<T extends Table> = { [K in (typeof tables)[T][number]]?: string | number | boolean | null };
export type Harvest = { [T in Table]: Row<T>[] };

export const emptyHarvest = (): Harvest =>
  Object.fromEntries(Object.keys(tables).map((t) => [t, []])) as unknown as Harvest;

export type SeedSubstance = {
  id: string; name: string; kind: 'plant' | 'animal' | 'mineral' | 'other'; botanical_name: string; sanskrit_name: string;
  sanskrit_synonyms: string; hindi_name: string; wikipedia: string; hazard: string; ingredient_ids: string; photo_search: string;
  notes: string;
};

/** Where an application or preparation is used: on the skin, swallowed, breathed in, or otherwise. */
export function route(text: string): 'topical' | 'internal' | 'inhaled' | 'other' {
  if (/inhal|vapou?r|steam/i.test(text)) return 'inhaled';
  if (/instill|drops? (in|into)|gargl|eye/i.test(text)) return 'other';
  if (/appl(y|ied|ication)|plaster|paste[d]? (on|over|to)|massag|rubb?(ed|ing)? |smear|anoint|face pack|lepa|unguent|wash(ed)? with/i.test(text)) {
    return 'topical';
  }
  return 'internal';
}

/** Whether a use concerns skin or face (by the source's own wording), so it is a candidate for Tvacha. */
export const aboutSkin = (text: string) =>
  /\bskin|\bface\b|\bfacial|complexion|pimple|\bacne|blemish|pigment|\btan\b|wrinkle|\bglow|freckle|\bmoles?\b|vyanga|nilika|cheek|lust(re|er)/i
    .test(text);
