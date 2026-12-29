import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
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
