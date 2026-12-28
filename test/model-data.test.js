import assert from 'node:assert/strict';
import test from 'node:test';
import '../public/dataset-core.js';
import '../public/model-core.js';
import '../public/model-data.js';

const {candidates,serialize}=globalThis.FloraModelData;
const {train,predict}=globalThis.FloraModel;
const cohort={species:'Lactuca sativa',part:'shoot'};

function fixture(){
 const plants=Array.from({length:7},(_,i)=>({
  id:'private-pot-'+i,name:'private-name',species:i===6?'Raphanus sativus':cohort.species,planted:'2026-01-01'
 }));
 const data={plants,links:[],weights:[]},scans=new Map();
 function add(id,plant,day,areaCm2=12){
  const link={plantId:plants[plant].id,date:'2026-01-'+day,scanId:id,view:'top',height:false};
  data.links.push(link);
  const scan={id,type:id%2?'Lokal':'Pl@ntNet',pic:'private-image',segment:{
   touchesEdge:false,measurement:{method:'manual',cm:5,widthCm:4,lengthCm:5,areaCm2}
  }};
  scans.set(id,scan);
  return {scan,link};
 }
 for(let i=0;i<5;i++){
  const {link}=add(i,i,'10',10+i);
  data.weights.push({id:'private-weight-'+i,plantId:link.plantId,date:link.date,time:'09:00',
   grams:7+i,part:'shoot',harvest:false,note:'private-note',topId:i,sideId:null});
 }
 const rows=FloraDataset.rows(data,scans),report=train(rows,cohort);
 assert.equal(report.status,'ready');
 return {data,scans,rows,report,add};
}

test('prediction candidates are new plants with usable top views and unweighed observation days',()=>{
 const {data,scans,report,add}=fixture();
 add(10,0,'11'); // same plant as one of the training rows, on a new day
 add(11,6,'11'); // different species
 add(12,5,'12',11);
 add(13,5,'13').link.view='side';
 add(14,5,'14').scan.segment.touchesEdge=true;
 add(15,5,'15').scan.segment.measurement=null;
 add(16,5,'16').scan.type='Contoh';
 add(17,5,'17');
 scans.delete(17);
 const {link}=add(18,5,'18');
 data.weights.push({...data.weights[0],id:'unpaired',plantId:link.plantId,date:link.date,topId:null});
 add(19,5,'19',13);
 const state={data,scans};
 const selected=candidates(state,report);
 assert.deepEqual(selected.map(c=>[c.plant.id,c.link.scanId,c.scan.id,c.area]),
  [['private-pot-5',19,19,13],['private-pot-5',12,12,11]]);
 assert.deepEqual(candidates(state,{...report,status:'weak'}),[]);
});

test('portable JSON preserves parameters, diagnostics and prediction limits without raw observations',()=>{
 const {report}=fixture();
 const json=serialize(report),saved=JSON.parse(json);
 const expected={format:'flora-linear-weight',version:1,feature:'area_cm2',target:'weight_g',
  preprocessing:'identity',validation:'leave-one-plant-out',status:'ready',count:5,plants:5,
  model:report.model,metrics:report.metrics,baseline:report.baseline};
 for(const [key,value] of Object.entries(expected))assert.deepEqual(saved[key],value,key);
 assert.doesNotMatch(json,/private-|plant_id|weight_id|scan_id|"points"|"row"|"pic"|2026-01-10/);
 assert.equal(predict(saved,11.75),predict(report,11.75));
 assert.equal(predict(saved,15),null);
});

test('incomplete, weak and simulated reports are not exportable even with numeric fits',()=>{
 const {rows,report}=fixture();
 assert.equal(serialize(train(rows.slice(0,4),cohort)),null);
 assert.equal(serialize({...report,status:'weak'}),null);
 const simulated=structuredClone(rows);
 for(const row of simulated)delete row.features.top_source;
 const demo=train(simulated,cohort);
 assert.equal(demo.status,'ready');
 assert.equal(serialize(demo),null);
 report.points.at(-1).row.features.top_source='Contoh';
 assert.equal(serialize(report),null);
});
