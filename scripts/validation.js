import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Exercise saved measurements independently of OpenCV. All images come from a canvas.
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
  const points=[{x:10,y:10},{x:60,y:10},{x:60,y:60},{x:10,y:60}];
  const auto={method:'aruco',cm:5,points,widthCm:12,lengthCm:8,areaCm2:96};
  const manual={...auto,method:'manual',points:points.slice(0,2),validation:{axis:'width',actualCm:11}};
  const segment={width:240,height:160,sensitivity:50,area:9600,touchesEdge:false,
   box:{x:80,y:40,width:120,height:80},colors:{yellowGreen:0,green:9600,blueGreen:0}};
  const base={type:'Lokal',green:'25.0',saved:true,pic:canvas.toDataURL('image/jpeg'),
   results:[{name:'Uji lapangan',latin:'Foto simulasi'}]};
  const id=Date.UTC(2026,4,1);
  return FloraHistory.write([
   {...base,id,segment:{...segment,measurement:auto}},
   {...base,id:id-1,segment:{...segment,measurement:manual}},
   {...base,id:id-2,type:'Contoh',pic:'',index:1,segment:{...segment,measurement:manual}},
   {...base,id:id-3,segment}
  ]);
 });
}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('flora-v1')));
async function fits(page){
 assert.ok(await page.evaluate(()=>{
  const modal=document.querySelector('dialog[open]');
  return document.documentElement.scrollWidth<=innerWidth&&(!modal||modal.scrollWidth<=modal.clientWidth);
 }),'Halaman atau formulir validasi melebar melebihi layar');
}
async function metric(page,selector,expected){
 const text=await page.textContent(selector);
 const number=text.match(/\d+(?:[.,]\d+)?/)?.[0];
 assert.equal(Number(number?.replace(',','.')),expected,selector+' menampilkan '+text);
}
async function download(page,id){
 const event=page.waitForEvent('download');
 await page.click('#trialCsv');
 const file=await event;
 assert.match(file.suggestedFilename(),/\.csv$/i);
 const text=await readFile(await file.path(),'utf8');
 assert.equal(text.charCodeAt(0),0xfeff);
 assert.doesNotMatch(text,/data:image|base64|Foto simulasi|Uji lapangan/);
 const rows=text.trim().split(/\r?\n/);
 assert.equal(rows.length,2,'Ekspor hanya berisi satu foto yang sesuai filter');
 assert.match(rows[0],/,/);
 assert.ok(rows[1].includes(String(id)));
 return rows[1];
}

export async function testValidation(page,offline){
 const openTool=async()=>{
  await page.click('nav a[href="#scan"]');
  await page.click('#discover a');
  await page.click('#tools a[href="#validation"]');
 };
 await openTool();
 await page.waitForSelector('#trialStart');
 assert.ok(await page.isHidden('#mode'));
 await page.click('#trialDemo');
 await metric(page,'#trialCount',6);
 await metric(page,'#trialMae',.57);
 assert.ok(await page.isHidden('#trialCsv'));
 assert.ok(await page.locator('#trialRows > button').first().isDisabled());
 await page.click('#trialSummary summary');
 await page.selectOption('#trialMethod','manual');
 await metric(page,'#trialCount',3);
 await fits(page);
 await page.click('#trialExitDemo');
 assert.equal(await stored(page),null);
 await page.click('#trialScan');
 await page.waitForSelector('#camera');
 await page.waitForSelector('#mode');
 const expected=await seed(page);
 const [auto,manual]=expected;
 const rows=page.locator('#trialRows > button[data-id]');
 const open=()=>page.click('#trialRows > button[data-id="'+auto.id+'"]');
 const submit=async()=>{
  await page.click('#trialSubmit');
  await page.waitForSelector('dialog',{state:'hidden'});
  assert.deepEqual(await stored(page),expected,'Hanya data pembanding dan kondisi foto yang boleh berubah');
 };
 await page.reload();
 await openTool();
 await rows.first().waitFor();
 assert.equal(await rows.count(),2,'Contoh dan foto tanpa ukuran harus dikecualikan');
 await metric(page,'#trialCount',1);
 await metric(page,'#trialMae',1);
 await fits(page);
 await open();
 assert.ok(await page.locator('#trialDimension option[value="ruler"]').isDisabled());
 await page.selectOption('#trialDimension','width');
 await page.fill('#trialActual','0');
 await page.click('#trialSubmit');
 await page.waitForSelector('#trialError');
 assert.deepEqual(await stored(page),expected);
 await fits(page);
 await page.fill('#trialActual','10,2');
 await page.fill('#trialPlant','=1+1');
 await page.click('#trialSubmit');
 await page.waitForSelector('#trialError');
 assert.deepEqual(await stored(page),expected);
 await page.fill('#trialPlant','Selada-07');
 await page.selectOption('#trialView','top');
 await page.selectOption('#trialLight','natural');
 await page.fill('#trialDistance','35,5');
 const measure=auto.segment.measurement;
 measure.validation={axis:'width',actualCm:10.2};
 measure.field={plantId:'Selada-07',view:'top',light:'natural',distanceCm:35.5};
 await submit();
 await page.reload();
 await rows.first().waitFor();
 await metric(page,'#trialCount',2);
 await metric(page,'#trialMae',1.4);
 await page.selectOption('#trialPlantFilter','Selada-07');
 assert.equal(await rows.count(),1);
 await page.selectOption('#trialViewFilter','side');
 assert.equal(await rows.count(),0);
 assert.ok(await page.isDisabled('#trialCsv'));
 await page.click('#trialReset');
 assert.equal(await rows.count(),2);
 await page.selectOption('#trialMethod','manual');
 assert.equal(await rows.count(),1);
 assert.equal(await rows.first().getAttribute('data-id'),String(manual.id));
 await metric(page,'#trialMae',1);
 await page.selectOption('#trialMethod','aruco');
 await metric(page,'#trialMae',1.8);
 assert.match(await download(page,auto.id),/Selada-07/);
 await page.selectOption('#trialMethod','');
 await open();
 assert.equal(await page.inputValue('#trialPlant'),'Selada-07');
 await page.selectOption('#trialDimension','length');
 await page.fill('#trialActual','7');
 measure.validation={axis:'length',actualCm:7};
 await submit();
 await page.selectOption('#trialAxis','length');
 assert.equal(await rows.count(),1);
 await open();
 await page.fill('#trialActual','');
 delete measure.validation;
 await submit();
 await page.selectOption('#trialAxis','pending');
 assert.equal(await rows.count(),1);
 assert.match(await download(page,auto.id),/Selada-07/);
 await page.selectOption('#trialAxis','');
 await metric(page,'#trialCount',1);
 await metric(page,'#trialMae',1);
 await fits(page);
 // Reopening a thumbnail must keep the original estimate. A later edit from
 // another tab invalidates the open form before it can overwrite that edit.
 await page.click('nav a[href="#history"]');
 await page.locator('#entries .item').first().click();
 await page.click('#validateEntry');
 await page.waitForSelector('#trialForm');
 assert.equal(await page.inputValue('#trialPlant'),'Selada-07');
 assert.match(await page.textContent('#trialDelta'),/12 cm/);
 if(offline){
  await page.keyboard.press('Escape');
 }else{
  const other=await page.context().newPage();
  await other.goto(page.url());
  await other.locator('#trialRows button').first().click();
  await other.fill('#trialActual','12');
  await other.click('#trialSubmit');
  await page.waitForSelector('dialog',{state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('#trialCount').textContent==='2');
  await metric(page,'#trialMae',.5);
  measure.validation={axis:'width',actualCm:12};
  assert.deepEqual(await stored(page),expected);
  await other.close();
 }
 console.log('Validasi '+(offline?'HTML luring':'server lokal')+' lulus untuk pembanding, data lapangan, filter, riwayat dan ekspor CSV.');
}
