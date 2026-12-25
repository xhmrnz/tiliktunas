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
