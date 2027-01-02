import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {existsSync, readFileSync} from 'node:fs';

const localFetch = globalThis.fetch;
const mockKey = 'mock-for-tests';
const sample = {
  species: {
    scientificNameWithoutAuthor: 'Lactuca sativa',
    commonNames: ['Selada'],
    family: {scientificNameWithoutAuthor: 'Asteraceae'}
  },
  score: .95
};
// Synthetic 1 × 1 green pixel, encoded with System.Drawing.
const pixel = Buffer.from(
  '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDiqKKK+aPjz//Z',
  'base64'
);
const jpeg = {method:'POST', headers:{'Content-Type':'image/jpeg', 'X-Flora':'scan'}, body:pixel};

async function start(t, key = mockKey) {
  const previous = process.env.PLANTNET_API_KEY;
  process.env.PLANTNET_API_KEY = key;
  const {server} = await import('../server.js?case=' + encodeURIComponent(t.name));
  if (previous === undefined) delete process.env.PLANTNET_API_KEY;
  else process.env.PLANTNET_API_KEY = previous;
  // No network requests to providers, even if a validation test regresses.
  const provider = t.mock.method(globalThis, 'fetch', async () => { throw Error(mockKey) });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const request = (route, options) => localFetch('http://127.0.0.1:' + server.address().port + route, options);
  const identify = (options = {}) => request('/api/identify', {...jpeg, ...options});
  return {request, identify, provider};
}

async function checkError(response, status, code) {
  assert.equal(response.status, status);
  const data = await response.json();
  assert.equal(data.code, code);
  assert.ok(typeof data.error === 'string' && data.error.length > 0);
  assert.ok(!JSON.stringify(data).includes(mockKey));
  return data.error;
}

test('static assets, local mode and private config', async t => {
  const {request, identify, provider} = await start(t, '   ');
  assert.equal((await (await request('/api/status')).json()).ready, false);
  for (const path of ['/','/dm400.woff','/plant.webp','/shape.js','/cloud.js','/plant-names.js','/names-core.js','/care.js','/history.js','/library.js','/aruco.js','/measure-core.js','/measure.js','/app.js','/crop.js','/style.css','/appearance.css','/preferences.js','/interface.js','/icons.js','/sample1.webp']) {
    assert.equal((await request(path)).status, 200);
  }
  for (const path of ['/.env','/../.env','/server.js','/package.json']) {
    assert.equal((await request(path)).status, 404);
  }
  const marker=await request('/Marker-TilikTunas.pdf');
  assert.equal(marker.status,200);
  assert.equal(marker.headers.get('content-type'),'application/pdf');
  assert.ok(Buffer.from(await marker.arrayBuffer()).equals(readFileSync(new URL('../output/pdf/Marker-TilikTunas.pdf', import.meta.url))));
  assert.equal((await request('/output/pdf/Marker-TilikTunas.pdf')).status,404);
  await checkError(await identify(), 503, 'KEY_MISSING');
  assert.equal(provider.mock.callCount(), 0);
});

test('identification localizes error messages without changing error codes', async t => {
  const {identify, provider} = await start(t, '');
  for (const [locale, expected] of [['en-US','PLANTNET_API_KEY is not configured.'],['id-ID','PLANTNET_API_KEY belum diatur.']]) {
    const response = await identify({headers:{...jpeg.headers, 'Accept-Language':locale}});
    assert.equal(response.headers.get('content-language'),locale.slice(0,2));
    assert.equal(await checkError(response,503,'KEY_MISSING'),expected);
  }
  assert.equal(provider.mock.callCount(),0);
});

test('old marker links deliver the same current printable TilikTunas PDF', async t => {
  const {request} = await start(t, '');
  const old = await request('/Marker-Flora.pdf');
  assert.equal(old.status,200);
  assert.equal(old.headers.get('content-disposition'),'attachment; filename="Marker-TilikTunas.pdf"');
  assert.deepEqual(Buffer.from(await old.arrayBuffer()),readFileSync(new URL('../output/pdf/Marker-TilikTunas.pdf', import.meta.url)));
  assert.equal((await request('/output/pdf/Marker-Flora.pdf')).status,404);
});

test('serve only the public aliases for installed Three.js and OpenCV.js bundles', async t => {
  const {request, provider} = await start(t, '');
  for (const [alias, file] of [
    ['three.js', 'node_modules/three/build/three.module.js'],
    ['opencv.js', 'node_modules/@techstark/opencv-js/dist/opencv.js']
  ]) {
    const bundle = new URL('../' + file, import.meta.url);
    const response = await request('/' + alias + '?local');
    assert.equal((await request('/' + file)).status, 404);
    if (!existsSync(bundle)) {
      assert.equal(response.status, 404);
      continue;
    }
    assert.equal(response.status, 200, alias);
    assert.match(response.headers.get('Content-Type'), /^text\/javascript\b/);
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(readFileSync(bundle)), alias);
  }
  assert.equal(provider.mock.callCount(), 0);
});

test('reject wrong method or headers, oversize and invalid JPEG before sending anything', async t => {
  const {request, identify, provider} = await start(t);
  const wrongMethod = await request('/api/identify');
  await checkError(wrongMethod, 405, 'METHOD_NOT_ALLOWED');
  assert.equal(wrongMethod.headers.get('Allow'), 'POST');
  await checkError(await identify({headers:{}}), 400, 'INVALID_HEADERS');
  await checkError(await identify({headers:{'Content-Type':'image/jpeg'}}), 400, 'INVALID_HEADERS');
  await checkError(await identify({body:Buffer.alloc(6000001)}), 413, 'IMAGE_TOO_LARGE');
  const chunked = (async function* () {
    yield Buffer.alloc(6_000_000);
    yield Buffer.from([1]);
  })();
  await checkError(await identify({body:chunked, duplex:'half'}), 413, 'IMAGE_TOO_LARGE');
  const zeroHeight = Buffer.from(pixel);
  zeroHeight.writeUInt16BE(0, pixel.indexOf(Buffer.from([255,192])) + 5);
  const badLength = Buffer.from(pixel);
  badLength.writeUInt16BE(65535, 4);
  const noScan = Buffer.concat([pixel.subarray(0, pixel.indexOf(Buffer.from([255,218]))), Buffer.from([255,217])]);
  for (const body of ['', 'abc', Buffer.from([255,216,255,217]), pixel.subarray(0,-2), zeroHeight, badLength, noScan]) {
    await checkError(await identify({body}), 400, 'INVALID_JPEG');
  }
  assert.equal(provider.mock.callCount(), 0);
});

test('forward only the JPEG to Pl@ntNet and the top scientific name to GBIF', async t => {
  const {request, identify, provider} = await start(t);
  const status = await (await request('/api/status')).json();
  assert.deepEqual(status, {ready:true, local:!!status.local});
  assert.equal(provider.mock.callCount(), 0);
  provider.mock.mockImplementation(async url => String(url).startsWith('https://api.gbif.org')
    ? Response.json({usageKey:123, matchType:'EXACT'})
    : Response.json({results:Array(4).fill(sample)}));
  const response = await identify();
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.length, 3);
  assert.deepEqual(data[0], {score:.95, latin:'Lactuca sativa', name:'Selada', family:'Asteraceae', id:'123'});
  assert.equal(data[1].id, '');
  assert.equal(provider.mock.callCount(), 2);
  const [url, options] = provider.mock.calls[0].arguments;
  assert.equal(url.searchParams.get('api-key'), mockKey);
  assert.equal(options.body.get('images').type, 'image/jpeg');
  assert.deepEqual(Buffer.from(await options.body.get('images').arrayBuffer()), pixel);
  assert.equal(options.body.get('organs'), 'auto');
  const [gbifUrl, gbifOptions] = provider.mock.calls[1].arguments;
  assert.equal(new URL(gbifUrl).searchParams.get('name'), 'Lactuca sativa');
  assert.ok(!String(gbifUrl).includes(mockKey));
  assert.equal(gbifOptions.body, undefined);
});

test('skip malformed candidates, preserve rank and avoid redundant GBIF lookup', async t => {
  const {identify, provider} = await start(t);
  provider.mock.mockImplementation(async () => Response.json({results:[
    null, {...sample, score:1.1}, {score:.2},
    {species:{scientificNameWithoutAuthor:' Aloe vera '}, score:.85, gbif:{id:987}},
    {...sample, score:0, gbif:{id:'invalid'}}
  ]}));
  const response = await identify();
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [
    {score:.85, latin:'Aloe vera', name:'Aloe vera', family:'—', id:'987'},
    {score:0, latin:'Lactuca sativa', name:'Selada', family:'Asteraceae', id:''}
  ]);
  assert.equal(provider.mock.callCount(), 1);
});

test('GBIF errors and inexact matches leave the main result intact', async t => {
  const {identify, provider} = await start(t);
  for (const match of [
    () => { throw new DOMException('timeout', 'TimeoutError') },
    () => Response.json({usageKey:123, matchType:'EXACT'}, {status:500}),
    () => Response.json({usageKey:123, matchType:'FUZZY'}),
    () => Response.json({usageKey:'invalid', matchType:'EXACT'})
  ]) {
    provider.mock.mockImplementation(async url => String(url).startsWith('https://api.gbif.org')
      ? match() : Response.json({results:[sample]}));
    const response = await identify();
    assert.equal(response.status, 200);
    assert.equal((await response.json())[0].id, '');
  }
});

test('map Pl@ntNet failures without exposing its responses or the server key', async t => {
  const {identify, provider} = await start(t);
  for (const [upstream, status, code] of [
    [400,422,'IMAGE_REJECTED'], [401,503,'KEY_REJECTED'], [403,503,'KEY_REJECTED'],
    [404,422,'NO_MATCH'], [429,429,'QUOTA_EXCEEDED'], [500,502,'PROVIDER_ERROR'], [504,504,'TIMEOUT']
  ]) {
    provider.mock.mockImplementation(async () => new Response(mockKey, {status:upstream}));
    const message = await checkError(await identify(), status, code);
    if (upstream === 429) assert.match(message, /Kuota/);
  }
  for (const payload of [null, {}, {results:{}}, {results:[null, {...sample, score:'0.5'}]}]) {
    provider.mock.mockImplementation(async () => Response.json(payload));
    await checkError(await identify(), 502, 'BAD_RESPONSE');
  }
  provider.mock.mockImplementation(async () => new Response(mockKey));
  await checkError(await identify(), 502, 'BAD_RESPONSE');
  provider.mock.mockImplementation(async () => Response.json({results:[]}));
  await checkError(await identify(), 422, 'NO_MATCH');
  provider.mock.mockImplementation(async () => { throw Error(mockKey) });
  await checkError(await identify(), 502, 'PROVIDER_ERROR');
  provider.mock.mockImplementation(async () => { throw new DOMException(mockKey, 'TimeoutError') });
  await checkError(await identify(), 504, 'TIMEOUT');
});

for (const stage of ['Pl@ntNet', 'GBIF']) {
  test('disconnecting during ' + stage + ' aborts the provider request', {timeout:5000}, async t => {
    const {identify, provider} = await start(t);
    const started = Promise.withResolvers();
    provider.mock.mockImplementation(async (url, {signal}) => {
      if (stage === 'GBIF' && new URL(url).hostname === 'my-api.plantnet.org') {
        return Response.json({results:[sample]});
      }
      started.resolve(signal);
      await once(signal, 'abort');
      throw signal.reason;
    });
    const controller = new AbortController();
    const request = identify({signal:controller.signal});
    const upstream = await started.promise;
    const aborted = once(upstream, 'abort');
    controller.abort();
    await assert.rejects(request, {name:'AbortError'});
    await aborted;
    assert.equal(provider.mock.callCount(), stage === 'GBIF' ? 2 : 1);
  });
}
