import assert from 'node:assert/strict';
import { test } from 'node:test';
import { despace, NameMatcher, skeleton, vocabularyOf } from '../src/harvest/text.ts';

test('words OCR split apart are rejoined when the document also spells them whole', () => {
  const vocabulary = vocabularyOf('powder with mouth some time before seeds powder');
  assert.equal(despace('1-2 gm. pow der of seeds w ith warm m o u th', vocabulary), '1-2 gm. powder of seeds with warm mouth');
  assert.equal(despace('so m e tim e b efo re food', vocabulary), 'some time before food');
  assert.equal(despace('A p p lic a tio n o f p a ste on face', vocabularyOf('application paste face')), 'Application of paste on face');
});

test('real words next to each other are left apart', () => {
  assert.equal(despace('paste of seeds', vocabularyOf('paste of seeds pasteof')), 'paste of seeds');
  assert.equal(despace('fresh rhizome juice', vocabularyOf('fresh rhizome juice freshrhizome')), 'fresh rhizome juice');
});

test('the skeleton of a name undoes the OCR of italic transliteration', () => {
  assert.equal(skeleton('KusJitJia'), 'kushtha');
  assert.equal(skeleton('VacJia'), 'vacha');
  assert.equal(skeleton('Yashtimadhii'), 'yashtimadhu');
  assert.equal(skeleton("S'ydmd"), 'sydmd');
});

const matcher = new NameMatcher([
  { id: 'turmeric', names: ['Haridra', 'Rajani'], english: ['turmeric'] },
  { id: 'kushtha', names: ['Kushtha'], english: [] },
  { id: 'lodhra', names: ['Lodhra', 'Rodhra'], english: [] },
  { id: 'vacha', names: ['Vacha'], english: [] },
  { id: 'licorice', names: ['Yashtimadhu'], english: ['licorice'] },
  { id: 'realgar', names: ['Manahshila'], english: ['realgar'] },
  { id: 'milk', names: ['Ksheera'], english: ['milk'] },
  { id: 'lac', names: ['Laksha'], english: [] },
]);

test('substances are found by mangled transliterations and by English name, in order of mention', () => {
  const passage = 'plasters composed of KusJitJia, LodJira, the two kinds of Haridrd, Manah s\'ild and Yashtimadhii pasted with milk';
  assert.deepEqual(matcher.find(passage).map((m) => m.id), ['kushtha', 'lodhra', 'turmeric', 'realgar', 'licorice', 'milk']);
});

test('lower-case words and unknown names are not matched', () => {
  assert.deepEqual(matcher.find('the vachas of Kapittha should be pasted'), []);
});

test('a heavily mangled name still matches its closest known name', () => {
  assert.equal(matcher.best("Manah s'ild"), 'realgar');
  assert.equal(matcher.best('Vachd'), 'vacha');
  assert.equal(matcher.best('Kapittha'), undefined);
  assert.equal(new NameMatcher([{ id: 'jatamansi', names: ['Jatamansi'], english: [] }]).best('Jatu-mani'), undefined);
});
