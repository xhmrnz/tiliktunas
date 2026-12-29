import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

if (existsSync('.env')) process.loadEnvFile();
const key = process.env.PLANTNET_API_KEY?.trim();
const bundles = new Map([
  ['three.js', 'node_modules/three/build/three.module.js'],
  ['opencv.js', 'node_modules/@techstark/opencv-js/dist/opencv.js']
]);
const local = existsSync(new URL(bundles.get('three.js'), import.meta.url));
const mime = {js:'text/javascript', html:'text/html', css:'text/css', webp:'image/webp', woff:'font/woff'};
const maxImageBytes = 6_000_000;

function json(res, status, data) {
  if (res.destroyed) return;
  res.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

// Inspect JPEG frame and scan boundaries without decoding pixels on the server.
function isJpeg(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  let offset = 2;
  let components = 0;
  let hasScan = false;
  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) return false;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xd9) return hasScan && offset === bytes.length;
    if (marker < 0xc0 || (marker >= 0xd0 && marker <= 0xd8) || offset + 2 > bytes.length) return false;

    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length) return false;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (components || length < 8) return false;
      const height = bytes.readUInt16BE(offset + 3);
      const width = bytes.readUInt16BE(offset + 5);
      components = bytes[offset + 7];
      if (!height || !width || !components || length !== 8 + 3 * components) return false;
    }
    if (marker !== 0xda) {
      offset += length;
      continue;
    }

    const channels = bytes[offset + 2];
    if (!channels || channels > components || length !== 6 + 2 * channels) return false;
    offset += length;
    const start = offset;
    // A stuffed FF byte and restart markers can occur inside compressed data.
    while (offset < bytes.length) {
      if (bytes[offset] !== 0xff) {
        offset++;
        continue;
      }
      const next = bytes[offset + 1];
      if (next !== 0 && !(next >= 0xd0 && next <= 0xd7)) break;
      offset += 2;
    }
    if (offset === start) return false;
    hasScan = true;
  }
  return false;
}

function gbifId(value) {
  if (Number.isSafeInteger(value) && value > 0) return String(value);
  return typeof value === 'string' && /^[1-9]\d*$/.test(value) ? value : '';
}

async function findGbifId(latin, clientSignal) {
  const url = new URL('https://api.gbif.org/v1/species/match');
  url.searchParams.set('name', latin);
  try {
    const signal = AbortSignal.any([clientSignal, AbortSignal.timeout(3500)]);
    const response = await fetch(url, {signal, redirect:'error'});
    if (response.ok) {
      const match = await response.json();
      if (match?.matchType === 'EXACT') return gbifId(match.usageKey);
    } else {
      await response.body?.cancel();
    }
  } catch {
    // GBIF enrichment is optional. The Pl@ntNet result is still useful.
  }
  return '';
}

const clean = value => typeof value === 'string' ? value.trim() : '';

function candidates(results) {
  const valid = [];
  for (const item of results) {
    const species = item?.species;
    const latin = clean(species?.scientificNameWithoutAuthor);
    const score = item?.score;
    if (!latin || !Number.isFinite(score) || score < 0 || score > 1) continue;
    const names = species.commonNames;
    valid.push({
      score, latin,
      name: (Array.isArray(names) && clean(names[0])) || latin,
      family: clean(species.family?.scientificNameWithoutAuthor) || '—',
      id: gbifId(item.gbif?.id)
    });
    if (valid.length === 3) break;
  }
  return valid;
}

function apiError(req, res, status, code, id, en) {
  const english = /^en(?:-|,|;|$)/i.test(req.headers['accept-language'] || '');
  if (!res.destroyed && !res.headersSent) res.setHeader('Content-Language', english ? 'en' : 'id');
  json(res, status, {error:english ? en : id, code});
}

async function identify(req, res) {
  const fail = (status, code, id, en) => apiError(req, res, status, code, id, en);
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return fail(405, 'METHOD_NOT_ALLOWED', 'Gunakan POST untuk identifikasi.', 'Use POST for identification.');
  }
  if (req.headers['content-type'] !== 'image/jpeg' || req.headers['x-flora'] !== 'scan') {
    return fail(400, 'INVALID_HEADERS', 'Format foto tidak sesuai.', 'The photo format is invalid.');
  }
  if (!key) return fail(503, 'KEY_MISSING', 'PLANTNET_API_KEY belum diatur.', 'PLANTNET_API_KEY is not configured.');

  const client = new AbortController();
  res.once('close', () => {
    if (!res.writableEnded) client.abort();
  });
  const tooLarge = () => {
    // Drain without buffering so a client still uploading can receive the 413.
    req.resume();
    return fail(413, 'IMAGE_TOO_LARGE', 'Ukuran foto melebihi 6 MB.', 'The photo exceeds 6 MB.');
  };
  if (Number(req.headers['content-length']) > maxImageBytes) return tooLarge();
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    size += chunk.length;
    if (size > maxImageBytes) return tooLarge();
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (!isJpeg(bytes)) return fail(400, 'INVALID_JPEG', 'JPEG tidak valid. Pilih foto lain.', 'Invalid JPEG. Choose another photo.');

  const data = new FormData();
  data.append('images', new Blob([bytes], {type:'image/jpeg'}), 'photo.jpg');
  data.append('organs', 'auto');
  const url = new URL('https://my-api.plantnet.org/v2/identify/all');
  url.searchParams.set('api-key', key);

  const noMatch = () => fail(422, 'NO_MATCH', 'Tanaman belum dikenali. Coba foto daun yang lebih jelas.', 'No match found. Try a clearer photo of the leaves.');
  const invalid = () => fail(502, 'BAD_RESPONSE', 'Data dari Pl@ntNet tidak valid. Coba lagi nanti.', 'Invalid response from Pl@ntNet. Try again later.');
  const timeout = () => fail(504, 'TIMEOUT', 'Pl@ntNet terlalu lama merespons. Silakan coba lagi.', 'Pl@ntNet timed out. Try again later.');
  const signal = AbortSignal.any([client.signal, AbortSignal.timeout(25000)]);
  try {
    const response = await fetch(url, {method:'POST', body:data, signal, redirect:'error'});
    if (!response.ok) {
      await response.body?.cancel();
      const status = response.status;
      if (status === 404) return noMatch();
      if (status === 429) return fail(429, 'QUOTA_EXCEEDED', 'Kuota Pl@ntNet habis. Coba lagi nanti.', 'Pl@ntNet quota exceeded. Try again later.');
      if (status === 401 || status === 403) return fail(503, 'KEY_REJECTED', 'Periksa kunci dan izin Pl@ntNet di server.', 'Check the API key and permissions on the server.');
      if (status === 408 || status === 504) return timeout();
      if ([400,413,415,422].includes(status)) return fail(422, 'IMAGE_REJECTED', 'Pl@ntNet menolak gambar ini. Pilih foto lain.', 'Pl@ntNet rejected this image. Choose another photo.');
      return fail(502, 'PROVIDER_ERROR', 'Pl@ntNet sedang tidak tersedia. Coba lagi nanti.', 'Pl@ntNet is unavailable. Try again later.');
    }
    const payload = await response.json();
    if (!Array.isArray(payload?.results)) return invalid();
    if (!payload.results.length) return noMatch();
    const results = candidates(payload.results);
    if (!results.length) return invalid();
    if (!results[0].id && !client.signal.aborted) {
      results[0].id = await findGbifId(results[0].latin, client.signal);
    }
    json(res, 200, results);
  } catch (error) {
    if (client.signal.aborted) return;
    if (signal.aborted || error.name === 'TimeoutError') return timeout();
    if (error instanceof SyntaxError) return invalid();
    return fail(502, 'PROVIDER_ERROR', 'Pl@ntNet tidak terhubung. Silakan coba lagi.', 'Could not connect to Pl@ntNet. Try again later.');
  }
}

export const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const route = req.url.split('?')[0];
  try {
    if (route === '/api/status') return json(res, 200, {ready:!!key, local});
    if (route === '/api/identify') return await identify(req, res);
    const file = route === '/' ? 'index.html' : route.slice(1);
    if (file === 'Marker-TilikTunas.pdf' || file === 'Marker-Flora.pdf') {
      const pdf = await readFile(new URL('output/pdf/Marker-TilikTunas.pdf', import.meta.url));
      res.writeHead(200, {'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="Marker-TilikTunas.pdf"'});
      return res.end(pdf);
    }
    if (!/^[\w-]+\.(html|js|css|webp|woff)$/.test(file)) return json(res, 404, {});
    const path = bundles.get(file) ?? 'public/' + file;
    const content = await readFile(new URL(path, import.meta.url));
    res.writeHead(200, {'Content-Type':mime[file.split('.').pop()]});
    res.end(content);
  } catch (error) {
    if (error.code === 'ENOENT') return json(res, 404, {});
    apiError(req, res, 500, 'INTERNAL_ERROR', 'Pemrosesan gagal. Silakan coba lagi.', 'Processing failed. Try again.');
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => {
    console.log('TilikTunas  http://127.0.0.1:' + server.address().port);
  });
}
