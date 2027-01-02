import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import '../public/plant-names.js';
import '../public/names-core.js';
import '../public/plantnet-core.js';

const {identify} = globalThis.FloraPlantNet;
const photo = new Blob(['x'], {type:'image/jpeg'});
const match = {results:[{score:.9, species:{scientificNameWithoutAuthor:'Aloe vera'}, gbif:{id:7}}]};

test('an unsupported common name language is retried without the language', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async url =>
    url.searchParams.has('lang') ? new Response(null, {status:400}) : Response.json(match));
  const {results} = await identify({key:'mock', photo, lang:'id', signal:new AbortController().signal});
  assert.equal(results[0].latin, 'Aloe vera');
  assert.equal(fetch.mock.callCount(), 2);
});

test('a best score below 5% counts as no match', async t => {
  let score;
  t.mock.method(globalThis, 'fetch', async () => Response.json({results:[{...match.results[0], score}]}));
  const run = () => identify({key:'mock', photo, signal:new AbortController().signal});
  score = .049;
  assert.equal((await run()).code, 'NO_MATCH');
  score = .05;
  assert.equal((await run()).results[0].latin, 'Aloe vera');
});

test('only species missing from the bundled names are looked up in GBIF, and only for Indonesian', async t => {
  const species = (latin, id) => ({score:.5, species:{scientificNameWithoutAuthor:latin, commonNames:['Frangipani']}, gbif:{id}});
  let vernacular = () => Response.json({results:[{vernacularName:'kamboja bali', language:'ind'}]});
  const fetch = t.mock.method(globalThis, 'fetch', async url => url.hostname === 'api.gbif.org'
    ? vernacular() : Response.json({results:[species('Aloe vera', 7), species('Plumeria obtusa', 8)]}));
  const names = async lang => (await identify({key:'mock', photo, lang, signal:new AbortController().signal})).results.map(item => item.name);
  assert.deepEqual(await names('id'), ['Frangipani', 'Kamboja Bali']);
  assert.deepEqual(fetch.mock.calls.slice(1).map(call => call.arguments[0].pathname), ['/v1/species/8/vernacularNames']);
  for (const failure of [() => new Response(null, {status:500}), () => new Response('x'), () => { throw TypeError('offline') }]) {
    vernacular = failure;
    assert.deepEqual(await names('id'), ['Frangipani', 'Frangipani']);
  }
  const before = fetch.mock.callCount();
  assert.deepEqual(await names('en'), ['Frangipani', 'Frangipani']);
  assert.equal(fetch.mock.callCount(), before + 1);
});

test('failures carry both languages, and caller cancellation rejects', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw TypeError('Failed to fetch') });
  const answer = await identify({key:'mock', photo, signal:new AbortController().signal});
  assert.equal(answer.code, 'PROVIDER_ERROR');
  assert.ok(answer.id && answer.en && !answer.results);
  await assert.rejects(identify({key:'mock', photo, signal:AbortSignal.abort()}), {name:'AbortError'});
});

test('the website build includes a key only when one is configured', {skip:!existsSync('node_modules/three') && 'Dependensi belum dipasang'}, () => {
  const folder = mkdtempSync(join(tmpdir(), 'tiliktunas-build-'));
  const build = key => {
    execFileSync(process.execPath, ['build-web.js', folder], {env:{...process.env, PLANTNET_API_KEY:key}, stdio:'pipe'});
    return readFileSync(join(folder, 'index.html'), 'utf8');
  };
  try {
    assert.doesNotMatch(build(' '), /tilikPlantKey/);
    assert.match(build('2b10mock'), /window\.tilikPlantKey="2b10mock"/);
    assert.throws(() => build('"</script>'));
  } finally {
    rmSync(folder, {recursive:true, force:true});
  }
});
