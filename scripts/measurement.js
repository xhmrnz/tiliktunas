import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Synthetic 800 × 600 fixture with a 300 × 200 green rectangle and an
// independent rasterization of DICT_4X4_50 ID 0. No personal photo is used.
async function upload(page,withMarker){
 const png=await page.evaluate(marked=>{
  const canvas=document.createElement('canvas');
  canvas.width=800;
  canvas.height=600;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';
  ctx.fillRect(0,0,800,600);
  ctx.fillStyle='#249440';
  ctx.fillRect(300,150,300,200);
  if(marked){
   const cells=['000000','010110','001010','000110','000100','000000'];
   ctx.fillStyle='black';
   cells.forEach((row,y)=>[...row].forEach((value,x)=>{
    if(value==='0')ctx.fillRect(60+x*20,300+y*20,20,20);
   }));
  }
  return canvas.toDataURL('image/png').split(',')[1];
 },withMarker);
 await page.setInputFiles('#file',{name:'acuan.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await page.click('#measureEntry');
 await page.waitForSelector('#segLoading',{state:'hidden',timeout:25000});
 assert.ok(await page.isHidden('#segError'));
 await page.waitForSelector('#measureWidth');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
}

function closeTo(actual,expected,label){
 // JPEG conversion, subpixel refinement and touch coordinates can shift edges.
 assert.ok(Math.abs(actual-expected)<=expected*.04,label+' diharapkan sekitar '+expected+', diperoleh '+actual);
}
async function reading(page,selector,expected){
 await page.waitForFunction(id=>/\d/.test(document.querySelector(id)?.textContent||''),selector);
 const text=await page.textContent(selector);
 const value=text.match(/\d+(?:[.,]\d+)?/)[0];
 closeTo(Number(value.replace(',','.')),expected,selector);
}
async function dimensions(page,cmPerPixel){
 await reading(page,'#measureWidth',300*cmPerPixel);
 await reading(page,'#measureLength',200*cmPerPixel);
 await reading(page,'#measureArea',60000*cmPerPixel**2);
}
async function mark(page,x,y,useTouch){
 const canvas=page.locator('#segCanvas');
 await canvas.scrollIntoViewIfNeeded();
 const box=await canvas.boundingBox();
 const cx=box.x+x/800*box.width,cy=box.y+y/600*box.height;
 if(useTouch)await page.touchscreen.tap(cx,cy);
 else await page.mouse.click(cx,cy);
}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('flora-v1')||'[]')[0]?.segment?.measurement);

export async function testMeasurement(page,offline,useTouch){
 await page.click('#discover a');
 await page.click('#demoMeasure');
 await page.waitForSelector('#segLoading',{state:'hidden',timeout:25000});
 assert.match(await page.textContent('#calStatus'),/ArUco ID 0/);
 assert.match(await page.textContent('#measureArea'),/cm²/);
 const event=page.waitForEvent('download');
 await page.click('#markerPdf');
 const file=await event;
 assert.equal(file.suggestedFilename(),'Marker-TilikTunas.pdf');
 assert.deepEqual(await readFile(await file.path()),await readFile('output/pdf/Marker-TilikTunas.pdf'));
 await page.click('#segBack');
 await page.waitForSelector('#tools');
 await page.click('nav a[href="#scan"]');
 assert.equal(await stored(page),undefined);
 await upload(page,true);
 await dimensions(page,5/120);
 await page.fill('#refCm','0');
 assert.ok(await page.isDisabled('#segApply'));
 assert.equal(await page.textContent('#measureWidth'),'—');
 await page.fill('#refCm','2,5');
 await dimensions(page,2.5/120);
 await page.fill('#refCm','5');
 await page.click('#segPixels');
 await page.click('#segMeasure');
 await dimensions(page,5/120);
 await page.click('#calManual');
 await page.fill('#refCm','10');
 await page.locator('#refCm').blur();
 await page.click('#calAuto');
 assert.equal(Number((await page.inputValue('#refCm')).replace(',','.')),5);
 await dimensions(page,5/120);
 await page.click('#calManual');
 assert.equal(Number((await page.inputValue('#refCm')).replace(',','.')),10);
 await mark(page,240,450,useTouch);
 await mark(page,440,450,useTouch);
 await dimensions(page,10/200);
 await page.click('#rulerTool');
 // The 240 × 180 diagonal has length 300 px, i.e. 15 cm.
 await mark(page,300,150,useTouch);
 await mark(page,540,330,useTouch);
 await reading(page,'#measureDistance',15);
 await page.click('#physicalCheck summary');
 await page.fill('#actualCm','10');
 await reading(page,'#checkResult',5);
 assert.match(await page.textContent('#checkResult'),/%/);
 await page.click('#segApply');
 // An incomplete edit may never discard a previously accepted scale or ruler.
 await page.click('#measureEntry');
 await page.waitForSelector('#segLoading',{state:'hidden',timeout:25000});
 await page.click('#rulerTool');
 await page.locator('#segCanvas').press('Enter');
 await page.locator('#segCanvas').press('Enter');
 assert.equal(await page.isDisabled('#segApply'),true);
 await page.click('#clearPoints');
 await page.click('#referenceTool');
 await page.click('#clearPoints');
 await page.click('#segPixels');
 assert.equal(await page.isDisabled('#segApply'),true);
 await page.click('#segBack');
 await page.click('#local');
 await page.waitForSelector('#again');
 const measurement=await stored(page);
 assert.equal(measurement.method,'manual');
 assert.deepEqual(measurement.validation,{axis:'width',actualCm:10});
 await page.click('#panel .segSaved summary');
 assert.match(await page.textContent('#panel .segSaved'),/Selisih absolut/);
 assert.equal(measurement.cm,10);
 assert.equal(measurement.points.length,2);
 closeTo(measurement.widthCm,15,'Lebar tersimpan');
 closeTo(measurement.lengthCm,10,'Panjang tersimpan');
 closeTo(measurement.areaCm2,150,'Luas tersimpan');
 closeTo(measurement.ruler.distanceCm,15,'Penggaris tersimpan');
 await page.reload();
 await page.waitForSelector('#camera');
 assert.deepEqual(await stored(page),measurement);
 await page.click('nav a[href="#history"]');
 await page.locator('#entries .item').first().click();
 await page.click('#measureEntry');
 await page.waitForSelector('#segLoading',{state:'hidden',timeout:25000});
 assert.equal(await page.inputValue('#refCm'),'10');
 assert.equal(await page.textContent('#measureWidth'),'—');
 await page.click('#segApply');
 await page.click('#again');
 await upload(page,false);
 for(const id of ['#measureWidth','#measureLength','#measureArea']){
  assert.equal((await page.textContent(id)).trim(),'—','Jangan gunakan kalibrasi foto sebelumnya');
 }
 await page.click('#segBack');
 await page.click('#cancel');
 console.log('Pengukuran '+(offline?'HTML luring':'server lokal')+' lulus untuk ArUco, kalibrasi manual, penggaris, riwayat dan foto tanpa acuan.');
}
