import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/garden-store.js';

const garden=globalThis.FloraGardenStore;
const empty={version:1,plants:[],care:[],links:[]};
const a={id:'642db7c2-bab0-44ae-921b-9fa83c7f7384',name:'Selada',species:'Lactuca sativa',
 planted:'2024-02-29',location:'Teras',medium:'Tanah',waterEvery:1,feedEvery:14};
const b={...a,id:'pot-02',location:'Kebun',medium:'',waterEvery:365,feedEvery:0};
const water={id:'log-1',plantId:a.id,date:a.planted,type:'water',note:'150 ml'};
const feed={id:'log-2',plantId:b.id,date:'2024-04-01',type:'feed',note:''};
const side={scanId:0,plantId:a.id,date:'2024-03-01',view:'side',height:true};
const top={scanId:8640000000000000,plantId:b.id,date:b.planted,view:'top',height:false};
const sample={version:1,plants:[a,b],care:[water,feed],links:[side,top]};
const json=JSON.stringify(sample);
function setup(t,raw=null){
 const storage={
  raw,
  getItem(k){assert.equal(k,'flora-garden-v1');return this.raw},
  setItem(k,text){assert.equal(k,'flora-garden-v1');this.raw=text}
 };
 const saved=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
 t.after(()=>{
  if(saved)Object.defineProperty(globalThis,'localStorage',saved);
  else delete globalThis.localStorage;
 });
 return storage;
}

test('two plants with the same name retain independent logs and photo references',t=>{
 const state=setup(t);
 assert.equal(garden.key,'flora-garden-v1');
 assert.deepEqual(garden.read(),{data:empty,raw:null,issue:null});
 const input={...sample,plants:[{...a,name:' Selada ',photo:'private'},b],care:[{...water,note:' 150 ml  '},feed],
  links:[{...side,pic:'private',widthCm:100},top],records:['private']};
 const data=garden.write(input);
 assert.deepEqual(data,sample);
 assert.deepEqual(JSON.parse(state.raw),sample);
 assert.deepEqual(garden.read().data,sample);
 assert.deepEqual(JSON.parse(garden.exportJSON(input)),sample);
 assert.deepEqual(garden.write({...sample,plants:[a],care:[water],links:[side]}).care,[water]);
 assert.equal(garden.read().data.plants.length,1);
});

test('garden rejects broken references and duplicate identities without partial writes',t=>{
 const state=setup(t,json);
 garden.read();
 for(const data of [
  null,[],{version:1,records:[]},{...empty,version:2},{...empty,links:null},
  {...sample,plants:[a]},{...sample,plants:[a,b,a]},{...sample,care:[water,water]},
  {...sample,links:[side,{...top,scanId:side.scanId}]},
  {...sample,care:[{...water,plantId:'missing'}]},{...sample,links:[{...side,plantId:'missing'}]},
  {...sample,plants:[null]},{...sample,care:[null]},{...sample,links:[null]}
 ]){
  assert.throws(()=>garden.write(data));
  assert.throws(()=>garden.merge(empty,JSON.stringify(data)));
  assert.equal(state.raw,json);
 }
});

test('garden enforces calendar dates, text bounds, intervals, viewpoints and care types',()=>{
 const plant=p=>({...empty,plants:[{...a,...p}]});
 const care=c=>({...sample,care:[{...water,...c}]});
 const link=l=>({...sample,links:[{...side,...l}]});
 for(const data of [
  plant({planted:'1900-01-01',species:'',name:'🌱'.repeat(60),medium:'A'.repeat(80),location:''}),
  plant({planted:'9999-12-31'}),care({note:'A'.repeat(180)}),link({view:'other',height:false})
 ])assert.doesNotThrow(()=>garden.exportJSON(data));
 for(const data of [
  plant({id:'id with spaces'}),plant({name:' '}),plant({name:'A'.repeat(61)}),plant({medium:'A'.repeat(81)}),
  plant({location:'\n'}),plant({species:'<script>'}),plant({species:22}),plant({species:'A'.repeat(81)}),
  plant({planted:'1899-12-31'}),plant({planted:'1900-02-29'}),plant({planted:'2026-01-33'}),
  plant({planted:'2026-3-02'}),plant({planted:'2025-11-31'}),plant({planted:'bad'}),
  plant({waterEvery:366}),plant({waterEvery:-1}),plant({feedEvery:1.5}),plant({feedEvery:'1'}),
  care({id:''}),care({type:'other'}),care({note:'a\nb'}),care({note:'A'.repeat(181)}),
  care({date:'2024-02-28'}),link({date:'2023-01-01'}),link({view:'top'}),link({view:'front',height:false}),
  link({height:1}),link({scanId:-1}),link({scanId:8640000000000001}),link({scanId:.5}),link({scanId:'123'})
 ])assert.throws(()=>garden.exportJSON(data));
});

test('garden import adds only missing keys, preserves local edits and can run twice',t=>{
 const local={version:1,plants:[{...a,name:'Salad'}],care:[{...water,note:'Baru'}],links:[{...side,height:false}]};
 const before=JSON.stringify(local),state=setup(t,before);
 const merged=garden.merge(garden.read().data,json);
 assert.deepEqual(merged.added,{plants:1,care:1,links:1});
 assert.equal(merged.skipped,3);
 assert.deepEqual(merged.data,{version:1,plants:[local.plants[0],b],care:[local.care[0],feed],links:[local.links[0],top]});
 assert.equal(state.raw,before);
 const data=garden.write(merged.data);
 assert.deepEqual(garden.merge(data,json),{data,added:{plants:0,care:0,links:0},skipped:6});
 // Imported care predates the local planting date, even though the backup is valid.
 assert.throws(()=>garden.merge({...empty,plants:[{...a,planted:'2024-04-01'}]},json),/tanggal tanam/);
 assert.throws(()=>garden.merge(data,'{'),/JSON/);
 assert.deepEqual(garden.read().data,data);
});

test('garden refuses stale, unreadable or damaged snapshots and quota failures',t=>{
 const state=setup(t,json);
 garden.read();
 state.raw=JSON.stringify(empty);
 assert.throws(()=>garden.write(sample),/tab lain/);
 assert.equal(state.raw,JSON.stringify(empty));
 for(const raw of ['','{','null','{}',JSON.stringify({...sample,plants:[]})]){
  state.raw=raw;
  assert.deepEqual(garden.read(),{raw,data:empty,issue:'damaged'});
  assert.throws(()=>garden.write(empty));
  assert.equal(state.raw,raw);
 }
 state.raw=json;
 garden.read();
 state.setItem=()=>{throw new DOMException('','QuotaExceededError')};
 assert.throws(()=>garden.write(empty),/penuh/);
 state.getItem=()=>{throw Error('blocked')};
 assert.throws(()=>garden.write(empty),/diblokir/);
 assert.deepEqual(garden.read(),{data:empty,issue:'blocked',raw:null});
 assert.throws(()=>garden.write(empty),/diblokir/);
 assert.equal(state.raw,json);
});

test('garden checks the 4 MiB limit in UTF-8 bytes before parsing and after merging',()=>{
 assert.equal(garden.maxBytes,4*1024*1024);
 assert.throws(()=>garden.merge(empty,'é'.repeat(garden.maxBytes/2+1)),/4 MiB/);
 const batch=prefix=>({...empty,plants:[a],care:Array.from({length:3000},(_,i)=>({
  ...water,id:prefix+i,note:'🌱'.repeat(180)
 }))});
 const left=batch('a'),right=batch('b');
 assert.throws(()=>garden.merge(left,garden.exportJSON(right)),/4 MiB/);
 assert.throws(()=>garden.exportJSON({...left,care:[...left.care,...right.care]}),/4 MiB/);
});

const overhead={...side,view:'top',height:false,scanId:73};
const weighed={id:'w1',plantId:a.id,date:side.date,time:'09:17',grams:35.25,part:'shoot',harvest:false,
 note:'Setelah ditiriskan',topId:overhead.scanId,sideId:side.scanId};
const final={...weighed,id:'w2',date:'2024-03-08',time:'',grams:52,part:'whole',harvest:true,topId:null,sideId:null};
const labeled={...sample,links:[...sample.links,overhead],weights:[weighed,final]};

test('garden weights retain gram precision and scan ID zero across legacy edits, backup and intentional removal',t=>{
 const state=setup(t,json);
 assert.deepEqual(garden.read().data,sample);
 const result=garden.write({...labeled,weights:[{...weighed,note:' Setelah ditiriskan ',pic:'private',mass:55},final]});
 assert.deepEqual(result,labeled);
 assert.deepEqual(JSON.parse(garden.exportJSON(result)),labeled);
 assert.deepEqual(garden.read().data,labeled);
 result.weights[0].grams=99;
 const {weights,...legacy}=labeled;
 assert.deepEqual(garden.write(legacy),labeled);
 assert.deepEqual(garden.write({...legacy,care:[]}).weights,weights);
 assert.throws(()=>garden.write(sample),/foto atas/);
 assert.deepEqual(JSON.parse(state.raw).weights,weights);
 assert.deepEqual(garden.write({...legacy,weights:[]}),legacy);
 assert.deepEqual(JSON.parse(state.raw),legacy);
 const zero={...overhead,scanId:0};
 const reading={...weighed,topId:0,sideId:null,part:'other',grams:1000000,time:'23:59',note:'🌱'.repeat(180)};
 assert.deepEqual(garden.write({...sample,links:[zero],weights:[reading]}).weights,[reading]);
});

test('weights reject malformed fields, markup and invalid photo pairs without partial writes',t=>{
 const state=setup(t,json);
 garden.read();
 const weight=patch=>({...labeled,weights:[{...weighed,...patch}]});
 const links=patch=>({...labeled,links:[{...side,...patch},overhead]});
 for(const bad of [
  {...sample,weights:null},{...sample,weights:{}},{...sample,weights:[null]},
  weight({id:''}),weight({plantId:'missing'}),weight({date:'2023-12-31',topId:null,sideId:null}),
  weight({date:'2024-02-30'}),weight({time:'24:00'}),weight({time:'9:30'}),weight({time:'12:60'}),weight({time:null}),
  weight({grams:'54.9'}),weight({grams:NaN}),weight({grams:Infinity}),weight({grams:0}),weight({grams:-1}),weight({grams:1000001}),
  weight({part:'head'}),weight({harvest:1}),weight({note:null}),weight({note:'<script>'}),weight({note:'a\nb'}),weight({note:'a'.repeat(181)}),
  weight({topId:undefined,sideId:null}),weight({topId:'73'}),weight({sideId:undefined}),weight({sideId:'0'}),
  weight({topId:null}),weight({topId:side.scanId}),weight({topId:top.scanId}),weight({sideId:overhead.scanId}),
  links({height:false}),links({plantId:b.id}),links({date:'2024-03-02'}),
  {...labeled,links:[side,{...overhead,plantId:b.id}]},{...labeled,links:[side,{...overhead,date:'2024-03-02'}]}
 ]){
  assert.throws(()=>garden.write(bad));
  assert.throws(()=>garden.merge(empty,JSON.stringify(bad)));
  assert.equal(state.raw,json);
 }
 state.raw=JSON.stringify(weight({grams:0}));
 assert.equal(garden.read().issue,'damaged');
 assert.throws(()=>garden.write(sample));
});

test('one weight per plant-day and one final harvest regardless of record order',()=>{
 const later={...final,id:'w3',date:'2024-03-09',harvest:false};
 const data=weights=>({...labeled,weights});
 for(const input of [
  [weighed,{...final,id:weighed.id}],[weighed,{...weighed,id:'repeat',time:'18:00'}],
  [final,later],[later,final],[{...later,harvest:true},final],[{...weighed,harvest:true},final]
 ])assert.throws(()=>garden.exportJSON(data(input)));
 const otherPlant={...final,id:'w4',plantId:b.id};
 const after={...water,date:'2024-04-20'};
 const ok={...data([final,otherPlant,weighed]),care:[after],links:[...labeled.links,{...overhead,scanId:74,date:after.date}]};
 assert.deepEqual(JSON.parse(garden.exportJSON(ok)),ok);
});

test('weight merges respect local IDs and reject new target collisions, changed links and harvest conflicts',t=>{
 const local={...labeled,weights:[{...weighed,grams:35}]};
 const before=JSON.stringify(local),state=setup(t,before);
 garden.read();
 const result=garden.merge(local,garden.exportJSON(labeled));
 assert.equal(result.added.weights,1);
 assert.equal(result.data.weights[0].grams,35);
 assert.deepEqual(result.data.weights[1],final);
 assert.equal(garden.merge(result.data,garden.exportJSON(labeled)).added.weights,0);
 assert.equal(garden.merge(result.data,json).added.weights,0);
 assert.deepEqual(garden.merge(empty,garden.exportJSON(labeled)).data,labeled);
 assert.throws(()=>garden.merge(local,garden.exportJSON({...labeled,weights:[{...weighed,id:'new'}]})),/sudah ditimbang/);
 const collision={...sample,links:[...sample.links,{...overhead,date:'2024-03-04'}]};
 assert.throws(()=>garden.merge(collision,garden.exportJSON(labeled)),/foto atas/);
 const earlier={...final,id:'w5',date:'2024-02-29'};
 assert.throws(()=>garden.merge(local,garden.exportJSON({...sample,weights:[earlier]})),/panen akhir/);
 assert.equal(state.raw,before);
});

test('plant harvest targets round-trip without changing the legacy garden format',t=>{
 const legacy=JSON.stringify({...sample,links:[]});
 const state=setup(t,legacy);
 assert.equal(garden.exportJSON(garden.read().data),legacy);
 for(const target of [{unit:'area',value:10000000},{unit:'shoot',value:1000000},{unit:'whole',value:123.45}]){
  const expected={...sample,plants:[{...a,target},b]};
  const data=garden.write({...sample,plants:[{...a,target:{...target,predictedDate:'ignored'}},b]});
  assert.deepEqual(data,expected);
  assert.deepEqual(garden.read().data,expected);
  assert.deepEqual(garden.merge(empty,garden.exportJSON(data)).data,expected);
 }
 assert.deepEqual(garden.write({...sample,links:[],plants:[{...a,target:null},b]}),{...sample,links:[]});
 assert.equal(state.raw,legacy);
});

test('garden merge retains local harvest targets and accepts targets on new plants only',()=>{
 const local={...a,target:{unit:'area',value:150.5}};
 const incoming={...a,target:{unit:'whole',value:115}};
 const added={...b,target:{unit:'shoot',value:87}};
 const raw=garden.exportJSON({...sample,plants:[incoming,added]});
 for(const existing of [local,a]){
  const result=garden.merge({...empty,plants:[existing]},raw);
  assert.deepEqual(result.data.plants,[existing,added]);
  assert.equal(result.added.plants,1);
  assert.deepEqual(garden.merge(result.data,json).data,result.data);
 }
});

test('invalid harvest targets fail validation on storage, export, import and recovery',t=>{
 const state=setup(t,json);
 garden.read();
 for(const target of [
  false,'area',[],{},{unit:'area'},{unit:'other',value:100},{unit:'shoot',value:'23'},
  {unit:'area',value:0},{unit:'area',value:10000001},{unit:'whole',value:1000001},
  {unit:'shoot',value:1000000.1},{unit:'whole',value:-3},{unit:'area',value:Infinity},
  {unit:'whole',value:NaN}
 ]){
  const bad={...sample,plants:[{...a,target},b]};
  assert.throws(()=>garden.write(bad),/target panen/i);
  assert.throws(()=>garden.exportJSON(bad),/target panen/i);
  assert.throws(()=>garden.merge(sample,JSON.stringify(bad)),/target panen/i);
  assert.equal(state.raw,json);
 }
 state.raw=JSON.stringify({...sample,plants:[{...a,target:{unit:'area',value:-1}},b]});
 assert.equal(garden.read().issue,'damaged');
 assert.throws(()=>garden.write(sample));
});
