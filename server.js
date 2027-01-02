import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import './public/plant-names.js';
import './public/names-core.js';
import './public/plantnet-core.js';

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

const wantsEnglish = req => /^en(?:-|,|;|$)/i.test(req.headers['accept-language'] || '');

function apiError(req, res, status, code, id, en) {
  const english = wantsEnglish(req);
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

  try {
    const answer = await globalThis.FloraPlantNet.identify({
      key, signal: client.signal,
      photo: new Blob([bytes], {type:'image/jpeg'}),
      lang: wantsEnglish(req) ? 'en' : 'id'
    });
    if (!answer.results) return fail(answer.status, answer.code, answer.id, answer.en);
    json(res, 200, answer.results);
  } catch (error) {
    if (!client.signal.aborted) throw error;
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
