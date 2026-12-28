import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/growth.js';
import '../public/forecast-core.js';

const {project}=globalThis.FloraForecast;
const today='2024-02-28';
function series(values=[10,12,14,16,18],dates=['2024-02-24','2024-02-25','2024-02-26','2024-02-27',today]){
 return values.map((value,i)=>({date:dates[i],value,methods:['manual'],edge:false}));
}

test('forecast uses five latest daily means and calendar gaps, including leap day',()=>{
 const days=['2024-02-17','2024-02-20','2024-02-23','2024-02-24',today];
 const observations=[10,16,22,24,31].map((areaCm2,i)=>({
  link:{date:days[i],view:'top'},
  entry:{type:'Lokal',segment:{measurement:{areaCm2,method:'aruco'},touchesEdge:false}}
 }));
 const duplicate=structuredClone(observations.at(-1));
 duplicate.entry.segment.measurement.areaCm2=33;
 const points=FloraGrowth.series([...observations,duplicate],'area');
 points.unshift({date:'2024-01-31',value:800,methods:['manual'],edge:true});
 const before=structuredClone(points);
 const r=project(points,{today,target:34.5});
 assert.equal(r.status,'ready');
 assert.equal(r.slope,2);
 assert.equal(r.mae,0);
 assert.equal(r.horizon,11);
 assert.equal(r.series.length,11);
 assert.deepEqual(r.latest,{date:today,value:32});
 assert.deepEqual(r.series[0],{date:'2024-02-29',value:34});
 assert.equal(r.targetDate,'2024-03-01');
 assert.equal(r.targetStatus,'within');
 assert.deepEqual(r.series.at(-1),{date:'2024-03-10',value:54});
 assert.deepEqual(points,before);
});

test('each hindcast anchors at the last training measurement, with no future leakage',()=>{
 // Day 4 forecast 14 + 2 = 16, day 5 forecast 18 + 2.6 = 20.6.
 const r=project(series([10,12,14,18,19]),{today});
 assert.equal(r.slope,2.4);
 assert.ok(Math.abs(r.mae-1.8)<1e-10);
 assert.equal(r.series[0].value,21.4);
 assert.equal(r.series.at(-1).value,28.6);
 assert.equal(r.targetStatus,'unset');
});

test('calendar projection distinguishes reached, overdue, due today, within and beyond',()=>{
 const points=series();
 for(const [target,status,date] of [
  [15,'reached',null],[18,'reached',null],[20,'overdue','2024-02-29'],
  [21,'within','2024-03-01'],[26,'within','2024-03-03'],[26.1,'beyond',null],
  [0,'unset',null],[NaN,'unset',null],['25','unset',null]
 ]){
  const r=project(points,{today:'2024-03-01',target});
  assert.equal(r.targetStatus,status,String(target));
  assert.equal(r.targetDate,date,String(target));
 }
 const stale=project(points,{today:'2024-03-03',target:24});
 assert.equal(stale.status,'stale');
 assert.deepEqual(stale.series,[]);
 assert.equal(stale.targetDate,null);
});

test('the horizon caps at fourteen days and handles year changes',()=>{
 const points=series([5,13,21,27,35],['2025-11-30','2025-12-08','2025-12-16','2025-12-22','2025-12-30']);
 const r=project(points,{today:'2025-12-30',target:50});
 assert.equal(r.horizon,14);
 assert.deepEqual(r.series.at(-1),{date:'2026-01-13',value:49});
 assert.equal(r.targetStatus,'beyond');
 assert.equal(r.targetDate,null);
});

test('insufficient dates, cut-off photos, mixed calibration and invalid values refuse projections',()=>{
 assert.equal(project(series().slice(0,3),{today}).missing,2);
 assert.equal(project([],{today}).status,'insufficient');
 assert.equal(project(series(),{today:'2024-02-31'}).status,'quality');
 for(const [change,reason] of [
  [{edge:true},'edge'],[{methods:['aruco']},'method'],[{methods:['manual','aruco']},'method'],
  [{methods:[]},'method'],[{methods:['unknown']},'method'],
  [{date:'2024-02-30'},'invalid'],[{date:'2024-02-26'},'invalid'],
  [{date:'2024-02-29'},'invalid'],[{value:Infinity},'invalid'],[{value:0},'invalid'],
  [{value:NaN},'invalid'],[{value:Number.MAX_VALUE},'invalid']
 ]){
  const points=series();
  Object.assign(points[3],change);
  const r=project(points,{today,target:20});
  assert.equal(r.status,'quality');
  assert.equal(r.reason,reason);
  assert.equal(r.targetDate,null);
  assert.deepEqual(r.series,[]);
 }
});

test('a nonpositive full or recent trend cannot yield a target date',()=>{
 for(const values of [[2,5,8,8,8],[4,6,12,10,9],[30,22,12,14,16],[8,8,8,8,8]]){
  const r=project(series(values),{today,target:35});
  assert.equal(r.status,'flat');
  assert.deepEqual(r.series,[]);
  assert.equal(r.targetDate,null);
 }
});
