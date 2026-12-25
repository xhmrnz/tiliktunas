import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/validation-core.js';

const {samples, stats, csv} = globalThis.FloraValidation;
function scan(id, measurement = {}, type = 'Lokal') {
  return {
    id, type, pic:'private-image', results:[{name:'private-name'}],
    segment:{touchesEdge:false, measurement:{
      method:'manual', cm:5, widthCm:8, lengthCm:14, areaCm2:75.25, ...measurement
    }}
  };
}
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 1e-10, v + ' ≠ ' + expected);
const checked = (axis, actualCm) => ({validation:{axis, actualCm}});

test('only personal measurements are eligible, including those awaiting a physical reading', () => {
  const measured = scan(3, {method:'aruco', ...checked('width', 10)}, 'Pl@ntNet');
  const pending = scan(1);
  measured.segment.touchesEdge = true;
  const input = [scan(2, checked('width', 5), 'Contoh'), pending, {type:'Lokal', segment:{}}, measured];
  const before = structuredClone(input);
  const rows = samples(input);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].entry, pending);
  assert.deepEqual(rows[0], {entry:pending, method:'manual', edge:false, field:{},
    axis:null, estimate:null, actual:null, error:null, abs:null, pct:null});
  assert.deepEqual(rows[1], {entry:measured, method:'aruco', edge:true, field:{},
    axis:'width', estimate:8, actual:10, error:-2, abs:2, pct:20});
  assert.deepEqual(input, before);
});

test('stats use a signed bias and absolute percentages relative to each physical reading', () => {
  const rows = samples([
    scan(1, checked('width', 10)), scan(2, checked('length', 10)), scan(3),
    scan(4, {ruler:{distanceCm:11}, ...checked('ruler', 20)})
  ]);
  assert.deepEqual(rows.map(r => r.estimate), [8, 14, null, 11]);
  const s = stats(rows);
  assert.equal(s.count, 3);
  near(s.mae, 5);
  near(s.bias, -7 / 3);
  near(s.rmse, Math.sqrt(101 / 3));
  near(s.mape, 35);
  assert.equal(s.maxAbs, 9);
  assert.deepEqual(stats(rows.slice(0, 2)), {count:2, mae:3, rmse:Math.sqrt(10), mape:30, bias:1, maxAbs:4});
});

test('missing data and zero error are distinct and input anomalies do not poison statistics', () => {
  const pending = samples([
    scan(1, checked('ruler', 9)), scan(2, checked('length', NaN)), scan(3, checked('width', 0)),
    scan(4, checked('unknown', 10)), scan(5, checked('width', Number.MIN_VALUE)),
    scan(6, {widthCm:Infinity}), scan(7, {cm:NaN}), scan(8, {areaCm2:0})
  ]);
  assert.equal(pending.length, 5);
  assert.ok(pending.every(row => row.axis === null));
  const empty = {count:0, mae:null, rmse:null, mape:null, bias:null, maxAbs:null};
  assert.deepEqual(stats(pending), empty);
  assert.deepEqual(stats([]), empty);
  const [perfect] = samples([scan(1, checked('length', 14))]);
  assert.deepEqual(stats([perfect, ...pending, {...perfect, pct:Infinity}]),
    {count:1, mae:0, bias:0, rmse:0, maxAbs:0, mape:0});
  assert.doesNotMatch(csv(pending), /NaN|Infinity|undefined|null/);
});

test('finite large measurements do not overflow intermediate squares or sums', () => {
  const [large] = samples([scan(1, {widthCm:1e307, ...checked('width', 10000)})]);
  const result = stats(Array(30).fill(large));
  assert.equal(result.rmse, 1e307);
  assert.equal(result.mae, 1e307);
  assert.equal(result.bias, 1e307);
  assert.ok(Number.isFinite(result.mape));
});

test('filtered CSV includes dimensions, capture conditions, signed error and pending blanks without photos', () => {
  const field = {plantId:'Pot-01', view:'side', light:'natural', distanceCm:25.5};
  const entry = scan(0, {field, ruler:{distanceCm:3.5}, ...checked('ruler', 5)});
  entry.segment.touchesEdge = true;
  const rows = samples([scan(55), entry, scan(1)]);
  const data = csv(rows.slice(1));
  assert.ok(data.startsWith('\uFEFFid_pemindaian,waktu_utc,'));
  assert.doesNotMatch(data, /private-|undefined|null|NaN|Infinity/);
  const [head, checkedRow, pendingRow, end] = data.split('\r\n');
  assert.equal(head.split(',').length, 19);
  assert.equal(checkedRow, '0,1970-01-01T00:00:00.000Z,Pot-01,side,natural,25.5,manual,5,1,8,14,75.25,3.5,ruler,3.5,5,-1.5,1.5,30');
  assert.equal(pendingRow, '1,1970-01-01T00:00:00.001Z,,,,,manual,5,0,8,14,75.25,,,,,,,');
  assert.equal(end, '');
  assert.equal(csv([]), head + '\r\n');
});

test('CSV escapes quotes, commas, control characters and spreadsheet formula prefixes', () => {
  const exportId = plantId => csv(samples([scan(5, {field:{plantId}})])).split('\r\n')[1];
  assert.ok(exportId('Pot "A", B').includes(',"Pot ""A"", B",'));
  for (const id of ['=1+2', '  +3', '-4', '@A1', '\t=1', '\r\n=2', '\u200B=3', '＝4']) {
    const line = exportId(id);
    assert.doesNotMatch(line, /[\r\n\t]/);
    assert.ok(line.split(',')[2].startsWith("'"));
  }
});
