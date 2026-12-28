import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const storage=page=>page.evaluate(()=>[localStorage.getItem('flora-v1'),localStorage.getItem('flora-garden-v1')]);

async function fits(page){
 assert.ok(await page.evaluate(()=>{
  const dialog=document.querySelector('dialog[open]');
  return document.documentElement.scrollWidth<=innerWidth&&dialog&&dialog.scrollWidth<=dialog.clientWidth;
 }),'Timelapse atau perbandingan foto melebar melebihi layar');
}

// Scan IDs intentionally run backwards. Only the gardener's observation dates
// determine which photo comes first. The missing ID must not create a frame.
async function seed(page){
 await page.evaluate(()=>{
  const canvas=document.createElement('canvas');
  canvas.width=160;
  canvas.height=120;
  const ctx=canvas.getContext('2d');
  const scans=[51,43,32,21,10].map((id,i)=>{
   ctx.fillStyle='white';
   ctx.fillRect(0,0,160,120);
   ctx.fillStyle='#249440';
   ctx.fillRect(40,30,50+i*10,60);
   return {id,type:'Lokal',saved:true,green:'25.0',pic:canvas.toDataURL('image/jpeg'),
    results:[{name:'Tanaman',latin:'Foto simulasi'}]};
  });
  const plant=id=>({id,name:'Pot '+id,species:'',location:'',medium:'',planted:'2025-03-01',waterEvery:0,feedEvery:0});
  const photo=(scanId,day,view,plantId='A')=>({scanId,plantId,date:'2025-03-'+day,view,height:false});
  FloraHistory.write(scans);
  FloraGardenStore.read();
  FloraGardenStore.write({version:1,plants:[plant('A'),plant('B')],care:[],links:[
   photo(43,19,'top'),photo(32,15,'side'),photo(51,12,'top'),photo(21,15,'side'),
   photo(99,22,'top'),photo(10,23,'top','B')
  ]});
 });
}

export async function testTimeline(page,offline){
 const click=id=>page.click('#'+id);
 const index=()=>page.inputValue('#timeIndex');
 const playing=()=>page.getAttribute('#timePlay','aria-pressed');
 const escape=async()=>{
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog',{state:'hidden'});
 };
 const original=await storage(page);
 await page.click('nav a[href="#garden"]');
 await click('gardenDemo');
 await page.waitForSelector('#growthPace');
 assert.equal(await page.getAttribute('#growthPace','data-state'),'slow');
 await click('openTimeline');
 await page.waitForSelector('#timeline');
 assert.equal(await page.getAttribute('#timeIndex','max'),'5');
 await fits(page);
 await page.press('#timeIndex','Home');
 await click('timeNext');
 assert.equal(await index(),'1');
 await click('timePrev');
 assert.equal(await index(),'0');
 await page.press('#timeIndex','End');
 assert.equal(await index(),'5');
 await page.press('#timeIndex','Home');
 await page.selectOption('#timeSpeed','2');
 await page.check('#timeLoop');
 await click('timePlay');
 assert.equal(await playing(),'true');
 await page.waitForFunction(()=>document.querySelector('#timeIndex').value!=='0');
 await click('timePlay');
 assert.equal(await playing(),'false');
 await click('timeCompare');
 await page.waitForSelector('#timeDiff');
 assert.match(await page.textContent('#timeDiff'),/cm/);
 const before=await page.inputValue('#timeFrom');
 const after=await page.inputValue('#timeTo');
 assert.notEqual(before,after);
 await fits(page);
 await click('timeWipe');
 await page.waitForSelector('#timeSplit');
 await page.press('#timeSplit','Home');
 const left=await page.inputValue('#timeSplit');
 await page.press('#timeSplit','End');
 assert.notEqual(await page.inputValue('#timeSplit'),left);
 await fits(page);
 await click('timeMovie');
 await page.waitForSelector('#timeIndex');
 assert.equal(await playing(),'false');
 // Cancel immediately, then validate that an exported WebM really decodes.
 if(await page.isEnabled('#timeExport')){
  await page.selectOption('#timeSpeed','0.5');
  await click('timeExport');
  assert.equal(await page.isDisabled('#timePlay'),true);
  await click('timeExport');
  await page.waitForSelector('#timePlay:enabled');
  await page.selectOption('#timeSpeed','4');
  const file=page.waitForEvent('download',{timeout:30000});
  await click('timeExport');
  const download=await file;
  assert.match(download.suggestedFilename(),/^tiliktunas-timelapse-simulasi-.*\.webm$/);
  const data=await readFile(await download.path());
  assert.deepEqual([...data.slice(0,4)],[26,69,223,163]);
  const size=await page.evaluate(src=>new Promise((resolve,reject)=>{
   const v=document.createElement('video');
   const timeout=setTimeout(()=>reject(Error('Dekode WebM melewati batas waktu')),12000);
   v.onloadeddata=()=>{clearTimeout(timeout);resolve([v.videoWidth,v.videoHeight])};
   v.onerror=()=>{clearTimeout(timeout);reject(Error('Video tidak dapat dibaca'))};
   v.src='data:video/webm;base64,'+src;
  }),data.toString('base64'));
  assert.deepEqual(size,[960,720]);
  console.log('Ekspor WebM, pembatalan dan dekode 960 × 720 lulus.');
 }
 await click('timePlay');
 await escape();
 await click('gardenBack');
 assert.deepEqual(await storage(page),original,'Contoh tidak boleh mengubah Kebun atau Riwayat');

 await seed(page);
 const saved=await storage(page);
 await page.reload();
 await page.click('#gardenCards [data-plant="A"]');
 await click('openTimeline');
 await page.selectOption('#timeView','all');
 assert.equal(await page.getAttribute('#timeIndex','max'),'3','Abaikan foto hilang dan foto tanaman lain');
 await page.selectOption('#timeView','side');
 assert.equal(await page.getAttribute('#timeIndex','max'),'1');
 assert.ok(await page.isDisabled('#timeCompare'),'Dua foto pada hari yang sama tidak dapat dibandingkan antartanggal');
 await page.selectOption('#timeView','top');
 assert.equal(await page.getAttribute('#timeIndex','max'),'1');
 await click('timeCompare');
 assert.equal(await page.inputValue('#timeFrom'),'51');
 assert.equal(await page.inputValue('#timeTo'),'43');
 await fits(page);
 await escape();
 assert.deepEqual(await storage(page),saved,'Meninjau foto harus mempertahankan data lama');
 console.log('Timelapse '+(offline?'HTML luring':'server lokal')+' lulus untuk putar, jeda, perbandingan, geser, tanggal dan sudut foto.');
}
