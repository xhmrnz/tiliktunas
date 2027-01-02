import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const records=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('flora-v1')||'[]'));
const area=page=>page.locator('#segArea').evaluate(el=>Number(el.textContent.replace(/\./g,'')));
const ready=page=>page.waitForSelector('#segPng:enabled',{timeout:22000});

async function inspectPNG(page,button){
 const event=page.waitForEvent('download');
 await page.click(button);
 const file=await event;
 assert.match(file.suggestedFilename(),/\.png$/);
 const bytes=await readFile(await file.path());
 assert.equal(bytes.subarray(1,4).toString(),'PNG');
 return page.evaluate(async url=>{
  const img=new Image();
  img.src=url;
  await img.decode();
  const c=document.createElement('canvas');
  c.width=img.width;
  c.height=img.height;
  const ctx=c.getContext('2d');
  ctx.drawImage(img,0,0);
  const data=ctx.getImageData(0,0,c.width,c.height).data;
  let white=0,visible=0,binary=true;
  for(let i=0;i<data.length;i+=4){
   const r=data[i];
   if((r!==0&&r!==255)||r!==data[i+1]||r!==data[i+2])binary=false;
   if(r===255)white++;
   if(data[i+3]>0)visible++;
  }
  return {width:c.width,height:c.height,white,visible,binary};
 },'data:image/png;base64,'+bytes.toString('base64'));
}

export async function testSegmentation(page,offline){
 const errors=[],workers=[];
 page.on('worker',worker=>workers.push(worker.url()));
 page.on('request',r=>{
  if(r.method()!=='GET'||(offline&&/^https?:/.test(r.url())))errors.push(r.method()+' '+r.url().slice(0,80));
 });
 const click=id=>page.locator('#'+id).click();
 const mode=name=>page.click('[data-view="'+name+'"]');
 assert.equal(await page.evaluate(()=>typeof window.cv),'undefined');
 await page.click('#discover a');
 await click('demoSegment');
 await ready(page);
 assert.equal(workers.length,1);
 assert.ok(workers[0].startsWith(offline?'blob:':'http://127.0.0.1:'));
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.equal(await page.getAttribute('[data-view="contour"]','aria-pressed'),'true');
 const original=await area(page);
 assert.ok(original>0&&original<970*970);
 await mode('compare');
 await page.locator('#segSplit').press('ArrowRight');
 assert.equal(await page.inputValue('#segSplit'),'51');
 const divider=await page.locator('#segSplit').boundingBox();
 await page.mouse.move(divider.x+divider.width*.5,divider.y+divider.height*.5);
 await page.mouse.down();
 await page.mouse.move(divider.x+divider.width*.75,divider.y+divider.height*.5);
 await page.mouse.up();
 assert.ok(Math.abs(Number(await page.inputValue('#segSplit'))-75)<=1);
 await mode('cutout');
 const transparent=await inspectPNG(page,'#segPng');
 assert.equal(transparent.visible,original);
 await mode('mask');
 const mask=await inspectPNG(page,'#segMask');
 assert.deepEqual(mask,{width:970,height:970,binary:true,white:original,visible:970*970});
 await page.locator('#segSensitivity').press('Home');
 await ready(page);
 assert.ok(await area(page)<original);
 await page.locator('#segSensitivity').press('End');
 await ready(page);
 assert.ok(await area(page)>original);
 await click('segReset');
 await ready(page);
 assert.equal(await area(page),original);
 await page.keyboard.press('Escape');
 assert.equal(await page.isVisible('#segmenter'),false);
 assert.equal((await records(page)).length,0);
 // Closing a demo leads back to the tools it was opened from.
 await page.waitForSelector('#tools');
 await page.click('nav a[href="#scan"]');
 await page.getByText('Selada',{exact:true}).click();
 await page.click('#more summary');
 await click('segment');
 await ready(page);
 assert.match(await page.textContent('#segHint'),/tepi/);
 const savedArea=await area(page);
 await click('segApply');
 const [sample]=await records(page);
 assert.equal(sample.segment.area,savedArea);
 assert.equal(sample.segment.sensitivity,50);
 assert.ok(!('mask' in sample.segment));
 await click('save');
 await page.click('nav a[href="#history"]');
 await page.locator('#entries .item').first().click();
 await page.waitForSelector('#panel .segSaved');
 assert.deepEqual((await records(page))[0].segment,sample.segment);

 if(!offline){
  await click('again');
  await page.setInputFiles('#file','public/sample2.webp');
  await click('segment');
  await ready(page);
  await click('segApply');
  await page.waitForSelector('#segAttached .segSaved');
  await click('crop');
  await page.locator('.bounds input').first().press('ArrowRight');
  await click('applyCrop');
  await page.waitForSelector('#undo');
  assert.equal(await page.locator('#segAttached .segSaved').count(),0);
  await click('segment');
  await ready(page);
  await click('segApply');
  await click('local');
  const [local]=await records(page);
  assert.equal(local.segment.width,511);
  assert.equal(local.type,'Lokal');
  await page.click('nav a[href="#history"]');
  await page.locator('#entries .item').filter({hasText:'Analisis warna'}).click();
  await click('segment');
  await ready(page);
  assert.match(await page.textContent('#segSource'),/Pratinjau/);
  await click('segApply');
  assert.deepEqual((await records(page))[0].segment,local.segment);

  await click('again');
  const red=await page.evaluate(()=>{
   const c=document.createElement('canvas');
   c.width=1800;
   c.height=900;
   const ctx=c.getContext('2d');
   ctx.fillStyle='red';
   ctx.fillRect(0,0,c.width,c.height);
   return c.toDataURL().split(',')[1];
  });
  await page.setInputFiles('#file',{name:'red.png',mimeType:'image/png',buffer:Buffer.from(red,'base64')});
  await click('segment');
  await page.locator('#segHint').filter({hasText:'Belum ada area'}).waitFor();
  assert.equal(await area(page),0);
  assert.equal(await page.isDisabled('#segPng'),true);
  assert.equal(await page.isDisabled('#segApply'),true);
  assert.equal(await page.locator('#segCanvas').evaluate(c=>c.width),1280);
  await click('segBack');
  await click('cancel');
  await page.click('#discover a');

  // A failed decode from an abandoned attempt must not affect the new worker.
  await page.locator('#preview').evaluate(img=>{
   img.decode=()=>new Promise((resolve,reject)=>{
    delete img.decode;
    window.rejectOldPreview=reject;
   });
  });
  await click('demoSegment');
  await click('segBack');
  await click('demoSegment');
  await ready(page);
  await page.evaluate(()=>window.rejectOldPreview(new Error('old preview')));
  assert.ok(await page.isHidden('#segError'));
  await click('segBack');
  await page.context().route('**/opencv.js',route=>route.abort(),{times:1});
  await click('demoSegment');
  await page.waitForSelector('#segError');
  await click('segRetry');
  await ready(page);
  await click('segBack');
  await click('demoSegment');
  await page.click('nav a[href="#history"]');
  await page.waitForSelector('#library');
  assert.equal(await page.isVisible('#segmenter'),false);
  assert.equal((await records(page)).length,2);
 }
 assert.deepEqual(errors,[]);
 console.log('Segmentasi '+(offline?'HTML luring':'server lokal')+' lulus untuk Worker, sensitivitas, empat tampilan, PNG dan riwayat.');
}
