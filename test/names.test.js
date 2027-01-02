import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/plant-names.js';
import '../public/names-core.js';

const {lookup, fromGbif} = globalThis.FloraNames;

test('scientific names resolve to familiar Indonesian names, with other names after the first', () => {
  assert.deepEqual(lookup('Manihot esculenta').slice(0, 2), ['Singkong', 'Ubi Kayu']);
  assert.equal(lookup('Daucus carota')[0], 'Wortel');
  assert.equal(lookup('Camellia sinensis')[0], 'Teh');
});

test('manual corrections replace generated names', () => {
  assert.match(globalThis.FloraPlantNames, /^Citrus aurantium\|Jeruk Keprok$/m);
  assert.deepEqual(lookup('Citrus aurantium'), ['Jeruk Pahit']);
});

test('hybrid signs, authors, varieties and letter case do not hide a name', () => {
  for (const latin of ['Citrus × aurantiifolia', 'Citrus x aurantiifolia (Christm.) Swingle', ' citrus AURANTIIFOLIA ']) {
    assert.equal(lookup(latin)[0], 'Jeruk Nipis', latin);
  }
  assert.equal(lookup('Brassica oleracea var. capitata')[0], 'Kubis');
});

test('unknown species, a bare genus and invalid input have no name', () => {
  for (const latin of ['Foto pribadi', 'Citrus', '', null, undefined, 7]) assert.deepEqual(lookup(latin), []);
});

test('every bundled name fits the limits for stored and displayed labels', () => {
  const rows = globalThis.FloraPlantNames.trim().split('\n');
  assert.ok(rows.length > 800);
  for (const row of rows) {
    assert.ok(row.split('|').length >= 2, row);
    for (const name of row.split('|')) assert.ok(name.trim() && name.length <= 60 && !/[<>&"\u0000-\u001f]/.test(name), row);
  }
});

test('GBIF names use the Indonesian entry most sources agree on', () => {
  const row = (vernacularName, language = 'ind') => ({vernacularName, language});
  assert.equal(fromGbif([row('aupa'), row('kamboja  putih'), row('Kamboja Putih'), row('Frangipani', 'eng')], 'Plumeria obtusa'), 'Kamboja Putih');
  assert.equal(fromGbif([row('Plumeria obtusa'), row('<b>x</b>'), row('x'.repeat(61)), row(null), null], 'Plumeria obtusa'), '');
  assert.equal(fromGbif(undefined, 'Plumeria obtusa'), '');
});
