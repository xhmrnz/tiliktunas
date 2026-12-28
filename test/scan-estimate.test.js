import assert from 'node:assert/strict';
import test from 'node:test';
import '../public/dataset-core.js';
import '../public/model-core.js';
import '../public/scan-estimate.js';

const {fit,inspect}=globalThis.FloraScanEstimate;
function fixture(){
 const plants=Array.from({length:6},(_,i)=>({id:'pot'+i,species:'Lactuca sativa',planted:'2026-04-01'}));
 const scans=new Map(),data={plants,links:[],weights:[]};
 function add(plantId,id,date,area,grams){
  data.links.push({plantId,date,scanId:id,view:'top',height:false});
  const entry={id,pic:'local-photo-'+id,type:id%2?'Lokal':'Pl@ntNet',segment:{touchesEdge:false,
   measurement:{method:'aruco',cm:5,widthCm:14,lengthCm:16,areaCm2:area}}};
  scans.set(id,entry);
  if(grams)data.weights.push({id:'w'+id,plantId,date,grams,time:'',part:'shoot',topId:id,sideId:null});
  return entry;
 }
 for(let i=1;i<=5;i++)add(plants[i].id,i,'2026-04-12',100+i*10,2*(100+i*10)+7);
 // An earlier weighing of the query plant would drastically skew the model.
 add('pot0',6,'2026-04-10',115,900);
 const entry=add('pot0',0,'2026-04-13',125);
 return {data,scans,entry,plant:plants[0],read:part=>inspect(data,scans,entry,part)};
}

test('scan estimates hold out all dates of the query plant and never write to the garden',()=>{
 const {data,scans,read}=fixture();
 const before=structuredClone({data,scans});
 const result=read();
 assert.equal(result.status,'estimate');
 assert.equal(result.grams,257);
 assert.equal(result.part,'shoot');
 assert.equal(result.report.plants,5);
 assert.ok(result.report.points.every(p=>p.row.features.plant_id!=='pot0'));
 assert.equal(read('whole').status,'insufficient');
 assert.deepEqual({data,scans},before);
 data.weights[0].part='whole';
 assert.equal(read('shoot').report.plants,4);
 assert.equal(read('shoot').status,'insufficient');
 for(const w of data.weights)w.part='whole';
 assert.equal(read().part,'whole');
 assert.equal(read().grams,257);
});

test('the same day and plant take precedence only for the weighed part',()=>{
 const {data,scans,entry,read}=fixture();
 const w={id:'today',date:'2026-04-13',plantId:'pot0',time:'',grams:293.5,part:'whole',topId:null,sideId:null};
 data.weights.push(w);
 assert.equal(read().status,'actual');
 assert.equal(read().grams,293.5);
 assert.equal(read('shoot').status,'estimate');
 assert.equal(read('shoot').grams,257);
 w.topId=entry.id;
 assert.equal(inspect(data,scans,entry,'whole').grams,293.5);
 w.part='shoot';
 assert.equal(read('shoot').status,'actual');
});

test('scan gates reject unlinked, orphaned, side, edge, missing, stale and uncalibrated results',()=>{
 const cases=[
  ['unlinked',({data})=>data.links.pop()],
  ['missing',({data})=>data.plants.shift()],
  ['side',({data})=>data.links.at(-1).view='side'],
  ['species',({plant})=>plant.species=' '],
  ['edge',({entry})=>entry.segment.touchesEdge=true],
  ['uncalibrated',({entry})=>entry.segment.measurement.cm=0],
  ['missing',({scans})=>scans.delete(0)],
  ['missing',({entry,scans})=>scans.set(0,{...entry,pic:'replacement'})],
  ['missing',({entry})=>entry.type='Contoh'],
  ['harvested',({data})=>data.weights.at(-1).harvest=true]
 ];
 for(const [expected,change] of cases){
  const f=fixture();
  change(f);
  assert.deepEqual(f.read(),{status:expected});
 }
});

test('personal source, cross-validation and trained range gates apply to automatic estimates',()=>{
 const {data,scans,entry,plant,read}=fixture();
 const rows=FloraDataset.rows(data,scans);
 delete rows[0].features.top_source;
 assert.equal(fit(rows,plant,'shoot').status,'insufficient');
 entry.segment.measurement.areaCm2=151;
 assert.equal(read().status,'range');
 assert.equal(read().grams,undefined);
 entry.segment.measurement.areaCm2=150;
 assert.equal(read().grams,307);
 for(const w of data.weights)w.grams=1000-w.grams;
 assert.equal(read().status,'weak');
 assert.equal(read().grams,undefined);
});
