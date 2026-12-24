import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/measure-core.js';

const {analyze, distance} = globalThis.FloraMeasure;
const pt = (x, y) => ({x, y});
const manual = {method:'manual', cm:5, points:[pt(10,10), pt(40,50)]};
const square = {method:'aruco', cm:5, points:[pt(20,20), pt(60,20), pt(60,60), pt(20,60)]};
const tilted = {method:'aruco', cm:6, points:[pt(20,20), pt(80,20), pt(60,60), pt(20,60)]};

function rect(mask, stride, x, y, width, height, value = 255) {
  for (let j = y; j < y + height; j++) {
    const offset = j * stride + x;
    mask.fill(value, offset, offset + width);
  }
  return mask;
}
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' ≠ ' + expected);
}
function frameNear(actual, expected) {
  assert.equal(actual.length, 4);
  actual.forEach(({x, y}, i) => {
    near(x, expected[i].x);
    near(y, expected[i].y);
  });
}

test('manual reference uses Euclidean length, excludes holes and includes separate leaves', () => {
  const mask = rect(new Uint8Array(120 * 90), 120, 10, 4, 50, 40);
  rect(mask, 120, 15, 10, 5, 6, 0);
  rect(mask, 120, 106, 12, 4, 8);
  const before = mask.slice();
  const result = analyze(mask, 120, 90, manual);
  assert.deepEqual(mask, before);
  near(result.widthCm, 10);
  near(result.lengthCm, 4);
  near(result.areaCm2, (2000 - 30 + 32) / 100);
  frameNear(result.frame, [pt(10,4), pt(110,4), pt(110,44), pt(10,44)]);
  near(distance(pt(0,0), pt(120,90), manual, 120, 90), 15);
});

test('a single selected pixel at the edge has finite area and a full pixel footprint', () => {
  const mask = new Uint8Array(80 * 80);
  mask[mask.length - 1] = 255;
  const result = analyze(mask, 80, 80, square);
  near(result.widthCm, 1/8);
  near(result.lengthCm, 1/8);
  near(result.areaCm2, 1/64);
  frameNear(result.frame, [pt(79,79), pt(80,79), pt(80,80), pt(79,80)]);
});

test('a rotated marker determines the axes of the measured frame', () => {
  const mask = rect(new Uint8Array(120 * 120), 120, 40, 40, 40, 40);
  const diamond = {...square, points:[pt(60,20), pt(100,60), pt(60,100), pt(20,60)]};
  const result = analyze(mask, 120, 120, diamond);
  near(result.areaCm2, 12.5);
  near(result.widthCm, 5);
  near(result.lengthCm, 5);
  frameNear(result.frame, diamond.points);

  const vertical = {...square, points:[pt(60,20), pt(60,60), pt(20,60), pt(20,20)]};
  const bar = analyze(rect(new Uint8Array(100 * 100), 100, 20, 20, 40, 20), 100, 100, vertical);
  near(bar.widthCm, 2.5);
  near(bar.lengthCm, 5);
  frameNear(bar.frame, [pt(60,20), pt(60,40), pt(20,40), pt(20,20)]);
});

test('perspective uses local area and scale for each part of a tilted plane', () => {
  // The same 40 image pixels span 4 cm on the far edge of this mapping,
  // and 6 cm on the other edge. The projected trapezoid has area 30 cm².
  const mask = rect(new Uint8Array(100 * 80), 100, 20, 20, 40, 40);
  const result = analyze(mask, 100, 80, tilted);
  near(result.widthCm, 6);
  near(result.lengthCm, 6);
  near(result.areaCm2, 30);
  frameNear(result.frame, tilted.points);
  near(distance(pt(20,20), pt(60,20), tilted, 100, 80), 4);
  near(distance(pt(20,60), pt(60,60), tilted, 100, 80), 6);
  near(distance(pt(20,20), pt(60,60), tilted, 100, 80), 6 * Math.SQRT2);

  // Remove a trapezoid with bases 1 and 1.2 cm and height 2.4 cm.
  rect(mask, 100, 20, 20, 10, 20, 0);
  near(analyze(mask, 100, 80, tilted).areaCm2, 27.36);

  // A known camera mapping with perspective in both coordinates.
  function image(x, y) {
    const z = 1 + .03*x - .02*y;
    return pt(200 + (80*x - 60*y)/z, 200 + (60*x + 80*y)/z);
  }
  const oblique = {...square, points:[image(0,0), image(1,0), image(1,1), image(0,1)]};
  near(distance(image(1,-1), image(-1,.5), oblique, 400, 400), 12.5);
});

test('invalid measurements and empty or malformed masks fail before reporting units', () => {
  const mask = new Uint8Array(100 * 80).fill(255);
  for (const bad of [null, {}, {...manual, method:'auto'}, {...manual, points:[]},
    {...manual, points:[pt(0,0), pt(19.9,0)]}, {...manual, points:[pt(-1,0), pt(40,0)]},
    {...manual, points:[pt(40,0), pt(100,81)]}, {...manual, points:[null, pt(30,20)]},
    {...manual, points:[pt(30,20), pt(40,NaN)]},
    ...[0, .09, 1000.1, Infinity, NaN, '5'].map(cm => ({...manual, cm}))]) {
    assert.throws(() => analyze(mask, 100, 80, bad));
    assert.throws(() => distance(pt(0,0), pt(1,1), bad, 100, 80));
  }
  assert.throws(() => distance(pt(0,0), pt(0,0), manual, 100, 80));
  assert.throws(() => distance(pt(1,1), pt(101,80), manual, 100, 80));
  assert.throws(() => analyze(mask, 99, 80, manual));
  assert.throws(() => analyze(mask, 0, 80, manual));
  assert.throws(() => analyze(new Uint16Array(mask), 100, 80, manual));
  mask[23] = 79;
  assert.throws(() => analyze(mask, 100, 80, manual));
  assert.throws(() => analyze(mask.fill(0), 100, 80, manual));
  for (const cm of [.1, 1000]) {
    const limit = {...manual, cm, points:[pt(0,0), pt(0,20)]};
    near(distance(pt(0,0), pt(0,20), limit, 100, 80), cm);
  }
});

test('reject short edges, twisted or unstable marker geometry and a horizon crossing the image', () => {
  const mask = new Uint8Array(100 * 100).fill(255);
  for (const points of [
    [pt(10,10), pt(41,10), pt(41,70), pt(10,70)],
    [pt(10,10), pt(90,90), pt(90,10), pt(10,90)],
    [pt(0,0), pt(50,0), pt(100,1), pt(50,1)],
    [pt(0,0), pt(100,0), pt(40,40), pt(0,100)],
    [pt(0,0), pt(80,0), pt(40,0), pt(0,40)]
  ]) {
    assert.throws(() => analyze(mask, 100, 100, {...square, points}));
  }
  const exact = {...square, points:[pt(0,0), pt(32,0), pt(32,32), pt(0,32)]};
  near(distance(pt(0,0), pt(32,0), exact, 100, 100), 5);
  assert.throws(() => analyze(new Uint8Array(100 * 150).fill(255), 100, 150, tilted));
  assert.throws(() => distance(pt(20,20), pt(20,60), tilted, 100, 150));
});
