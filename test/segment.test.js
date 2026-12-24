import test from 'node:test';
import assert from 'node:assert/strict';
import runtime from '@techstark/opencv-js';
import '../public/segment-core.js';

const cv = await runtime;
const green = [30, 170, 56, 255];
const soil = [128, 75, 40, 255];

function picture(width, height, colorAt) {
  const rgba = new Uint8ClampedArray(4 * width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) rgba.set(colorAt(x, y), 4 * (y * width + x));
  }
  return rgba;
}

function checkPixels(result, size) {
  const {mask, outline, colors, area} = result;
  assert.ok(mask instanceof Uint8Array && outline instanceof Uint8Array);
  assert.equal(mask.length, size);
  assert.equal(outline.length, size);
  assert.ok(mask.every(v => v === 0 || v === 255));
  assert.ok(outline.every((v, i) => v === 0 || (v === 255 && mask[i] === 255)));
  assert.equal(area, mask.reduce((sum, pixel) => sum + pixel / 255, 0));
  assert.equal(area, colors.yellowGreen + colors.green + colors.blueGreen);
}

test('two separate leaves with a hole retain their shape after noise removal', t => {
  const width = 240, height = 140;
  const truth = new Uint8Array(width * height);
  const rgba = picture(width, height, (x, y) => {
    const left = ((x - 65) / 46) ** 2 + ((y - 65) / 53) ** 2 <= 1;
    const hole = (x - 65) ** 2 + (y - 65) ** 2 <= 12 ** 2;
    const right = ((x - 180) / 28) ** 2 + ((y - 86) / 37) ** 2 <= 1;
    if ((left && !hole) || right) {
      truth[y * width + x] = 1;
      return green;
    }
    if (x < 8 && y % 7 === 0 && x % 3 === 0) return green;
    if (x >= 224 && x < 227 && y >= 10 && y < 13) return green;
    return soil;
  });
  const before = rgba.slice();
  const result = segmentPlant(cv, rgba, width, height);
  assert.deepEqual(rgba, before);
  checkPixels(result, truth.length);
  const {mask, outline, touchesEdge, box} = result;
  let intersection = 0, union = 0;
  for (let i = 0; i < truth.length; i++) {
    if (mask[i] && truth[i]) intersection++;
    if (mask[i] || truth[i]) union++;
  }
  t.diagnostic('IoU ' + intersection + '/' + union + ' = ' + (intersection / union).toFixed(5));
  assert.ok(intersection / union > .995);
  assert.deepEqual(box, {x:19, y:12, width:190, height:112});
  assert.equal(touchesEdge, false);
  assert.equal(mask[86 * width + 180], 255);
  assert.equal(mask[65 * width + 65], 0);
  assert.equal(outline[65 * width + 78], 255);
  assert.equal(outline[65 * width + 80], 0);
  assert.equal(mask[11 * width + 225], 0);
});

test('gray, brown, red, yellow, blue and transparent backgrounds have no match', () => {
  const colors = [[172,172,172,255], soil, [181,22,16,255], [255,255,0,255], [45,84,204,255], [0,255,0,127]];
  const rgba = picture(120, 40, x => colors[Math.floor(x / 20)]);
  const result = segmentPlant(cv, rgba, 120, 40, 100);
  checkPixels(result, 120 * 40);
  assert.equal(result.area, 0);
  assert.equal(result.box, null);
  assert.equal(result.touchesEdge, false);
});

test('raising sensitivity adds pale and shaded greens without dropping vivid leaves', () => {
  const shades = [green, [60,50,20,255], [164,211,164,255], [200,224,200,255], [16,34,10,255]];
  const rgba = picture(100, 30, x => shades[Math.floor(x / 20)]);
  const low = segmentPlant(cv, rgba, 100, 30, 0);
  const mid = segmentPlant(cv, rgba, 100, 30);
  const high = segmentPlant(cv, rgba, 100, 30, 100);
  assert.equal(low.area, 600);
  assert.equal(mid.area, 1200);
  assert.equal(high.area, 2400);
  assert.equal(high.mask[30], 0);
  assert.ok(low.mask.every((v, i) => v <= mid.mask[i] && mid.mask[i] <= high.mask[i]));
});

test('hue bins count actual pixels and a frame-filling mask includes its inner contour', () => {
  const shades = [[142,210,11,255], green, [0,210,125,255]];
  const rgba = picture(90, 20, x => shades[Math.floor(x / 30)]);
  const result = segmentPlant(cv, rgba, 90, 20);
  checkPixels(result, 90 * 20);
  assert.deepEqual(result.colors, {yellowGreen:600, green:600, blueGreen:600});
  assert.deepEqual(result.box, {x:0, y:0, width:90, height:20});
  assert.equal(result.touchesEdge, true);
  assert.equal(result.outline.filter(Boolean).length, 2 * (90 + 20) - 4);
  // The returned arrays must survive reuse of the Wasm heap on later runs.
  segmentPlant(cv, picture(90, 20, () => soil), 90, 20);
  assert.ok(result.mask.every(v => v === 255));
});

test('invalid sizes, mismatched buffers and invalid sensitivities fail before allocation', () => {
  for (const [width, height] of [[0,12], [13,-1], [4.5,7], [1281,1], [1,1281]]) {
    assert.throws(() => segmentPlant(cv, new Uint8ClampedArray(4), width, height), RangeError);
  }
  const rgba = new Uint8ClampedArray(4);
  assert.throws(() => segmentPlant(cv, rgba, 2, 1), TypeError);
  for (const sensitivity of [-1,101,NaN]) {
    assert.throws(() => segmentPlant(cv, rgba, 1, 1, sensitivity), RangeError);
  }
  assert.equal(segmentPlant(cv, rgba, 1, 1).area, 0);
});

test('a failed conversion releases every allocated OpenCV matrix', () => {
  const seen = new Set();
  const interrupted = Object.create(cv);
  interrupted.cvtColor = (src, dst, code) => {
    seen.add(src);
    seen.add(dst);
    if (code === cv.COLOR_RGB2HSV) throw new Error('interrupted');
    cv.cvtColor(src, dst, code);
  };
  assert.throws(() => segmentPlant(interrupted, picture(12, 8, () => green), 12, 8), /interrupted/);
  assert.equal(seen.size, 3);
  for (const mat of seen) assert.ok(mat.isDeleted());
});
