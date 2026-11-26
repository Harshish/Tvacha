import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCsv, toCsv } from '../src/harvest/csv.ts';

test('values with commas, quotes and line breaks survive a round trip', () => {
  const rows = [
    { id: 'a', text: 'Mix, then "rest"\nfor 10 min', empty: '' },
    { id: 'b', text: 'plain', empty: undefined },
  ];
  const csv = toCsv(['id', 'text', 'empty'], rows);
  assert.equal(csv, 'id,text,empty\na,"Mix, then ""rest""\nfor 10 min",\nb,plain,\n');
  assert.deepEqual(parseCsv(csv), [
    { id: 'a', text: 'Mix, then "rest"\nfor 10 min', empty: '' },
    { id: 'b', text: 'plain', empty: '' },
  ]);
});

test('CRLF line endings and a missing final newline parse the same', () => {
  assert.deepEqual(parseCsv('id,name\r\n1,Neem\r\n2,Tulsi'), [{ id: '1', name: 'Neem' }, { id: '2', name: 'Tulsi' }]);
});
