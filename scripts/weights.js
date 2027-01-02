import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Synthetic photos only. Deliberately give both plants the same species and name.
async function seed(page){
 return page.evaluate(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=240;
  canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';
  ctx.fillRect(0,0,240,160);
  ctx.fillStyle='#249440';
  ctx.fillRect(80,40,120,80);
  const plant=id=>({id,name:'Pot rahasia',species:'Lactuca sativa',planted:'2025-05-01',
   location:'Lokasi rahasia',medium:'Tanah',waterEvery:2,feedEvery:7});
  const link=(scanId,plantId,day,view,height=false)=>({scanId,plantId,date:'2025-05-'+day,view,height});
  const links=[link(11,'A',11,'top'),link(12,'A',12,'top'),link(13,'A',12,'side',true),
   link(14,'B',12,'top'),link(15,'B',12,'side',true),link(16,'A',12,'side'),link(17,'A',11,'side',true)];
  const scans=links.map(({scanId:id,view})=>{
   const measurement={method:'manual',cm:5,points:[{x:10,y:10},{x:60,y:10}],widthCm:12,
    lengthCm:8,areaCm2:96,field:{view},validation:{axis:'width',actualCm:11}};
   if(view==='side')measurement.ruler={distanceCm:10,points:[{x:95,y:30},{x:95,y:130}]};
   return {id,type:'Lokal',saved:true,pic:canvas.toDataURL('image/jpeg'),green:'25.0',
    results:[{name:'Selada',latin:'Lactuca sativa'}],segment:{width:240,height:160,
     sensitivity:50,area:9600,touchesEdge:false,box:{x:80,y:40,width:120,height:80},
     colors:{yellowGreen:0,green:9600,blueGreen:0},measurement}};
  });
  FloraHistory.write(scans);
  FloraGardenStore.read();
  FloraGardenStore.write({version:1,plants:[plant('A'),plant('B')],links,care:[]});
  return localStorage.getItem('flora-v1');
 });
}

async function fits(page){
 assert.ok(await page.evaluate(()=>{
  const modal=document.querySelector('dialog[open]');
  return document.documentElement.scrollWidth<=innerWidth&&(!modal||modal.scrollWidth<=modal.clientWidth);
 }),'Formulir berat atau laporan dataset melebar melebihi layar');
}
async function download(page,selector){
 const event=page.waitForEvent('download');
 await page.click(selector);
 return readFile(await (await event).path(),'utf8');
}

export async function testWeights(page,offline){
 const initialScans=await seed(page);
 const garden=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('flora-garden-v1')));
 const weights=async()=>(await garden()).weights||[];
 const profile=()=>page.click('#gardenCards button[data-plant="A"]');
 const done=async(selector='#weightSubmit')=>{
  await page.click(selector);
  await page.waitForSelector('dialog',{state:'hidden'});
 };
 const options=selector=>page.locator(selector+' option').evaluateAll(items=>
  items.filter(o=>o.value&&!o.disabled).map(o=>o.value));
 await page.reload();
 await page.evaluate(()=>location.hash='#tools');
 await page.click('#tools a[href="#dataset"]');
 await page.waitForSelector('#datasetStart');
 assert.equal(await page.isEnabled('#datasetCsv'),false);
 const beforeDemo=await garden();
 await page.click('#datasetDemo');
 await page.waitForSelector('#dsPlot [data-point]');
 assert.equal(await page.locator('#datasetRows button[data-weight]').count(),10);
 assert.equal(await page.locator('#datasetCsv').count(),0);
 assert.equal(await page.locator('#dsPlot [data-point]').count(),8);
 await page.selectOption('#dsFeature','height_cm');
 assert.equal(await page.locator('#dsPlot [data-point]').count(),5);
 await page.locator('#dsPlot [data-point]').last().focus();
 assert.match(await page.textContent('#dsReading'),/cm · .* g/);
 await fits(page);
 await page.click('#exitDatasetDemo');
 await page.waitForSelector('#datasetStart');
 assert.deepEqual(await garden(),beforeDemo);
 await page.click('#datasetStart');
 await profile();
 await page.click('#weightAdd');
 await page.fill('#weightDate','2025-05-08');
 await page.fill('#weightGrams','0');
 if(await page.isEnabled('#weightSubmit'))await page.click('#weightSubmit');
 assert.ok(await page.isVisible('#weightGrams'));
 assert.equal((await weights()).length,0);
 await page.fill('#weightGrams','56,75');
 await page.uncheck('#weightHarvest');
 await fits(page);
 await done();
 const [pending]=await weights();
 assert.equal(pending.grams,56.75);
 assert.equal(pending.topId,null);
 assert.equal(pending.sideId,null);

 await page.click('#weightAdd');
 await page.fill('#weightDate','2025-05-12');
 assert.deepEqual(await options('#weightTop'),['12']);
 await page.selectOption('#weightTop','12');
 assert.deepEqual(await options('#weightSide'),['13']);
 await page.selectOption('#weightSide','13');
 await page.fill('#weightDate','2025-05-11');
 assert.deepEqual(await options('#weightTop'),['11']);
 assert.notEqual(await page.inputValue('#weightSide'),'13','Changing the day must invalidate the old side view');
 await page.fill('#weightDate','2025-05-12');
 await page.selectOption('#weightTop','12');
 await page.selectOption('#weightSide','13');
 await page.fill('#weightTime','07:45');
 await page.fill('#weightGrams','124,5');
 await page.selectOption('#weightPart','shoot');
 await page.check('#weightHarvest');
 await page.fill('#weightNote','Catatan rahasia');
 await fits(page);
 await done();
 const harvest=(await weights()).find(w=>w.harvest);
 assert.ok(harvest?.id);
 assert.deepEqual(harvest,{id:harvest.id,plantId:'A',date:'2025-05-12',time:'07:45',grams:124.5,
  part:'shoot',harvest:true,note:'Catatan rahasia',topId:12,sideId:13});
 const edit=()=>page.click('#weightRows button[data-weight="'+harvest.id+'"]');
 await page.reload();
 await edit();
 assert.equal(await page.inputValue('#weightSide'),'13');
 assert.equal(await page.isChecked('#weightHarvest'),true);
 await page.fill('#weightGrams','125.25');
 await done();
 const records=await weights();
 assert.equal(records.length,2);
 assert.deepEqual(records.find(w=>w.id===harvest.id),{...harvest,grams:125.25});

 await page.click('#plantDataset');
 await page.waitForSelector('#datasetView');
 await page.waitForSelector('#datasetRows button[data-weight="'+harvest.id+'"]');
 await fits(page);
 await page.selectOption('#dsStatus','pending');
 assert.equal(await page.locator('#datasetRows button[data-weight]').count(),1);
 assert.equal(await page.isEnabled('#datasetCsv'),false);
 await page.selectOption('#dsStage','final');
 await page.click('#dsReset');
 assert.equal(await page.locator('#datasetRows button[data-weight]').count(),2);
 await page.selectOption('#dsPart','shoot');
 await page.selectOption('#dsSpecies','Lactuca sativa');
 await page.selectOption('#dsFeature','height_cm');
 assert.match(await page.textContent('#dsReading'),/10 cm · 125,25 g/);
 const csv=await download(page,'#datasetCsv');
 assert.equal(csv.charCodeAt(0),0xfeff);
 assert.doesNotMatch(csv,/rahasia|data:image|base64|56\.75/i);
 const lines=csv.trim().split(/\r?\n/);
 assert.equal(lines.length,2,'Exactly one linked weight must be exported');
 // The fixture contains no embedded commas or quotes.
 const fields=line=>line.split(',').map(value=>value.replace(/^"|"$/g,''));
 const headers=fields(lines[0]),values=fields(lines[1]);
 assert.equal(headers.length,values.length);
 const row=Object.fromEntries(headers.map((k,i)=>[k,values[i]]));
 assert.equal(row.weight_id,harvest.id);
 assert.equal(row.plant_id,'A');
 assert.equal(row.date,'2025-05-12');
 assert.equal(row.part,'shoot');
 assert.match(row.harvest,/^(1|true)$/i);
 for(const [key,value] of Object.entries({top_scan_id:12,side_scan_id:13,age_days:11,
  width_cm:12,length_cm:8,height_cm:10,area_cm2:96,weight_g:125.25})){
  assert.equal(Number(row[key]),value,key);
 }
 // Pair the earlier weighing and export only the filtered harvest.
 const pendingSelector='#datasetRows [data-weight="'+pending.id+'"]';
 await page.click(pendingSelector);
 await page.fill('#weightDate','2025-05-11');
 await page.selectOption('#weightTop','11');
 await done();
 assert.equal(await page.inputValue('#dsFeature'),'height_cm');
 assert.equal(await page.inputValue('#dsSpecies'),'Lactuca sativa');
 assert.equal(await page.locator('#datasetRows .ready').count(),2);
 await page.selectOption('#dsStage','final');
 assert.equal(await download(page,'#datasetCsv'),csv);
 await page.selectOption('#dsStage','');
 await page.click(pendingSelector);
 await page.fill('#weightDate','2025-05-08');
 await done();
 await page.click('#datasetBack');
 await page.click('nav a[href="#garden"]');
 await page.selectOption('#gardenFilter','harvest');
 assert.deepEqual(await page.locator('#gardenCards [data-plant]').evaluateAll(items=>items.map(x=>x.dataset.plant)),['A']);
 await page.selectOption('#gardenFilter','due');
 assert.deepEqual(await page.locator('#gardenCards [data-plant]').evaluateAll(items=>items.map(x=>x.dataset.plant)),['B']);
 await page.selectOption('#gardenFilter','');
 const backup=JSON.parse(await download(page,'#gardenExport'));
 assert.deepEqual(backup.weights.map(w=>w.id).sort(),records.map(w=>w.id).sort());
 for(const w of backup.weights)assert.deepEqual(w,records.find(r=>r.id===w.id));
 await page.evaluate(()=>location.hash='#dataset');
 await page.waitForSelector('#datasetView');
 await page.click('#datasetBack');
 await page.click('nav a[href="#garden"]');
 await profile();
 await edit();
 await page.click('#weightRemove');
 await done('#confirmWeightRemove');
 assert.deepEqual(await weights(),[pending]);
 assert.equal(await page.locator('.weightHarvestFlag').count(),0);
 await page.click('#gardenBack');
 await page.setInputFiles('#gardenFile',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await done('#acceptGarden');
 assert.equal((await weights()).length,2);
 await profile();
 await page.click('#gardenPhotos [data-scan="12"]');
 await page.click('#unlinkPhoto');
 await done('#confirmUnlink');
 const detached=(await weights()).find(w=>w.harvest);
 assert.deepEqual(detached,{...harvest,grams:125.25,topId:null,sideId:null});
 await page.click('#plantDataset');
 await page.waitForSelector('#datasetRows .unpaired');
 assert.equal(await page.isEnabled('#datasetCsv'),false);
 await page.click('#datasetRows [data-weight="'+pending.id+'"]');
 await page.fill('#weightGrams','57');
 await done();
 assert.equal((await weights()).find(w=>w.id===pending.id).grams,57);
 await page.waitForSelector('#datasetRows .unpaired');
 await page.click(pendingSelector);
 await page.fill('#weightGrams','0,0000000000000015');
 await done();
 await page.click(pendingSelector);
 assert.equal(await page.inputValue('#weightGrams'),'0,0000000000000015');
 await page.fill('#weightNote','Angka tetap sama');
 await done();
 assert.equal((await weights()).find(w=>w.id===pending.id).grams,1.5e-15);
 await page.click('#datasetBack');
 await page.click('nav a[href="#garden"]');
 await profile();
 await page.click('#weightAdd');
 assert.equal(await page.inputValue('#weightDate'),'2025-05-11');
 await page.fill('#weightGrams','100');
 await done();
 await page.click('#weightAdd');
 assert.equal(await page.inputValue('#weightDate'),'2025-05-10');
 await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>localStorage.getItem('flora-v1')),initialScans);
 console.log('Bobot dan panen '+(offline?'HTML luring':'server lokal')+' lulus untuk pasangan foto, label, CSV dan cadangan.');
}
