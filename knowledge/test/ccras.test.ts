import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromPages, parsePage } from '../src/harvest/sources/ccras.ts';
import { NameMatcher } from '../src/harvest/text.ts';
import type { SeedSubstance } from '../src/harvest/model.ts';

// Positions as read from the CCRAS booklet (pages 2 and 3): [x, y, size, text].
const item = ([x, y, size, text]: [number, number, number, string]) => ({ x, y, size, text });
const ajwain = ([
  [378, 54, 11, 'ATYAIN'], [297, 73, 11, '(Trachyspremum amrni'], [413, 73, 11, 'Spragne, Yavani)'],
  [255, 123, 11, 'Piles'], [256, 208, 11, 'Urticaria'], [256, 229, 11, '(Skin allergy)'], [256, 249, 11, 'Abdominal pain'],
  [370, 123, 11, '1 gm. powder'], [453, 123, 11, 'and 1 gm. black-'], [370, 138, 11, 'salt with butter-milk twice daily.'],
  [370, 208, 11, '1-2 gm. pow der of seeds with'], [370, 229, 11, 'water twice daily.'], [371, 249, 11, '1 gm. powder with luke warm'],
  [371, 269, 11, 'water twice or thrice.'], [399, 555, 14, '2'],
] as const).map((i) => item([...i]));
const pomegranate = ([
  [372, 74, 11, 'ANAR'], [302, 93, 11, '('], [309, 93, 11, 'Punica granntum'], [398, 93, 11, 'Linn., Dadima)'],
  [296, 123, 11, 'This is very nutritious fruit suitable for all &'], [244, 138, 11, 'can be used in diet in any disease condition.'],
  [246, 431, 11, 'Bad breath'], [246, 487, 11, 'Acne'],
  [369, 431, 11, 'Gargling with the warm decoction'], [370, 446, 11, 'prepared from fruit skin 3-4 time a'], [370, 461, 11, 'day.'],
  [370, 488, 11, 'Paste of seeds should be applied to'], [370, 502, 11, 'affected part twice daily.'], [391, 575, 14, '3'],
] as const).map((i) => item([...i]));

test('a page pairs each condition with the preparation beside it, joining wrapped condition lines', () => {
  assert.deepEqual(parsePage(ajwain), {
    heading: 'ATYAIN', names: '(Trachyspremum amrni Spragne, Yavani)', page: '2',
    uses: [
      { purpose: 'Piles', preparation: '1 gm. powder and 1 gm. black- salt with butter-milk twice daily.' },
      { purpose: 'Urticaria (Skin allergy)', preparation: '1-2 gm. pow der of seeds with water twice daily.' },
      { purpose: 'Abdominal pain', preparation: '1 gm. powder with luke warm water twice or thrice.' },
    ],
  });
});

test('general notes above the first preparation are not taken as conditions', () => {
  assert.deepEqual(parsePage(pomegranate)?.uses.map((u) => u.purpose), ['Bad breath', 'Acne']);
});

const seed = [
  { id: 'ajwain', name: 'Ajwain', sanskrit_name: 'Yavani' },
  { id: 'pomegranate', name: 'Pomegranate', sanskrit_name: 'Dadima' },
] as SeedSubstance[];
const matcher = new NameMatcher(seed.map((s) => ({ id: s.id, names: [s.sanskrit_name], english: [s.name] })));
const page = (number: number, items: typeof ajwain) => ({ number, width: 792, height: 612, items });

test('pages become uses of seed substances, and skin uses applied to the skin become recipe candidates', () => {
  const out = fromPages([page(9, ajwain), page(10, pomegranate)], seed, matcher);
  assert.deepEqual(out.uses.map((u) => [u.substance_id, u.position, u.purpose, u.route, u.locator]), [
    ['ajwain', 1, 'Piles', 'internal', 'p. 2'], ['ajwain', 2, 'Urticaria (Skin allergy)', 'internal', 'p. 2'],
    ['ajwain', 3, 'Abdominal pain', 'internal', 'p. 2'], ['pomegranate', 1, 'Bad breath', 'other', 'p. 3'],
    ['pomegranate', 2, 'Acne', 'topical', 'p. 3'],
  ]);
  assert.equal(out.uses[1].preparation, '1-2 gm. powder of seeds with water twice daily.');
  assert.deepEqual(out.recipes.map((r) => [r.id, r.name, r.kind, r.instructions]), [
    ['ccras-pomegranate-2', 'Pomegranate for acne (CCRAS p. 3)', 'paste', 'Paste of seeds should be applied to affected part twice daily.'],
  ]);
  assert.deepEqual(out.recipe_ingredients, [{ recipe_id: 'ccras-pomegranate-2', position: 1, substance_id: 'pomegranate',
    name_in_source: 'Pomegranate', amount: null, unit: null, amount_text: null }]);
  assert.deepEqual(out.substances, []);
});
