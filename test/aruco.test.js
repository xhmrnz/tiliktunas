import test from 'node:test';
import assert from 'node:assert/strict';
import runtime from '@techstark/opencv-js';
import '../public/aruco.js';

const cv = await runtime;
const width = 420, height = 220, side = 120;

function photo(...markers) {
  const rgba = new Uint8ClampedArray(4 * width * height).fill(255);
  const dictionary = cv.getPredefinedDictionary(cv.DICT_4X4_50);
  const marker = new cv.Mat();
  try {
    for (const {id = 0, x = 40, y = 50, clockwise = false} of markers) {
      cv.generateImageMarker(dictionary, id, side, marker, 1);
      const pixels = marker.data;
      for (let row = 0; row < side; row++) {
        for (let col = 0; col < side; col++) {
          const offset = 4 * ((y + row) * width + x + col);
          const source = clockwise ? (side - 1 - col) * side + row : row * side + col;
          rgba.fill(pixels[source], offset, offset + 3);
        }
      }
    }
  } finally {
    marker.delete();
    dictionary.delete();
  }
  return rgba;
}

function checkCorners(marker, expected) {
  assert.equal(marker.status, 'found');
  assert.equal(marker.corners.length, 4);
  for (const [i, {x, y}] of marker.corners.entries()) {
    const [u, v] = expected[i];
    assert.ok(Math.hypot(x - u, y - v) < .25, 'Corner ' + i + ' is in edge coordinates');
  }
}

test('ID 0 reports the black square in image coordinates without mutating the source', () => {
  const rgba = photo({id:0}, {id:1, x:250});
  const original = rgba.slice();
  checkCorners(detectFloraMarker(cv, rgba, width, height), [[40,50],[160,50],[160,170],[40,170]]);
  assert.deepEqual(rgba, original);
});

test('rotation preserves the canonical marker axes', () => {
  const rgba = photo({clockwise:true});
  checkCorners(detectFloraMarker(cv, rgba, width, height), [[160,50],[160,170],[40,170],[40,50]]);
});

test('blank frames, invisible markers and other IDs leave the scale unset', () => {
  const invisible = photo({});
  for (let i = 3; i < invisible.length; i += 4) invisible[i] = 0;
  for (const rgba of [photo(), invisible, photo({id:1})]) {
    assert.deepEqual(detectFloraMarker(cv, rgba, width, height), {status:'missing'});
  }
});

test('two distinct ID 0 instances are ambiguous', () => {
  assert.deepEqual(detectFloraMarker(cv, photo({}, {x:250}), width, height), {status:'multiple'});
});

test('an unavailable or failing detector keeps manual calibration available', () => {
  const rgba = photo({});
  assert.deepEqual(detectFloraMarker({}, rgba, width, height), {status:'unsupported'});
  const failing = Object.create(cv);
  const allocated = [];
  failing.cvtColor = (src, gray) => {
    allocated.push(src, gray);
    throw Error('OpenCV interrupted');
  };
  assert.deepEqual(detectFloraMarker(failing, rgba, width, height), {status:'unsupported'});
  assert.equal(allocated.length, 2);
  assert.ok(allocated.every(mat => mat.isDeleted()));
});
