import assert from 'node:assert/strict';
import test from 'node:test';
import '../public/dataset-core.js';

const {rows,csv}=globalThis.FloraDataset;

function fixture(){
 const plant={id:'p1',name:'private-name',species:'Lactuca sativa',medium:'Cocopeat',
  planted:'2024-02-28',location:'private-location'};
 const weight={id:'w1',plantId:'p1',date:'2024-03-01',time:'11:34',grams:98.25,part:'shoot',
  harvest:true,note:'private-note',topId:0,sideId:21};
 const top={id:0,type:'Lokal',pic:'private-thumbnail',green:'12.5',segment:{
  area:500,colors:{yellowGreen:100,green:375,blueGreen:25},touchesEdge:false,
  measurement:{method:'aruco',cm:5,widthCm:20,lengthCm:18,areaCm2:259.125,
   field:{plantId:'private-label',distanceCm:45,light:'natural'},validation:{axis:'width',actualCm:9999},
   ruler:{distanceCm:33}}
 }};
 const side={id:21,type:'Pl@ntNet',pic:'private-thumbnail',segment:{
  touchesEdge:false,measurement:{method:'manual',cm:8,ruler:{distanceCm:15.2}}
 }};
 const links=[
  {plantId:'p1',scanId:0,date:weight.date,view:'top',height:false},
  {plantId:'p1',scanId:21,date:weight.date,view:'side',height:true}
 ];
 const data={plants:[plant],links,weights:[weight]};
 const scans=new Map([[top.id,top],[side.id,side]]);
 return {data,plant,weight,top,side,links,scans};
}

test('paired features use segmented green area, date of observation, explicit scan IDs and confirmed side height',()=>{
 const {data,scans,weight,plant}=fixture();
 const before=structuredClone({data,scans});
 const [row]=rows(data,scans);
 assert.equal(row.status,'ready');
 assert.equal(row.weight,weight);
 assert.equal(row.plant,plant);
 assert.deepEqual(row.features,{
  dataset_version:1,plant_id:'p1',weight_id:'w1',date:'2024-03-01',time_local:'11:34',
  species:'Lactuca sativa',medium:'Cocopeat',age_days:2,top_scan_id:0,top_source:'Lokal',
  top_method:'aruco',top_reference_cm:5,side_scan_id:21,side_source:'Pl@ntNet',
  side_method:'manual',side_reference_cm:8,width_cm:20,length_cm:18,area_cm2:259.125,height_cm:15.2,
  yellow_green_pct:20,green_pct:75,blue_green_pct:5,light:'natural',camera_distance_cm:45,
  part:'shoot',harvest:1,weight_g:98.25
 });
 assert.deepEqual({data,scans},before);
});

test('absence of a side measurement leaves height blank even when top has a ruler',()=>{
 const {data,scans,weight,top}=fixture();
 Object.assign(weight,{time:'',sideId:null,harvest:false});
 delete top.segment.measurement.field;
 const [row]=rows(data,scans);
 assert.equal(row.status,'ready');
 for(const key of ['side_scan_id','side_source','side_method','side_reference_cm','height_cm','light','camera_distance_cm','time_local']){
  assert.equal(row.features[key],null);
 }
 assert.equal(row.features.harvest,0);
 assert.ok(csv([row]).includes('aruco,5,,,,,20,18,259.125,,20,75,5,,,shoot,0,98.25'));
 delete data.weights;
 assert.deepEqual(rows(data,scans),[]);
});

test('rows do not infer a different photo, borrow a plant ID or reuse a label after final harvest',()=>{
 const {data,scans,weight,plant,links,top}=fixture();
 data.plants.push({...plant,id:'p2'});
 data.weights.push(
  {...weight,id:'young',date:plant.planted,topId:7,sideId:null,harvest:false,grams:5},
  {...weight,id:'wrong-day',date:'2024-02-29',harvest:false},
  {...weight,id:'wrong-plant',plantId:'p2',harvest:false},
  {...weight,id:'not-paired',plantId:'p2',date:'2024-03-02',topId:null,sideId:null,harvest:false},
  {...weight,id:'too-late',date:'2024-03-03',topId:9,sideId:null,harvest:false}
 );
 for(const [scanId,date] of [[7,plant.planted],[8,weight.date],[9,'2024-03-03']]){
  links.push({...links[0],scanId,date});
  scans.set(scanId,{...top,id:scanId});
 }
 const all=rows(data,scans);
 assert.deepEqual(all.map(r=>r.status),['mismatch','unpaired','ready','mismatch','mismatch','ready']);
 assert.equal(all.at(-1).features.age_days,0);
 assert.equal(all.filter(r=>r.features?.weight_g===weight.grams).length,1);
 assert.equal(csv(all).split('\r\n').length,4);
 assert.doesNotMatch(csv(all),/too-late|wrong-|not-paired/);
});

test('bad links, missing photos, demo records and invalid measurements are visible but ineligible',()=>{
 const cases=[
  ['missing',f=>f.scans.delete(0)],['missing',f=>f.scans.delete(21)],
  ['missing',f=>f.links.pop()],['missing',f=>f.top.pic=''],
  ['mismatch',f=>f.top.type='Contoh'],['mismatch',f=>delete f.top.type],
  ['mismatch',f=>f.side.type='Contoh'],['mismatch',f=>f.side.id=8],
  ['mismatch',f=>f.links[0].view='other'],['mismatch',f=>f.links[1].height=false],
  ['mismatch',f=>f.links[1].date='2024-03-02'],['mismatch',f=>f.links[0].plantId='p2'],
  ['mismatch',f=>f.weight.date='2020-01-01'],['mismatch',f=>f.weight.grams=NaN],
  ['uncalibrated',f=>delete f.top.segment],['uncalibrated',f=>delete f.side.segment.measurement.ruler],
  ['uncalibrated',f=>f.top.segment.measurement.cm=0],['uncalibrated',f=>f.top.segment.measurement.areaCm2=Infinity],
  ['uncalibrated',f=>f.top.segment.measurement.method='unknown'],
  ['edge',f=>f.side.segment.touchesEdge=true],['edge',f=>f.top.segment.touchesEdge=true]
 ];
 for(const [status,mutate] of cases){
  const f=fixture();
  mutate(f);
  const list=rows(f.data,f.scans);
  assert.equal(list[0].status,status,String(mutate));
  assert.equal(list[0].features,null);
  assert.equal(csv(list),csv([]));
 }
});

test('dataset CSV is versioned and allowlisted, with quoted labels and protection against spreadsheet formulas',()=>{
 const {data,scans,plant}=fixture();
 const list=rows(data,scans);
 const output=csv(list);
 assert.ok(output.startsWith('\uFEFFdataset_version,plant_id,weight_id,date,'));
 const [header,line,end]=output.slice(1).split('\r\n');
 assert.deepEqual(header.split(','),Object.keys(list[0].features));
 assert.equal(line.split(',').length,header.split(',').length);
 assert.equal(end,'');
 assert.doesNotMatch(output,/private|9999|undefined|null/);
 plant.medium='Peat, "A"';
 for(const value of ['=1+1',' @A2','\u200b+2','-3','\r\n=5','＝1']){
  plant.species=value;
  const encoded=csv(rows(data,scans)).split('\r\n')[1];
  assert.ok(encoded.split(',')[5].startsWith("'"));
  assert.ok(encoded.includes('"Peat, ""A"""'));
 }
 plant.medium='https://private.test/image';
 plant.species='data:image/jpeg;base64,private';
 assert.doesNotMatch(csv(rows(data,scans)),/private|data:image|https:|base64/);
});
