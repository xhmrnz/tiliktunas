// Build the static website in dist/. It runs without server.js, from any folder of a site.
import {copyFileSync, cpSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const out = process.argv[2] || 'dist';
const {version} = JSON.parse(readFileSync('package.json', 'utf8'));
const site = 'https://projects.xhmrnz.me/tiliktunas/';
const about = 'Pemindai dan jurnal tanaman di browser. Ukur luas daun dari foto, pantau pertumbuhan, dan perkirakan panen.';
const opencv = 'node_modules/@techstark/opencv-js/';
// Visitors can read this key. Pl@ntNet accepts it only from the domains authorized in its account settings.
const key = process.env.PLANTNET_API_KEY?.trim() || '';
if (!/^[\w-]*$/.test(key)) throw Error('PLANTNET_API_KEY tidak sesuai');

rmSync(out, {recursive:true, force:true});
cpSync('public', out, {recursive:true});
copyFileSync('node_modules/three/build/three.module.min.js', join(out, 'three.js'));
copyFileSync(opencv + 'dist/opencv.js', join(out, 'opencv.js'));
copyFileSync('output/pdf/Marker-TilikTunas.pdf', join(out, 'Marker-TilikTunas.pdf'));
writeFileSync(join(out, 'licenses.txt'), [
  readFileSync('LICENSE-font.txt', 'utf8'),
  readFileSync('LICENSE-lucide.txt', 'utf8'),
  'Three.js\n' + readFileSync('node_modules/three/LICENSE', 'utf8'),
  'OpenCV.js (https://opencv.org/) and @techstark/opencv-js (https://github.com/TechStark/opencv-js), Apache-2.0\n' +
    readFileSync(opencv + 'LICENSE', 'utf8')
].join('\n\n'));

const meta = `<meta name="description" content="${about}">
<link rel="canonical" href="${site}">
<meta property="og:type" content="website"><meta property="og:url" content="${site}">
<meta property="og:title" content="TilikTunas · Pemindai tanaman"><meta property="og:description" content="${about}">
</head>`;
const html = readFileSync('public/index.html', 'utf8')
  // Keep the page and its translation helpers on the same release.
  .replace(/(src|href)="([\w-]+\.(?:js|css))"/g, (_, attr, file) => attr + '="' + file + '?v=' + version + '"')
  .replace('</head>', () => meta)
  .replace('<body>', () => '<body><script>window.tilikWeb=true' + (key && ';window.tilikPlantKey="' + key + '"') + '</script>');
if (!html.includes('tilikWeb') || !html.includes(site)) throw Error('public/index.html tidak sesuai');
writeFileSync(join(out, 'index.html'), html);
console.log('Pengenalan tanaman ' + (key ? 'aktif.' : 'nonaktif, PLANTNET_API_KEY kosong.'));
