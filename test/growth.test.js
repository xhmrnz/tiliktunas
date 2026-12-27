import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/growth.js';
const {series}=globalThis.FloraGrowth;
function photo(date,widthCm,view='top',height=false){
 const measurement={widthCm,lengthCm:14,areaCm2:135.7,ruler:{distanceCm:21},method:'aruco'};
 return {entry:{type:'Lokal',segment:{measurement,touchesEdge:false}},link:{date,view,height}};
}

test('top views produce separate diameter and projection series, sorted without modifying input',()=>{
 const source=[photo('2026-01-04',15),photo('2025-12-31',12),photo('2026-01-03',16,'side',true)];
 const snapshot=structuredClone(source);
 assert.deepEqual(series(source,'width').map(d=>[d.date,d.value]),[['2025-12-31',12],['2026-01-04',15]]);
 assert.deepEqual(series(source,'length').map(d=>d.value),[14,14]);
 assert.deepEqual(series(source,'area').map(d=>d.value),[135.7,135.7]);
 assert.deepEqual(source,snapshot);
});

test('height is an explicitly tagged side view measured with the interactive ruler',()=>{
 const date='2026-05-01';
 const missing=photo(date,11,'side',true);
 delete missing.entry.segment.measurement.ruler;
 const untagged=[photo(date,13,'top',true),photo(date,42,'side'),photo(date,24,'other',true),missing];
 assert.deepEqual(series(untagged,'height'),[]);
 const real=photo(date,16,'side',true);
 real.entry.type='Pl@ntNet';
 assert.deepEqual(series([...untagged,real],'height'),[{date,value:21,count:1,methods:['aruco'],edge:false}]);
});

test('repeated dates use the mean with edge and mixed calibration information preserved',()=>{
 const date='2024-02-29';
 const a=photo(date,10),b=photo(date,11),c=photo(date,15);
 b.entry.segment.touchesEdge=true;
 c.entry.segment.measurement.method='manual';
 assert.deepEqual(series([a,b,c],'width'),[{date,value:12,count:3,methods:['aruco','manual'],edge:true}]);
 const large=photo(date,Number.MAX_VALUE);
 assert.equal(series([large,large],'width')[0].value,Number.MAX_VALUE);
});

test('empty and invalid observations never become plotted zeros or borrowed dimensions',()=>{
 const sample=photo('2026-09-01',34);
 sample.entry.type='Contoh';
 const source=[sample,{entry:{},link:{}},photo('2026-02-29',22),photo('2026-01-10',7,'other'),
  ...[0,-1,NaN,Infinity,'12',null].map(n=>photo('2026-01-01',n))];
 assert.deepEqual(series(source,'width'),[]);
 assert.deepEqual(series([],'height'),[]);
 assert.deepEqual(series([photo('2026-01-01',14)],'diameter'),[]);
});

const {pace}=globalThis.FloraGrowth;
function observed(values,days=values.map((_,i)=>i+1)){
 return series(values.map((n,i)=>photo(new Date(Date.UTC(2024,1,27+days[i])).toISOString().slice(0,10),n)),'width');
}

test('pace compares overlapping regressions over actual calendar days, including leap day',()=>{
 const data=observed([10,18,14,16,16],[0,1,4,6,11]);
 const original=structuredClone(data);
 const result=pace(data);
 assert.equal(result.state,'slow');
 assert.ok(Math.abs(result.previous-6/13)<1e-12);
 assert.ok(Math.abs(result.current-3/13)<1e-12);
 assert.deepEqual(data,original);
 assert.deepEqual(pace(observed([10,11,14,16,21],[0,1,4,6,11])),{state:'steady',previous:1,current:1});
});

test('a slowdown includes the exact 25% boundary and a flat rate, while decline is distinct',()=>{
 const result=last=>pace(observed([10,14,18,21,last]));
 assert.deepEqual(result(24),{state:'slow',previous:4,current:3});
 assert.equal(result(24.001).state,'steady');
 assert.equal(result(28).state,'steady');
 assert.equal(result(18).state,'slow');
 assert.deepEqual(result(16),{state:'decline',previous:4,current:-1});
 assert.equal(pace(observed([18,18,18,17,16])).state,'baseline');
 assert.equal(pace(observed([21,20,18,17,16])).state,'baseline');
});

test('daily means count once, and only the newest five distinct dates influence pace',()=>{
 assert.deepEqual(pace([]),{state:'insufficient',missing:5});
 const data=observed([2,10,14,16,20,21,24],[0,1,2,3,3,4,5]);
 data[0].methods=['manual'];
 data[0].edge=true;
 assert.equal(data[3].count,2);
 assert.deepEqual(pace(data),{state:'slow',previous:4,current:3});
 assert.deepEqual(pace(data.slice(2)),{state:'insufficient',missing:1});
});

test('incompatible calibration, missing methods and crop edges withhold the comparison',()=>{
 const data=observed([10,14,18,21,24]);
 for(const methods of [undefined,[],['manual'],['manual','aruco'],['unknown']]){
  const changed=structuredClone(data);
  changed[3].methods=methods;
  assert.deepEqual(pace(changed),{state:'quality',reason:'method'});
 }
 data.forEach(day=>day.methods=['manual']);
 assert.equal(pace(data).state,'slow');
 data[0].edge=true;
 assert.deepEqual(pace(data),{state:'quality',reason:'edge'});
});

test('invalid dates, repeated dates and nonfinite inputs or rates never produce slowdown warnings',()=>{
 const data=observed([10,14,18,21,24]);
 for(const change of [{value:NaN},{value:Infinity},{value:0},{value:-1},{date:'2024-02-30'},
  {date:data[0].date},{date:data[2].date},{date:'invalid'}]){
  const edited=structuredClone(data);
  Object.assign(edited[1],change);
  assert.deepEqual(pace(edited),{state:'quality',reason:'invalid'});
 }
 data[2].value=Number.MAX_VALUE;
 assert.deepEqual(pace(data),{state:'quality',reason:'invalid'});
});
