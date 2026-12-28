import assert from 'node:assert/strict';
import test from 'node:test';
import '../public/model-core.js';

const {train,predict,minPlants,eligible}=globalThis.FloraModel;
const cohort={species:'Lactuca sativa',part:'shoot'};
const sample=(plant_id,area_cm2,weight_g,extra={})=>({
 status:'ready',features:{...cohort,plant_id,area_cm2,weight_g,top_source:'Lokal',...extra}
});
const series=(ys=[7,8,9,10,11])=>ys.map((y,i)=>sample('p'+i,10+i,y));
function close(a,b,tolerance=1e-10){
 assert.ok(Math.abs(a-b)<=tolerance,a+' differs from '+b);
}

test('exact line, held-out scores, full fit and closed area bounds',()=>{
 const data=series(),before=structuredClone(data);
 const report=train(data,cohort);
 assert.equal(report.status,'ready');
 assert.equal(report.plants,5);
 assert.deepEqual(report.model,{...cohort,minArea:10,maxArea:14,intercept:-3,slope:1});
 assert.deepEqual(report.metrics,{mae:0,rmse:0,r2:1});
 close(report.baseline.mae,1.5);
 close(report.baseline.rmse,Math.sqrt(3.125));
 close(report.baseline.r2,-.5625);
 assert.deepEqual(report.points.map(p=>p.baseline),[9.5,9.25,9,8.75,8.5]);
 assert.equal(predict(report,10),7);
 assert.equal(predict(report,12.5),9.5);
 assert.equal(predict(report,14),11);
 for(const value of [0,'12',null,9.999,14.001,NaN,Infinity])assert.equal(predict(report,value),null);
 assert.equal(predict(null,12),null);
 assert.deepEqual(data,before);
 assert.deepEqual(train(data,cohort),report);
});

test('all dates for a plant stay out of both fits, with pooled scores over the same observations',()=>{
 const data=[...series([10,15,12,18,22]),sample('p1',16,21),sample('p1',17,29),sample('p3',18,23)];
 const report=train(data,cohort);
 assert.equal(report.count,8);
 assert.equal(report.plants,5);
 const avg=xs=>xs.reduce((sum,n)=>sum+n,0)/xs.length;
 const all=data.map(r=>r.features);
 const globalMean=avg(all.map(f=>f.weight_g));
 const variance=avg(all.map(f=>(f.weight_g-globalMean)**2));
 // Independent reference fits use explicit filtering, including multiple days.
 for(const [i,p] of report.points.entries()){
  assert.equal(p.row,data[i]);
  const other=all.filter(f=>f.plant_id!==p.row.features.plant_id);
  const x=avg(other.map(f=>f.area_cm2)),y=avg(other.map(f=>f.weight_g));
  const slope=avg(other.map(f=>(f.area_cm2-x)*(f.weight_g-y)))/avg(other.map(f=>(f.area_cm2-x)**2));
  close(p.predicted,y+slope*(p.area-x));
  close(p.baseline,y);
 }
 for(const [key,scores] of [['predicted',report.metrics],['baseline',report.baseline]]){
  const errors=report.points.map(p=>p[key]-p.actual);
  const mse=avg(errors.map(e=>e*e));
  close(scores.mae,avg(errors.map(Math.abs)));
  close(scores.rmse,Math.sqrt(mse));
  close(scores.r2,1-mse/variance);
 }
 const changed=structuredClone(data);
 for(const r of changed)if(r.features.plant_id==='p1')r.features.weight_g*=100;
 const held=report=>report.points.filter(p=>p.row.features.plant_id==='p1').map(p=>[p.predicted,p.baseline]);
 assert.deepEqual(held(train(changed,cohort)),held(report));
});

test('a cohort needs five distinct eligible plants, independent of row count',()=>{
 assert.equal(minPlants,5);
 const data=[...series().slice(0,4),sample('p0',20,25),sample('p1',15,18)];
 const report=train(data,cohort);
 assert.deepEqual(report,{status:'insufficient',count:6,plants:4,model:null,metrics:null,baseline:null,points:[]});
 assert.equal(predict(report,12),null);
 assert.equal(train([],cohort).count,0);
});

test('species, plant part, identity, source and finite positive features must all agree',()=>{
 const good=series();
 good[0].features.top_source='Pl@ntNet';
 const base=sample('extra',17,8);
 const rejected=[null,{...base,status:'edge'},{...base,features:null},{...base,demo:true},
  {...base,plant:{id:'other'}},{...base,weight:{grams:9}},{...base,weight:{part:'whole'}},
  ...[{part:'whole'},{part:'other'},{species:''},{species:'lactuca sativa'},{plant_id:' '},
   {top_source:'Contoh'},{side_source:'Contoh'},{simulated:true},{weight_g:0},{weight_g:NaN},
   {weight_g:-1},{weight_g:1000001},{area_cm2:-2},{area_cm2:Infinity},{area_cm2:'35'}]
   .map(extra=>sample('extra',17,8,extra))];
 const report=train([...good,...rejected],cohort);
 assert.deepEqual(report,train(good,cohort));
 assert.deepEqual([...good,...rejected].filter(r=>eligible(r,cohort.species,cohort.part)),good);
 assert.equal(eligible(sample('p',5,6,{part:'other'}),cohort.species,'other'),false);
 for(const part of ['other','whole']){
  const group=good.map(({features})=>sample(features.plant_id,features.area_cm2,features.weight_g,{part}));
  assert.equal(train(group,{...cohort,part}).count,part==='whole'?5:0);
 }
 assert.equal(train([sample('p1',10,11,{species:' '})],{...cohort,species:' '}).count,0);
});

test('constant area, a single informative plant or overflow invalidates the entire evaluation',()=>{
 for(const areas of [[10,10,10,10,10],[10,10,20,10,10],[1,2,3,4,Number.MAX_VALUE]]){
  const report=train(areas.map((x,i)=>sample('p'+i,x,i+1)),cohort);
  assert.equal(report.status,'degenerate');
  assert.equal(report.model,null);
  assert.equal(report.metrics,null);
  assert.equal(report.baseline,null);
  assert.deepEqual(report.points,[]);
  assert.equal(predict(report,10),null);
 }
});

test('weak fits keep diagnostics but disable predictions, constant labels have undefined R²',()=>{
 const constant=train(series([13,13,13,13,13]),cohort);
 assert.equal(constant.metrics.r2,null);
 assert.equal(constant.baseline.r2,null);
 const decreasing=train(series([5,4,3,2,1]),cohort);
 assert.equal(decreasing.metrics.mae,0);
 assert.ok(decreasing.model.slope<0);
 const noisy=train(series([50,10,20,40,55]),cohort);
 assert.ok(noisy.model.slope>0);
 assert.ok(noisy.metrics.mae>noisy.baseline.mae);
 for(const report of [constant,decreasing,noisy]){
  assert.equal(report.status,'weak');
  assert.equal(predict(report,12),null);
 }
});

test('centering preserves linear dependence for tiny area differences on a large offset',()=>{
 const data=Array.from({length:20},(_,i)=>sample('p'+i,1e8+i/8,5+i/4));
 const report=train(data,cohort);
 assert.equal(report.status,'ready');
 close(report.model.slope,2);
 close(predict(report,1e8+1.25),7.5);
 close(report.metrics.rmse,0,1e-6);
});
