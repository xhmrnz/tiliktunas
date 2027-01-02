import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/plant-names.js';
import '../public/names-core.js';
import '../public/care.js';

const {lookup, html, names} = globalThis.FloraCare;

test('care advice matches a species however its name is written', () => {
  for (const latin of ['Citrus × aurantiifolia', 'Citrus aurantiifolia (Christm.) Swingle', ' CITRUS aurantiifolia ']) {
    assert.equal(lookup(latin).url, 'https://plants.ces.ncsu.edu/plants/citrus-x-aurantiifolia/', latin);
  }
  assert.equal(lookup('Mangifera indica').url, 'https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3013');
});

test('a species keeps its own advice and a genus covers the rest', () => {
  assert.equal(lookup('Dracaena trifasciata').water, 'dry');
  assert.equal(lookup('Dracaena angolensis').url, 'https://plants.ces.ncsu.edu/plants/dracaena/');
  for (const latin of ['Ficus religiosa', 'Foto pribadi', '', null, undefined, 7]) {
    assert.equal(lookup(latin), null, String(latin));
    assert.equal(html(latin), '');
  }
});

test('every plant shows light, water and a source in both languages', () => {
  const languages = [(id) => id, (id, en) => en];
  globalThis.icons = {Sun: '', Droplets: '', Info: ''};
  for (const language of languages) {
    globalThis.tr = language;
    for (const name of names) {
      const page = html(name);
      assert.equal(page.match(/<li/g).length, lookup(name).caution ? 3 : 2, name);
      assert.doesNotMatch(page, /undefined/, name);
      assert.match(page, /href="https:\/\/(plants\.ces\.ncsu\.edu\/plants\/[a-z-]+\/|www\.nparks\.gov\.sg\/florafaunaweb\/flora\/\d\/\d\/\d{4})"/, name);
    }
  }
  assert.equal(new Set(names).size, names.length);
});
