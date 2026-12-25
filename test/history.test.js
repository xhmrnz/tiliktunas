import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/history.js';

const history=globalThis.FloraHistory;
const sample={
 id:1760000000000,results:[{name:'Selada',latin:'Lactuca sativa',family:'Asteraceae'}],
 green:'42.0',type:'Contoh',index:1,pic:'',saved:false
};
// One black pixel, no personal photo or metadata.
const pic='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD5/ooooA//2Q==';
const local={id:sample.id+1,results:[{name:'Analisis warna',latin:'Foto pribadi'}],green:'0.0',type:'Lokal',pic,saved:true};
const identified={...local,id:sample.id+2,type:'Pl@ntNet',results:[{...sample.results[0],score:0.87,id:'123'}]};

function setup(t,raw=null){
 const state={
  raw,
  getItem(key){ assert.equal(key,'flora-v1');return this.raw },
  setItem(key,next){ assert.equal(key,'flora-v1');this.raw=next }
 };
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{value:state,configurable:true});
 t.after(()=>{
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else delete globalThis.localStorage;
 });
 return state;
}

test('legacy arrays remain readable and writable, newest first',t=>{
 const state=setup(t,JSON.stringify([sample,local]));
 const result=history.read();
 assert.equal(result.issue,null);
 assert.deepEqual(result.records,[local,sample]);
 assert.equal(result.raw,state.raw);
 const rows=history.write([sample,identified,local]);
 assert.deepEqual(rows,[identified,local,sample]);
 assert.deepEqual(JSON.parse(state.raw),rows);
 assert.deepEqual(history.read().records,rows);
});

test('backup merge is idempotent and preserves existing favorites',t=>{
 const state=setup(t);
 assert.deepEqual(history.read(),{issue:null,records:[],raw:null});
 const current=[{...sample,saved:true}];
 const json=history.exportJSON([sample,identified,local]);
 assert.equal(JSON.parse(json).version,1);
 const merged=history.merge(current,json);
 assert.deepEqual(merged,{added:2,skipped:1,records:[identified,local,...current]});
 assert.deepEqual(history.merge(merged.records,json),{added:0,skipped:3,records:merged.records});
 assert.deepEqual(history.merge([],JSON.stringify([sample,sample])),{added:1,skipped:1,records:[sample]});
 assert.equal(state.raw,null);
});

test('damaged data stays intact until explicit repair',t=>{
 const state=setup(t);
 for(const raw of ['','{','{}','null',JSON.stringify([null,sample,local,sample])]){
  state.raw=raw;
  const result=history.read();
  assert.equal(result.issue,'damaged');
  assert.deepEqual(result.records,raw.startsWith('[')?[local,sample]:[]);
  assert.throws(()=>history.write([identified]));
  assert.equal(state.raw,raw);
  assert.deepEqual(history.repair(raw,result.records),result.records);
  assert.equal(history.read().issue,null);
 }
});

test('refuse stale writes and repairs if another tab has changed storage',t=>{
 const state=setup(t,'{');
 const {raw,records}=history.read();
 state.raw=JSON.stringify([sample]);
 assert.throws(()=>history.repair(raw,records));
 history.read();
 state.raw=JSON.stringify([local]);
 assert.throws(()=>history.write([sample,identified]));
 assert.deepEqual(history.read().records,[local]);
});

test('storage denial and quota errors do not lose data',t=>{
 const state=setup(t,JSON.stringify([sample]));
 history.read();
 state.setItem=()=>{throw new DOMException('','QuotaExceededError')};
 assert.throws(()=>history.write([local,sample]),/penuh/);
 assert.deepEqual(history.read().records,[sample]);
 Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('denied')},configurable:true});
 assert.deepEqual(history.read(),{records:[],raw:null,issue:'blocked'});
 assert.throws(()=>history.write([identified]),/diblokir/);
});

test('invalid imports, unsupported versions and duplicate writes are rejected atomically',t=>{
 const state=setup(t,JSON.stringify([sample]));
 history.read();
 for(const text of ['{','{}','null','{"version":1,"records":{}}','{"version":2,"records":[]}', ' '.repeat(history.maxBytes+1)]){
  assert.throws(()=>history.merge([sample],text));
 }
 assert.throws(()=>history.write([sample,sample]));
 assert.throws(()=>history.write([sample,null]));
 assert.equal(state.raw,JSON.stringify([sample]));
});

test('reject unsafe photos, malformed fields and invalid candidates',()=>{
 const oversized=Buffer.from(pic.split(',')[1],'base64');
 const frame=oversized.indexOf(Buffer.from([0xff,0xc0]));
 assert.ok(frame>0);
 oversized.writeUInt16BE(561,frame+5);
 for(const bad of [
  {...sample,id:-1},{...sample,id:'1'},{...sample,type:'unknown'},{...sample,index:3},
  {...sample,green:'101'},{...sample,green:null},{...sample,saved:'false'},{...sample,results:[]},
  {...sample,pic:'https://example.org/photo.jpg'},{...local,pic:'javascript:alert(1)'},
  {...local,pic:'data:image/svg+xml,<svg/>'},{...local,pic:'data:image/jpeg;base64,ZmFrZQ=='},
  {...local,pic:pic.slice(0,-4)},{...local,pic:'data:image/jpeg;base64,'+oversized.toString('base64')},
  ...[{latin:''},{name:'<img src=x>'},{id:'https://example.org'},{score:1.1},{score:'0.5'}]
   .map(fields=>({...identified,results:[{...identified.results[0],...fields}]}))
 ]){
  assert.throws(()=>history.merge([],JSON.stringify([sample,bad])));
 }
 const extras=JSON.stringify([{...sample,unknown:1,results:[{...sample.results[0],url:'https://example.org'}]}]);
 assert.deepEqual(history.merge([],extras).records,[sample]);
});

const segment={
 width:1280,height:720,sensitivity:55,area:1600,
 box:{x:10,y:32,width:40,height:50},
 colors:{yellowGreen:120,green:1480,blueGreen:0},touchesEdge:false
};

test('optional segment summaries round-trip with old rows and version 1 backups, excluding pixel data',t=>{
 const state=setup(t,JSON.stringify([sample]));
 const original=history.read().records;
 const rows=[{...identified,segment}, {...local,segment}, ...original];
 const withMask={...segment,mask:[0,1,0],box:{...segment.box,mask:'unused'},colors:{...segment.colors,other:7}};
 history.write([{...identified,segment:withMask},...rows.slice(1)]);
 assert.deepEqual(JSON.parse(state.raw),rows);
 assert.deepEqual(history.read().records,rows);
 const backup=history.exportJSON([{...identified,segment:withMask},...rows.slice(1)]);
 assert.deepEqual(JSON.parse(backup),{version:1,records:rows});
 assert.deepEqual(history.merge(original,backup),{records:rows,added:2,skipped:1});
 assert.deepEqual(history.merge([],JSON.stringify(rows)).records,rows);
});

test('segment accepts a single selected pixel and inclusive dimension and sensitivity limits',()=>{
 for(const size of [1,1280]){
  for(const sensitivity of [0,100]){
   const summary={
    width:size,height:size,sensitivity,area:size*size,
    box:{x:0,y:0,width:size,height:size},
    colors:{yellowGreen:0,green:0,blueGreen:size*size},touchesEdge:true
   };
   const row={...sample,segment:summary};
   assert.deepEqual(history.merge([],history.exportJSON([row])).records,[row]);
  }
 }
});

test('invalid segments reject the whole import or write without overwriting prior data',t=>{
 const state=setup(t,JSON.stringify([sample]));
 history.read();
 const changes=[
  {width:0},{height:1281},{height:2.5},{sensitivity:-1},{sensitivity:101},{sensitivity:'55'},
  {area:0},{area:1600.2},{area:2001,colors:{yellowGreen:0,green:2001,blueGreen:0}},
  {touchesEdge:0},{box:null},{colors:null},
  ...[{x:-1},{x:1241},{y:671},{width:0},{height:50.1}].map(box=>({box:{...segment.box,...box}})),
  ...[{blueGreen:1},{yellowGreen:-1,blueGreen:121},{green:1479.5,blueGreen:0.5},{green:'1480'}]
    .map(colors=>({colors:{...segment.colors,...colors}}))
 ];
 for(const bad of [null,[],{},...changes.map(fields=>({...segment,...fields}))]){
  const rows=[local,{...identified,segment:bad}];
  assert.throws(()=>history.merge([sample],JSON.stringify({version:1,records:rows})));
  assert.throws(()=>history.write(rows));
  assert.equal(state.raw,JSON.stringify([sample]));
 }
});

const manual={
 method:'manual',cm:5.5,points:[{x:0,y:5.75},{x:99.5,y:5.75}],
 widthCm:2.2111,lengthCm:2.7638,areaCm2:4.888,
 ruler:{points:[{x:0,y:0},{x:1280,y:720}],distanceCm:81.18}
};
const aruco={
 method:'aruco',cm:5,points:[{x:8,y:3},{x:40,y:3},{x:40,y:35},{x:8,y:35}],
 widthCm:6.25,lengthCm:7.8125,areaCm2:39.0625
};
const measured=(entry,measurement)=>({...entry,segment:{...segment,measurement}});

test('manual measurements and ArUco preserve only the summary in legacy arrays and backups',t=>{
 const old={...sample,segment};
 const state=setup(t,JSON.stringify([old]));
 assert.deepEqual(history.read().records,[old]);
 const rows=[measured(identified,aruco),measured(local,manual),old];
 const extras={mask:[0,1],url:'https://example.org/photo.jpg'};
 const decorated=measured(local,{
  ...manual,...extras,frame:aruco.points,points:manual.points.map(p=>({...p,...extras})),
  ruler:{...manual.ruler,...extras,points:manual.ruler.points.map(p=>({...p,...extras}))}
 });
 const input=[decorated,old,measured(identified,aruco)];
 assert.deepEqual(history.write(input),rows);
 assert.deepEqual(JSON.parse(state.raw),rows);
 assert.deepEqual(history.read().records,rows);
 const backup=history.exportJSON(input);
 assert.deepEqual(JSON.parse(backup),{version:1,records:rows});
 assert.deepEqual(history.merge([old],backup),{records:rows,added:2,skipped:1});
 assert.deepEqual(history.merge([],JSON.stringify(input)).records,rows);
});

test('calibration accepts inclusive reference limits, fractional points and perspective',()=>{
 for(const cm of [0.1,1000]){
  const row=measured(sample,{...manual,cm,points:[{x:1268,y:704},{x:1280,y:720}]});
  assert.deepEqual(history.merge([],history.exportJSON([row])).records,[row]);
 }
 const tilted=measured(identified,{...aruco,points:[
  {x:29.25,y:50.75},{x:69.75,y:47.75},{x:69.25,y:85.75},{x:22.25,y:90.5}
 ],ruler:manual.ruler});
 assert.deepEqual(history.merge([],history.exportJSON([tilted])).records,[tilted]);
});

test('invalid calibrated dimensions, references and rulers reject writes and imports atomically',t=>{
 const original=JSON.stringify([sample]);
 const state=setup(t,original);
 history.read();
 const a={x:0,y:0},b={x:120,y:0},c={x:120,y:120},d={x:0,y:120};
 const invalid=[
  null,{},[],{...manual,method:'unknown'},{...manual,method:'aruco'},
  ...[0,0.09,1000.01,'5',NaN,Infinity].map(cm=>({...manual,cm})),
  ...['widthCm','lengthCm','areaCm2'].flatMap(key=>
   [-1,0,Infinity,NaN,'1',null].map(value=>({...manual,[key]:value}))),
  ...[null,{},[a],[a,b,c],[a,null],[a,{x:'40',y:4}],[{x:-1,y:0},b],[a,{x:1280.01,y:0}],
   [a,{x:0,y:720.01}],[a,{x:19.99,y:0}]].map(points=>({...manual,points})),
  ...[[a,b,c],[a,b,c,d,a],[a,b,d,c],[a,b,c,{x:60,y:20}],[a,b,c,{x:0,y:31.99}],
   [a,b,c,c],[a,b,c,{x:0,y:721}]].map(points=>({...aruco,points})),
  ...[null,{},...[-1,0,'10',Infinity].map(distanceCm=>({points:[a,b],distanceCm})),
   ...[[a,a],[a,b,c],[a,{x:10,y:-1}]].map(points=>({points,distanceCm:1}))
  ].map(ruler=>({...manual,ruler}))
 ];
 for(const value of invalid){
  const input=[local,measured(identified,value)];
  assert.throws(()=>history.merge([sample],JSON.stringify(input)),/tidak valid/);
  assert.throws(()=>history.write(input),/tidak valid/);
  assert.equal(state.raw,original);
 }
 state.raw=JSON.stringify([sample,measured(local,{...manual,cm:0})]);
 const recovered=history.read();
 assert.equal(recovered.issue,'damaged');
 assert.deepEqual(recovered.records,[sample]);
 assert.throws(()=>history.write([sample]),/Pulihkan/);
});

test('actual reference values survive backup with older measurements and ignore extra fields',t=>{
 const old=measured(sample,aruco);
 const state=setup(t,JSON.stringify([old]));
 assert.deepEqual(history.read().records,[old]);
 for(const [axis,actualCm] of [['width',0.01],['length',10000],['ruler',81.12]]){
  const base=axis==='ruler'?manual:aruco;
  const input=measured(local,{...base,validation:{axis,actualCm,mask:[0,1],url:'https://example.org'}});
  const rows=[measured(local,{...base,validation:{axis,actualCm}}),old];
  assert.deepEqual(history.write([old,input]),rows);
  assert.deepEqual(JSON.parse(state.raw),rows);
  assert.deepEqual(history.read().records,rows);
  assert.deepEqual(history.merge([],history.exportJSON([input,old])).records,rows);
 }
});

test('invalid actual reference values and comparisons without a ruler preserve storage',t=>{
 const raw=JSON.stringify([measured(sample,manual)]);
 const state=setup(t,raw);
 history.read();
 for(const validation of [
  null,{},[],{axis:'ruler',actualCm:1},{axis:'area',actualCm:1},{axis:'width'},{actualCm:1},
  ...[0,-1,10000.01,'5',NaN,Infinity,null,true].map(actualCm=>({axis:'length',actualCm}))
 ]){
  const input=[local,measured(identified,{...aruco,validation})];
  assert.throws(()=>history.write(input),/tidak valid/);
  assert.throws(()=>history.merge([],JSON.stringify({version:1,records:input})),/tidak valid/);
  assert.equal(state.raw,raw);
 }
});

test('optional field conditions survive edits and backups without changing other measurements',t=>{
 const previous=measured(local,{...manual,validation:{axis:'ruler',actualCm:80}});
 const state=setup(t,JSON.stringify([previous]));
 const [original]=history.read().records;
 const field={plantId:'Selada 2-A.3_β',view:'side',light:'mixed',distanceCm:59.75};
 const edited=structuredClone(original);
 edited.segment.measurement.field={...field,plantId:' '+field.plantId+' ',unused:'discard'};
 const expected=measured(local,{...previous.segment.measurement,field});
 const other=measured(identified,aruco);
 const rows=history.write([edited,other]);
 assert.deepEqual(rows,[other,expected]);
 assert.deepEqual(original,previous);
 edited.segment.measurement.field.light='artificial';
 assert.deepEqual(rows,[other,expected]);
 assert.deepEqual(JSON.parse(state.raw),rows);
 assert.deepEqual(history.read().records,rows);
 const backup=history.exportJSON(rows);
 assert.deepEqual(history.merge([],backup).records,rows);
 assert.deepEqual(history.merge([previous],backup).records,[other,previous]);
 const cleared=measured(local,{...previous.segment.measurement,field:{}});
 assert.deepEqual(history.write([other,cleared]),[other,previous]);
});

test('individual field properties are optional with inclusive limits and Unicode identifiers',()=>{
 for(const field of [
  {plantId:'1'},{plantId:'𐐀'.repeat(40)},{view:'top'},{view:'side'},
  {light:'natural'},{light:'artificial'},{light:'mixed'},{distanceCm:0.1},{distanceCm:10000}
 ]){
  const row=measured(local,{...aruco,field});
  assert.deepEqual(history.merge([],history.exportJSON([row])).records,[row]);
 }
 for(const field of [{},{comment:'ignore'},{constructor:{view:'side'}}]){
  const input=measured(local,{...aruco,field});
  assert.deepEqual(history.merge([],JSON.stringify([input])).records,[measured(local,aruco)]);
 }
});

test('invalid field conditions reject the whole write or import and retain original records',t=>{
 const raw=JSON.stringify([measured(local,manual)]);
 const state=setup(t,raw);
 const {records}=history.read();
 for(const field of [
  null,[],false,'top',42,{view:'bottom'},{view:null},{light:'warm'},{light:1},
  ...[0,.09,10000.1,-1,null,'1',Infinity,NaN].map(distanceCm=>({distanceCm})),
  ...['','   ',false,1,null,'-1','+1','@name','=1','A\nB','A/B','<img>','A'.repeat(41)].map(plantId=>({plantId}))
 ]){
  const bad=measured(identified,{...aruco,field});
  assert.throws(()=>history.write([...records,bad]),/tidak valid/);
  assert.throws(()=>history.merge(records,JSON.stringify([sample,bad])),/tidak valid/);
  assert.equal(state.raw,raw);
 }
});
