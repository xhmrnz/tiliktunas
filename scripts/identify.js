import assert from 'node:assert/strict';

export async function simulateCamera(page){
 await page.evaluate(()=>{
  const requests=window.testCamera=[];
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async options=>{
   requests.push(options.video.facingMode.ideal);
   const canvas=document.createElement('canvas');
   canvas.width=640;canvas.height=480;
   const ctx=canvas.getContext('2d'),stream=canvas.captureStream(15),[track]=stream.getVideoTracks();
   (function draw(){
    if(track.readyState!=='live')return;
    ctx.fillStyle='#20ef40';ctx.fillRect(0,0,640,480);
    requestAnimationFrame(draw);
   })();
   return stream;
  }}});
 });
}

// The website sends the camera photo from the browser. Pl@ntNet and the camera are simulated.
export async function testIdentify(page,key){
 await simulateCamera(page);
 const cors={'Access-Control-Allow-Origin':'*'},calls=[];
 const reply=[
  {status:429,json:{}},
  {status:200,json:{results:[{score:.006,species:{scientificNameWithoutAuthor:'Epipremnum aureum',commonNames:['Sirih Gading']}}]}},
  {status:200,json:{results:[
   {score:.18,species:{scientificNameWithoutAuthor:'Plumeria rubra',commonNames:['Kamboja'],family:{scientificNameWithoutAuthor:'Apocynaceae'}},gbif:{id:'3169690'}},
   {score:.07,species:{scientificNameWithoutAuthor:'Plumeria alba'}},
   {score:.06,species:{scientificNameWithoutAuthor:'Plumeria obtusa'},gbif:{id:'3169695'}}
  ]}}
 ];
 await page.route('https://my-api.plantnet.org/**',route=>{
  const request=route.request();
  calls.push({url:new URL(request.url()),method:request.method(),type:request.headers()['content-type']});
  return route.fulfill({...reply[calls.length-1],headers:cors});
 });
 const lookups=[];
 await page.route('https://api.gbif.org/**',route=>{
  lookups.push(new URL(route.request().url()).pathname);
  return route.fulfill({json:{results:[{vernacularName:'kamboja bali',language:'ind'}]},headers:cors});
 });
 assert.equal(await page.textContent('#mode'),'Siap mengenali');
 await page.click('#mode');
 assert.match(await page.textContent('#details'),/dikirim ke Pl@ntNet/);
 assert.doesNotMatch(await page.textContent('#details'),/PLANTNET|server/);
 await page.keyboard.press('Escape');
 await page.click('#quick');
 await page.click('#flip');
 await page.waitForFunction(()=>window.testCamera.length===2&&document.querySelector('video').readyState>=2);
 assert.deepEqual(await page.evaluate(()=>window.testCamera),['environment','user']);
 assert.match(await page.textContent('#panel h2'),/Kenali tanaman/);
 assert.equal(calls.length,0);
 // One tap on the shutter is enough. Errors leave the photo ready for another attempt.
 await page.click('#snap');
 await page.locator('#scanError').filter({hasText:'Kuota'}).waitFor();
 assert.equal(calls.length,1);
 await page.click('#identify');
 await page.locator('#scanError').filter({hasText:'belum dikenali'}).waitFor();
 assert.equal(await page.locator('#save').count(),0);
 await page.click('#identify');
 await page.waitForSelector('#save');
 assert.equal(await page.textContent('#panel h2'),'Kamboja');
 assert.match(await page.textContent('#panel'),/Plumeria rubra[\s\S]*Skor rendah/);
 // Familiar names first, with the scientific name kept underneath.
 assert.deepEqual(await page.locator('#panel .candidate span').evaluateAll(all=>all.map(el=>[el.firstChild.textContent,el.querySelector('i').textContent])),
  [['Kamboja Putih','Plumeria alba'],['Kamboja Bali','Plumeria obtusa']]);
 assert.match(await page.textContent('#panel'),/Nama lain\s*Kamboja Merah/);
 assert.deepEqual(lookups,['/v1/species/3169695/vernacularNames']);
 assert.equal(await page.getAttribute('#panel a','href'),'https://www.gbif.org/species/3169690');
 assert.equal(await page.textContent('#mode'),'Pl@ntNet terhubung');
 for(const {url,method,type} of calls){
  assert.equal(url.pathname,'/v2/identify/all');
  assert.equal(url.searchParams.get('api-key'),key);
  assert.equal(url.searchParams.get('lang'),'id');
  assert.equal(method,'POST');
  assert.match(type,/^multipart\/form-data/);
 }
 console.log('Kenali tanaman dari kamera lulus di versi web pada lebar '+page.viewportSize().width+' px.');
}
