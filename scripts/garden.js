import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Synthetic top views. Estimated widths differ from their physical checks.
async function seed(page){
 return page.evaluate(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=240;
  canvas.height=160;
  const ctx=canvas.getContext('2d');
  function scan(day,widthCm){
   const width=widthCm*10,area=width*80;
   ctx.fillStyle='white';
   ctx.fillRect(0,0,240,160);
   ctx.fillStyle='#249440';
   ctx.fillRect(80,40,width,80);
   return {id:Date.UTC(2025,4,day,6),type:'Lokal',saved:true,green:(100*area/(240*160)).toFixed(1),
    pic:canvas.toDataURL('image/jpeg'),results:[{name:'Selada',latin:'Lactuca sativa'}],
    segment:{width:240,height:160,sensitivity:50,area,touchesEdge:false,
     box:{x:80,y:40,width,height:80},colors:{yellowGreen:0,green:area,blueGreen:0},
     measurement:{method:'manual',cm:5,points:[{x:10,y:10},{x:60,y:10}],widthCm,lengthCm:8,
      areaCm2:widthCm*8,validation:{axis:'width',actualCm:widthCm-1},field:{view:'top'}}}};
  }
  return FloraHistory.write([scan(7,12),scan(11,14),{...scan(9,13),type:'Contoh',index:1,pic:''}]);
 });
}

async function fits(page){
 assert.ok(await page.evaluate(()=>{
  const modal=document.querySelector('dialog[open]');
  return document.documentElement.scrollWidth<=innerWidth&&(!modal||modal.scrollWidth<=modal.clientWidth);
 }),'Kebun atau formulir melebar melebihi layar');
}

export async function testGarden(page,offline){
 const scans=await seed(page);
 const [recent,sample,older]=scans;
 const garden=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('flora-garden-v1')));
 const cards=page.locator('#gardenCards button[data-plant]');
 const photos=page.locator('#gardenPhotos [data-scan]');
 const log=page.locator('#careRows [data-care]');
 const submit=async selector=>{
  await page.click(selector);
  await page.waitForSelector('dialog',{state:'hidden'});
 };
 async function add(name){
  await page.click('#gardenAdd');
  await page.fill('#plantName',name);
  await page.fill('#plantSpecies','Lactuca sativa');
  await page.fill('#plantDate','2025-05-01');
  await page.fill('#plantLocation','Teras');
  await page.fill('#plantMedium','Tanah');
  await page.fill('#waterEvery','2');
  await page.fill('#feedEvery','14');
  await fits(page);
  await submit('#plantSubmit');
  await page.waitForSelector('#gardenDetail');
  return (await garden()).plants.find(p=>p.name===name).id;
 }
 async function care(type,note){
  await page.click('#careAdd');
  await page.selectOption('#careType',type);
  await page.fill('#careDate','2025-05-12');
  await page.fill('#careNote',note);
  await fits(page);
  await submit('#careSubmit');
 }
 async function link(scan,date){
  await page.click('#gardenLink');
  await page.waitForSelector('#linkScan');
  const options=await page.locator('#linkScan option').evaluateAll(items=>items.map(item=>Number(item.value)));
  assert.ok(!options.includes(sample.id));
  for(const linked of (await garden()).links)assert.ok(!options.includes(linked.scanId));
  await page.selectOption('#linkScan',String(scan.id));
  await page.fill('#linkDate',date);
  await page.selectOption('#linkView','top');
  await fits(page);
  await submit('#linkSubmit');
 }
 async function chart(){
  await page.waitForSelector('#growth svg');
  assert.equal(await photos.count(),2);
  assert.equal(await page.locator('#growth .growthDot').count(),2);
  assert.match(await page.textContent('#growthLatest'),/14(?:,0+)?\s*cm/);
  assert.match(await page.textContent('#growthDaily'),/0,5/);
  await fits(page);
 }
 await page.reload();
 await page.click('nav a[href="#garden"]');
 await page.click('#gardenDemo');
 await page.waitForSelector('#growthMetric');
 assert.equal(await page.locator('#growth .growthDot').count(),6);
 await page.selectOption('#growthMetric','area');
 assert.match(await page.textContent('#growthLatest'),/cm²/);
 await page.locator('#growth [role=slider]').press('Home');
 assert.equal(await page.locator('#growth [role=slider]').getAttribute('aria-valuenow'),'1');
 await fits(page);
 await page.click('#gardenBack');
 assert.equal(await garden(),null);
 const a=await add('Pot A');
 await page.click('#plantEdit');
 await page.fill('#plantName','Selada A');
 await submit('#plantSubmit');
 assert.equal((await garden()).plants.find(p=>p.id===a).name,'Selada A');
 await care('water','Disiram pagi');
 await link(recent,'2025-05-11');
 await link(older,'2025-05-07');
 await chart();
 await page.click('#gardenBack');
 await page.reload();
 await cards.filter({hasText:'Selada A'}).click();
 await chart();
 await page.click('#gardenPhotos [data-scan="'+older.id+'"]');
 await page.click('#unlinkPhoto');
 await submit('#confirmUnlink');
 assert.equal(await photos.count(),1);
 await page.click('#gardenBack');
 const b=await add('Selada B');
 assert.notEqual(a,b);
 assert.equal(await log.count(),0);
 assert.equal(await photos.count(),0);
 await link(older,'2025-05-07');
 await care('feed','Pupuk cair');
 assert.equal(await log.count(),1);
 await page.click('#gardenBack');
 assert.equal(await cards.count(),2);
 await fits(page);
 const event=page.waitForEvent('download');
 await page.click('#gardenExport');
 const backup=JSON.parse(await readFile(await (await event).path(),'utf8'));
 assert.deepEqual(backup,await garden());
 assert.doesNotMatch(JSON.stringify(backup),/data:image|base64/);
 await cards.filter({hasText:'Selada A'}).click();
 assert.equal(await log.count(),1);
 assert.equal(await photos.count(),1);
 await page.click('#plantDelete');
 await submit('#confirmPlantDelete');
 assert.equal(await cards.count(),1);
 const remaining=await garden();
 assert.deepEqual(remaining.plants.map(p=>p.id),[b]);
 assert.deepEqual(remaining.care.map(c=>[c.plantId,c.type,c.note]),[[b,'feed','Pupuk cair']]);
 assert.deepEqual(remaining.links.map(l=>[l.plantId,l.scanId]),[[b,older.id]]);
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('flora-v1'))),scans);
 await page.setInputFiles('#gardenFile',{name:'kebun.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await submit('#acceptGarden');
 assert.equal(await cards.count(),2);
 assert.equal((await garden()).links.length,2);
 await page.fill('#gardenSearch','selada a');
 assert.equal(await cards.count(),1);
 await cards.first().click();
 await log.first().click();
 await page.fill('#careNote','Diperiksa lagi');
 await submit('#careSubmit');
 assert.match(await log.first().textContent(),/Diperiksa lagi/);
 await log.first().click();
 await page.click('#careRemove');
 await submit('#confirmCareRemove');
 assert.equal(await log.count(),0);
 // A new scan is linked only after confirmation, to the profile that started it.
 await page.click('#nextGardenScan');
 await page.setInputFiles('#file',{name:'uji.jpg',mimeType:'image/jpeg',buffer:Buffer.from(recent.pic.split(',')[1],'base64')});
 await page.click('#local');
 await page.click('#gardenEntry');
 await page.waitForSelector('#linkScan');
 assert.equal((await garden()).links.length,2);
 const newId=Number(await page.inputValue('#linkScan'));
 await submit('#linkSubmit');
 assert.equal((await garden()).links.find(l=>l.scanId===newId).plantId,a);
 assert.equal(await photos.count(),2);
 assert.equal(await page.locator('#growth .growthDot').count(),1);
 if(!offline){
  const other=await page.context().newPage();
  await other.goto(page.url());
  await page.click('#plantEdit');
  await other.click('#careAdd');
  await other.fill('#careNote','Disiram dari tab lain');
  await other.click('#careSubmit');
  await page.waitForSelector('dialog',{state:'hidden'});
  await log.first().waitFor();
  assert.match(await log.first().textContent(),/Disiram dari tab lain/);
  await other.close();
 }
 console.log('Kebun '+(offline?'HTML luring':'server lokal')+' lulus untuk profil, perawatan, galeri, grafik dan cadangan.');
}
