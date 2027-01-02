import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Each image has 10 px/cm and a 100 px tall green rectangle. Its pixel width
// therefore equals its area in cm². Only the first six labels follow y = 2x + 7.
async function seed(page){
 await page.evaluate(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=250;
  canvas.height=200;
  const ctx=canvas.getContext('2d');
  const date='2025-05-12',plants=[],links=[],scans=[],weights=[];
  const species='Lactuca sativa';
  function addPlant(id,latin=species){
   plants.push({id,name:'Pot rahasia',species:latin,planted:'2025-05-01',location:'Lokasi rahasia',
    medium:'Tanah',waterEvery:2,feedEvery:7});
  }
  function addPhoto(scanId,plantId,width,view='top'){
   const plant=plants.find(p=>p.id===plantId);
   ctx.fillStyle='white';
   ctx.fillRect(0,0,250,200);
   ctx.fillStyle='#249440';
   ctx.fillRect(20,50,width,100);
   const area=width*100;
   links.push({scanId,plantId,date,view,height:false});
   scans.push({id:scanId,type:'Lokal',saved:true,pic:canvas.toDataURL('image/jpeg'),
    green:(100*area/(250*200)).toFixed(1),results:[{name:'Tanaman',latin:plant.species}],
    segment:{width:250,height:200,sensitivity:50,area,touchesEdge:false,box:{x:20,y:50,width,height:100},
     colors:{yellowGreen:0,green:area,blueGreen:0},measurement:{method:'manual',cm:5,
      points:[{x:10,y:10},{x:60,y:10}],widthCm:width/10,lengthCm:10,areaCm2:width,field:{view}}}});
  }
  function weigh(plantId,topId,grams){
   weights.push({id:'label-private-'+topId,plantId,date,time:'08:00',grams,part:'shoot',
    harvest:false,note:'Catatan rahasia',topId,sideId:null});
  }
  for(let i=0;i<6;i++){
   const plantId='private-pot-'+i,area=100+i*20;
   addPlant(plantId);
   addPhoto(101+i,plantId,area);
   weigh(plantId,101+i,2*area+7);
  }
  addPlant('private-new');
  addPhoto(107,'private-new',155);
  addPlant('private-other','Spinacia oleracea');
  addPhoto(108,'private-other',150);
  weigh('private-other',108,900);
  // Neither an unused scan of a training plant nor a side view is a new top photo.
  addPhoto(109,'private-pot-0',145);
  addPhoto(110,'private-new',135,'side');
  FloraHistory.write(scans);
  FloraGardenStore.read();
  FloraGardenStore.write({version:1,plants,links,care:[],weights});
 });
}

async function fits(page){
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),
  'Halaman estimasi berat melebar melebihi layar');
}

export async function testModel(page,offline){
 const stored=()=>page.evaluate(()=>[localStorage.getItem('flora-v1'),localStorage.getItem('flora-garden-v1')]);
 const empty=await stored();
 await page.evaluate(()=>location.hash='#tools');
 await page.click('#tools a[href="#dataset"]');
 await page.click('#datasetModel');
 await page.waitForSelector('#modelEmpty');
 await fits(page);
 await page.click('#modelDemo');
 await page.waitForSelector('#exitModelDemo');
 assert.equal(await page.locator('#modelPlot button[data-sample]').count(),8);
 const first=await page.textContent('#modelReading');
 await page.selectOption('#modelSeries','baseline');
 assert.notEqual(await page.textContent('#modelReading'),first);
 await page.locator('#modelPlot button[data-sample]').last().focus();
 assert.match(await page.textContent('#modelReading'),/Selada H/);
 await page.click('#modelDetails summary');
 await page.waitForSelector('#modelTable table');
 assert.equal(await page.locator('#modelTable tbody tr').count(),8);
 assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#modelPlot .dsXTicks span')].every(s=>s.offsetHeight<24)));
 assert.equal(await page.isVisible('#modelExport'),false);
 await fits(page);
 await page.click('#exitModelDemo');
 await page.waitForSelector('#modelEmpty');
 assert.deepEqual(await stored(),empty);
 await seed(page);
 const original=await stored();
 await page.reload();
 await page.selectOption('#modelSpecies','Lactuca sativa');
 await page.selectOption('#modelPart','shoot');
 await page.click('#modelTrain');
 await page.waitForSelector('#modelResult');
 await page.waitForSelector('[data-metric="mae"]');
 await fits(page);
 const scans=await page.locator('#modelScan option').evaluateAll(items=>
  items.filter(o=>!o.disabled&&/^\d+$/.test(o.value)).map(o=>o.value));
 assert.deepEqual(scans,['107']);
 await page.selectOption('#modelScan','107');
 assert.equal(Number((await page.inputValue('#modelArea')).replace(',','.')),155);
 await page.click('#modelPredict');
 assert.match(await page.textContent('#modelEstimate'),/\b317([,.]0+)?\s*g\b/);
 await page.fill('#modelArea','150,5');
 await page.click('#modelPredict');
 assert.match(await page.textContent('#modelEstimate'),/\b308([,.]0+)?\s*g\b/);
 const size=page.viewportSize();
 await page.setViewportSize({...size,width:320});
 await fits(page);
 await page.setViewportSize(size);
 await page.fill('#modelArea','201');
 await page.click('#modelPredict');
 await page.waitForSelector('#modelError');
 assert.doesNotMatch(await page.locator('#modelEstimate:visible').allTextContents().then(values=>values.join(' ')),/\b308\b/);

 const downloading=page.waitForEvent('download');
 await page.click('#modelExport');
 const raw=await readFile(await (await downloading).path(),'utf8');
 assert.doesNotMatch(raw,/private-|rahasia|data:image|base64|Spinacia|2025-05-12/i);
 const {model,metrics}=JSON.parse(raw.replace(/^\uFEFF/,''));
 assert.equal(model.species,'Lactuca sativa');
 assert.equal(model.part,'shoot');
 for(const [key,value] of Object.entries({minArea:100,maxArea:200,intercept:7,slope:2})){
  assert.ok(Math.abs(model[key]-value)<1e-8,key);
 }
 for(const [key,value] of Object.entries({mae:0,rmse:0,r2:1})){
  assert.ok(Number.isFinite(metrics[key])&&Math.abs(metrics[key]-value)<1e-8,key);
 }
 await page.selectOption('#modelSpecies','Spinacia oleracea');
 assert.equal(await page.isDisabled('#modelTrain'),true);
 for(const selector of ['#modelResult','#modelPredict','#modelExport'])assert.equal(await page.isVisible(selector),false);
 await page.selectOption('#modelSpecies','Lactuca sativa');
 await page.selectOption('#modelPart','whole');
 assert.equal(await page.isDisabled('#modelTrain'),true);
 await page.click('#modelBack');
 await page.waitForSelector('#datasetModel');
 assert.deepEqual(await stored(),original);
 // A result uses the linked garden day, excluding every date of the pictured plant.
 async function openScan(plantId,scanId){
  await page.click('nav a[href="#garden"]');
  await page.click('#gardenCards button[data-plant="'+plantId+'"]');
  await page.click('#gardenPhotos button[data-scan="'+scanId+'"]');
  await page.click('#openGardenScan');
  await page.waitForSelector('#scanEstimate');
  await fits(page);
 }
 const scanStatus=()=>page.getAttribute('#scanEstimate','data-status');
 await openScan('private-new',107);
 assert.equal(await scanStatus(),'estimate');
 assert.equal(await page.textContent('#scanWeightOutput'),'317 g');
 await page.selectOption('#scanWeightPart','whole');
 assert.equal(await scanStatus(),'insufficient');
 assert.equal(await page.isVisible('#scanWeightOutput'),false);
 assert.equal(await page.isVisible('#scanEstimate a[href="#model"]'),true);
 await page.selectOption('#scanWeightPart','shoot');
 assert.equal(await page.textContent('#scanWeightOutput'),'317 g');
 await openScan('private-pot-0',101);
 assert.equal(await scanStatus(),'actual');
 assert.equal(await page.textContent('#scanWeightOutput'),'207 g');
 await openScan('private-new',110);
 assert.equal(await scanStatus(),'side');
 assert.equal(await page.isVisible('#scanWeightOutput'),false);
 await page.evaluate(()=>location.hash='#tools');
 await page.click('#tools a[href="#dataset"]');
 await page.waitForSelector('#datasetModel');
 assert.deepEqual(await stored(),original);
 // A negative relationship should show diagnostics but no predictor or download.
 await page.evaluate(()=>{
  const data=FloraGardenStore.read().data;
  data.weights.forEach(w=>w.grams=1000-w.grams);
  FloraGardenStore.write(data);
 });
 await page.click('#datasetModel');
 await page.click('#modelTrain');
 await page.waitForSelector('#modelResult .modelWarning');
 assert.equal(await page.isVisible('#modelPredict'),false);
 assert.equal(await page.isVisible('#modelExport'),false);
 assert.equal(await page.isVisible('#modelPlot'),true);
 console.log('Model berat '+(offline?'HTML luring':'server lokal')+' lulus untuk isolasi, evaluasi, prediksi dan ekspor.');
}
