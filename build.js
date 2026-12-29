// Package a standalone demo using the optional libraries installed locally.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

const text = file => readFileSync(file, 'utf8');
const read = file => text('public/' + file);
const data = (file, mime) => 'data:' + mime + ';base64,' + readFileSync(file).toString('base64');
const assets = {};
for (const name of ['plant.webp', 'sample0.webp', 'sample1.webp', 'sample2.webp']) {
  assets[name] = data('public/' + name, 'image/webp');
}
const css = ['style.css','garden.css','growth.css','timeline.css','weights.css','model.css','scan-estimate.css','forecast.css','appearance.css'].map(read).join('\n').replace(/dm\d+\.woff/g, f => data('public/' + f, 'font/woff'));
const licenses = [text('LICENSE-font.txt'), text('LICENSE-lucide.txt')];

const three = 'node_modules/three/build/three.module.min.js';
if (existsSync(three)) {
  assets['three.js'] = data(three, 'text/javascript');
  licenses.push(text('node_modules/three/LICENSE'));
}

const opencv = 'node_modules/@techstark/opencv-js/';
if (existsSync(opencv + 'dist/opencv.js')) {
  // Decompress in the worker only when the user opens segmentation.
  const packed = gzipSync(readFileSync(opencv + 'dist/opencv.js'));
  assets['opencv.js.gz'] = 'data:application/gzip;base64,' + packed.toString('base64');
  licenses.push('OpenCV.js (https://opencv.org/) and @techstark/opencv-js ' +
    '(https://github.com/TechStark/opencv-js), Apache-2.0\n' + text(opencv + 'LICENSE'));
}
assets['Marker-TilikTunas.pdf'] = data('output/pdf/Marker-TilikTunas.pdf','application/pdf');
for (const file of ['segment-core.js', 'aruco.js', 'segment-worker.js']) {
  if (existsSync('public/' + file)) assets[file] = read(file);
}

// Encode "<" in JSON so worker source cannot close the enclosing script tag.
// Insert this script last, with a callback to preserve literal "$" sequences.
const inline = JSON.stringify(assets).replaceAll('<', '\\u003c');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="(?:garden|growth|timeline|weights|model|scan-estimate|forecast|appearance)\.css">/g, '')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace('src="plant.webp"', () => 'src="' + assets['plant.webp'] + '"')
  .replace(/<script src="([\w-]+\.js)"><\/script>/g, (_, f) => '<script>' + read(f) + '</script>')
  .replace('</body>', () => '<!--' + licenses.join('\n').replaceAll('--', '- -') + '--></body>')
  .replace('<body>', () => '<body><script>window.inlineAssets=' + inline + '</script>');

writeFileSync(process.argv[2] || 'TilikTunas.html', html);
