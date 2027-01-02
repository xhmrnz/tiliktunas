import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,rm,unlink,rmdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {extname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import {testPreferences} from './preferences.js';
import {testMedia} from './media.js';
import {testSegmentation} from './segmentation.js';
import {testMeasurement} from './measurement.js';
import {testValidation} from './validation.js';
import {testGarden} from './garden.js';
import {testTimeline} from './timeline.js';
import {testWeights} from './weights.js';
import {testModel} from './model.js';
import {testForecast} from './forecast.js';
import {testIdentify} from './identify.js';
import {testEveryday} from './everyday.js';

// Separate profiles, sample files and simulated providers only.
const errors=[],servers=[];
const temp=await mkdtemp(join(tmpdir(),'tiliktunas-ui-'));
const demo=join(temp,'TilikTunas.html');
const site=join(temp,'web');
const keyed=join(temp,'web-key');
const browser=await launch();
async function launch(){
 const preferred=process.env.TILIKTUNAS_BROWSER||process.env.FLORA_BROWSER;
 const channels=preferred?[preferred]:['chrome','msedge','chromium'];
 let failure;
 for(const channel of channels){
  try{return await chromium.launch({channel})}catch(error){failure=error}
 }
 throw failure;
}
async function start(key){
 process.env.PLANTNET_API_KEY=key;
 const {server}=await import('../server.js?test='+servers.length);
 servers.push(server);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 return 'http://127.0.0.1:'+server.address().port+'/';
}
// Serve the static build from a subfolder, as on the public site.
async function startWeb(folder=site){
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff':'font/woff','.pdf':'application/pdf'};
 const server=createServer(async(req,res)=>{
  const path=req.url.split('?')[0],file=path==='/tiliktunas/'?'index.html':path.match(/^\/tiliktunas\/([\w-]+\.\w+)$/)?.[1];
  const body=file&&await readFile(join(folder,file)).catch(()=>null);
  if(!body){
   if(path!=='/favicon.ico')errors.push('Tidak ada di versi web: '+path);
   res.writeHead(404);
   return res.end();
  }
  res.writeHead(200,{'Content-Type':types[extname(file)]});
  res.end(body);
 });
 servers.push(server);
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 return 'http://127.0.0.1:'+server.address().port+'/tiliktunas/';
}
async function website(page,mobile){
 await page.click('#mode');
 assert.match(await page.textContent('#details'),/belum tersedia di versi web/);
 assert.doesNotMatch(await page.textContent('#details'),/PLANTNET|server TilikTunas/);
 await page.keyboard.press('Escape');
 await renderer(page);
 await scan(page);
 await fits(page);
 console.log('Versi web lulus untuk '+(mobile?'layar HP.':'layar lebar.'));
}
const useTouch=width=>width<760;
async function open(url,width=1366,height=810,isMobile=false,hasTouch=useTouch(width)){
 const context=await browser.newContext({viewport:{width,height},isMobile,hasTouch,reducedMotion:'reduce'});
 const page=await context.newPage();
 page.setDefaultTimeout(8500);
 page.on('pageerror',error=>errors.push(error.message));
 await context.route(/^https?:/,route=>{
  if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
  errors.push('Permintaan eksternal tak terduga');
  return route.abort();
 });
 if(url.startsWith('file:'))await page.context().setOffline(true);
 await page.goto(url);
 await page.waitForSelector('#camera');
 assert.equal(await page.title(),'TilikTunas · Kenali tanaman');
 assert.equal(await page.textContent('a.brand'),'TilikTunas');
 return page;
}
async function fits(page){
 const fits=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 assert.ok(fits,'Halaman melebar melebihi layar');
}
async function scan(page){
 const click=id=>page.locator('#'+id).click();
 await fits(page);
 await page.getByText('Selada',{exact:true}).click();
 await page.locator('#panel').filter({hasText:'Lactuca sativa'}).waitFor();
 await click('highlight');
 assert.ok(await page.locator('#mask').isVisible());
 assert.ok((await page.textContent('#panel')).includes((await page.textContent('#caption')).split(' ')[0]));
 await click('save');
 await page.click('nav a[href="#history"]');
 await page.click('#favorites');
 await page.waitForSelector('#entries .item');
 await page.reload();
 assert.equal(await page.getAttribute('#favorites','aria-pressed'),'true');
 await page.locator('#entries .item').filter({hasText:'Selada'}).click();
 await click('save');
 assert.equal(await page.textContent('#save'),'Jadikan favorit');
 await click('again');
 for(const [mimeType,buffer,pattern] of [['text/plain',Buffer.from('x'),/Gunakan JPG/],
  ['image/jpeg',Buffer.from('x'),/rusak/],['image/png',Buffer.alloc(10485761),/Gunakan JPG/]]){
  await page.setInputFiles('#file',{name:'file',mimeType,buffer});
  await page.locator('#toast').filter({hasText:pattern}).waitFor();
 }
 await page.setInputFiles('#file','public/sample0.webp');
 await page.waitForSelector('#crop');
 assert.equal(await page.locator('#identify').count(),0);
 const width=()=>page.locator('#preview').evaluate(img=>img.naturalWidth);
 const original=await width();
 await click('crop');
 const left=page.locator('.bounds input').first();
 await left.press('End');
 assert.equal(await page.isDisabled('#applyCrop'),true);
 await left.press('Home');
 await left.press('ArrowRight');
 await click('applyCrop');
 await page.waitForSelector('#undo');
 assert.equal(await width(),original-1);
 await click('undo');
 await page.waitForSelector('#crop');
 assert.equal(await width(),original);
 await click('local');
 assert.equal(await page.textContent('#tag span'),'Lokal');
 await page.click('nav a[href="#history"]');
 await page.waitForSelector('#entries .item:nth-child(2)');
 await fits(page);
 await page.fill('#search','asteraceae');
 assert.equal(await page.locator('#entries .item').count(),1);
 await page.selectOption('#filter',{label:'Lokal'});
 await click('reset');
 assert.equal(await page.locator('#entries .item').count(),2);
 console.log('Pemindaian, crop, penyimpanan dan pencarian lulus pada lebar '+page.viewportSize().width+' px.');
}
async function backups(page){
 await page.click('#exportHistory');
 const event=page.waitForEvent('download');
 await page.click('#download');
 const file=await event;
 assert.match(file.suggestedFilename(),/^tiliktunas-riwayat-.*\.json$/);
 const buffer=await readFile(await file.path());
 const {records,version}=JSON.parse(buffer);
 assert.equal(version,1);
 assert.equal(records.length,2);
 const upload=()=>page.setInputFiles('#backup',{name:'riwayat.json',mimeType:'application/json',buffer});
 await page.locator('#entries .item').first().click();
 await page.click('#delete');
 await page.click('#remove');
 await page.click('nav a[href="#history"]');
 await page.waitForSelector('#library');
 assert.equal(await page.locator('#entries .item').count(),1);
 await upload();
 await page.click('#acceptImport');
 assert.equal(await page.locator('#entries .item').count(),2);
 await upload();
 await page.locator('#toast').filter({hasText:'2 duplikat'}).waitFor();
 const damaged=JSON.stringify([records[0],null]);
 await page.evaluate(raw=>localStorage.setItem('flora-v1',raw),damaged);
 await page.reload();
 await page.click('#recover');
 await page.click('dialog .close');
 assert.equal(await page.evaluate(()=>localStorage.getItem('flora-v1')),damaged);
 await page.click('#recover');
 await page.click('#repair');
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('flora-v1'))),[records[0]]);
 console.log('Ekspor, impor, penghapusan, deduplikasi dan pemulihan lulus.');
}
async function storageFailures(page){
 const other=await page.context().newPage();
 await other.goto(page.url());
 await page.setInputFiles('#file','public/sample1.webp');
 await page.waitForSelector('#crop');
 await other.getByText('Tomat',{exact:true}).click();
 await other.waitForSelector('#save');
 await other.close();
 await page.click('#local');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('flora-v1')).length),2);
 await page.click('#again');
 await page.evaluate(()=>{
  Storage.prototype.setItem=()=>{throw new DOMException('','QuotaExceededError')};
 });
 await page.getByText('Monstera',{exact:true}).click();
 await page.waitForSelector('#exportEntry');
 assert.ok(await page.isHidden('#delete'));
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('flora-v1')).length),2);
 const event=page.waitForEvent('download');
 await page.click('#exportEntry');
 const backup=JSON.parse(await readFile(await (await event).path()));
 assert.equal(backup.records.length,1);
 assert.equal(backup.records[0].results[0].name,'Monstera');
 console.log('Penyimpanan lintas tab dan unduhan saat kuota browser penuh lulus.');
}
async function renderer(page){
 await page.click('#depth');
 await page.waitForSelector('#cloud[data-renderer=webgl]');
 assert.equal(await page.locator('#cloud canvas').evaluate(c=>!!c.getContext('webgl2')),true);
 assert.equal(await page.textContent('#caption'),'Geser untuk memutar');
 await page.click('#expand');
 const box=await page.locator('#cloud').boundingBox();
 await page.mouse.move(box.width/2,box.height/2);
 await page.mouse.down();
 await page.mouse.move(box.width/2+65,box.height/2+45);
 await page.mouse.up();
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('#stage.full').count(),0);
 await page.locator('#cloud canvas').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
 await page.waitForSelector('#cloud[data-renderer=canvas]');
 assert.equal(await page.locator('#cloud canvas').evaluate(c=>!!c.getContext('2d')),true);
 await page.click('#depth');
 assert.equal(await page.locator('#cloud canvas').count(),0);
 console.log('WebGL 2 dan perpindahan ke Canvas lulus untuk '+(page.url().startsWith('file:')?'HTML luring.':'server lokal.'));
}

async function provider(page){
 let calls=0;
 const started=Promise.withResolvers(),aborted=Promise.withResolvers();
 globalThis.fetch=async (url,options)=>{
  assert.equal(url.hostname,'my-api.plantnet.org');
  assert.equal(options.body.get('images').type,'image/jpeg');
  calls++;
  if(calls===1)return new Response(null,{status:429});
  if(calls===2){
   started.resolve();
   await once(options.signal,'abort');
   aborted.resolve();
   throw options.signal.reason;
  }
  return Response.json({results:[{species:{scientificNameWithoutAuthor:'Lactuca sativa'},score:.92,gbif:{id:123}}]});
 };
 await page.waitForSelector('#quick');
 await page.setInputFiles('#file','public/sample1.webp');
 await page.waitForSelector('#identify');
 assert.equal(calls,0);
 assert.match(await page.textContent('#mode'),/terpasang/);
 await page.click('#identify');
 await page.locator('#scanError').filter({hasText:'Kuota'}).waitFor();
 assert.ok(await page.isEnabled('#local'));
 assert.equal(await page.textContent('#mode'),'Kuota habis');
 await page.click('#identify');
 await Promise.race([started.promise,once(AbortSignal.timeout(8500),'abort').then(()=>{throw Error('Unggahan tidak diterima')})]);
 await page.click('#cancel');
 await Promise.race([aborted.promise,once(AbortSignal.timeout(8500),'abort').then(()=>{throw Error('Permintaan tidak dibatalkan')})]);
 await page.waitForSelector('#identify:enabled');
 assert.equal(await page.evaluate(()=>localStorage.getItem('flora-v1')),null);
 await page.click('#identify');
 await page.waitForSelector('#save');
 assert.match(await page.textContent('#mode'),/terhubung/);
 assert.match(await page.textContent('#panel'),/92,0%/);
 assert.equal(await page.getAttribute('#panel a','href'),'https://www.gbif.org/species/123');
 assert.equal(calls,3);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('flora-v1'))[0].type),'Pl@ntNet');
 console.log('Identifikasi simulasi lulus untuk JPEG dari Chrome, kuota, pembatalan dan kandidat.');
}

try{
 console.log('Chromium '+browser.version());
 const local=await start('');
 const mock=await start('ui-mock');
 globalThis.fetch=async()=>{throw Error('Layanan eksternal dinonaktifkan dalam pengujian')};
 execFileSync(process.execPath,['build.js',demo]);
 const desktop=await open(local);
 await renderer(desktop);
 await scan(desktop);
 await backups(desktop);
 await desktop.context().close();
 const mobile=await open(pathToFileURL(demo).href,390);
 await renderer(mobile);
 await scan(mobile);
 await mobile.setViewportSize({width:320,height:650});
 await fits(mobile);
 await mobile.context().close();
 const buildWeb=(folder,key)=>execFileSync(process.execPath,['build-web.js',folder],{env:{...process.env,PLANTNET_API_KEY:key}});
 buildWeb(site,'');
 const web=await startWeb();
 buildWeb(keyed,'web-mock');
 const webKeyed=await startWeb(keyed);
 for(const url of [local,web,pathToFileURL(demo).href]){
  const preferences=await open(url);
  await testPreferences(preferences);
  await preferences.context().close();
 }
 for(const width of [1366,390]){
  const page=await open(web,width);
  await website(page,width<760);
  await page.context().close();
  const segment=await open(web,width);
  await testSegmentation(segment,false);
  await segment.context().close();
  const plant=await open(webKeyed,width);
  await testIdentify(plant,'web-mock');
  await fits(plant);
  await plant.context().close();
 }
 await Promise.all([[360,640],[390,664],[412,760]].map(async([width,height])=>{
  const everyday=await open(webKeyed,width,height,true);
  await testEveryday(everyday);
  await everyday.context().close();
 }));
 for(const offline of [false,true]){
  const segment=await open(offline?pathToFileURL(demo).href:local,offline?390:1366);
  await testSegmentation(segment,offline);
  await segment.context().close();
  const measure=await open(offline?pathToFileURL(demo).href:local,offline?390:1366);
  await testMeasurement(measure,offline,useTouch(measure.viewportSize().width));
  await measure.context().close();
  const trials=await open(offline?pathToFileURL(demo).href:local,offline?390:1366);
  await testValidation(trials,offline);
  await trials.context().close();
  const garden=await open(offline?pathToFileURL(demo).href:local,offline?390:1366);
  await testGarden(garden,offline);
  await garden.context().close();
  const timeline=await open(offline?pathToFileURL(demo).href:local,offline?390:1366);
  await testTimeline(timeline,offline);
  await timeline.context().close();
  const weights=await open(offline?pathToFileURL(demo).href:local,offline?390:1366);
  await testWeights(weights,offline);
  await weights.context().close();
  const model=await open(offline?pathToFileURL(demo).href:local,offline?390:1366);
  await testModel(model,offline);
  await model.context().close();
  const forecast=await open(offline?pathToFileURL(demo).href:local,offline?390:1366);
  await testForecast(forecast,offline);
  await forecast.context().close();
 }
 const storage=await open(local);
 await storageFailures(storage);
 await storage.context().close();
 // Screen capture is offered on computers only, so use a narrow window with a mouse.
 const media=await open(local,375,810,false,false);
 await testMedia(media);
 await media.context().close();
 const online=await open(mock);
 await provider(online);
 await online.context().close();
 assert.deepEqual(errors,[]);
 console.log('Semua uji antarmuka lulus.');
}finally{
 await browser.close();
 for(const server of servers){server.close();server.closeAllConnections()}
 await rm(site,{recursive:true,force:true});
 await rm(keyed,{recursive:true,force:true});
 await unlink(demo).catch(e=>{if(e.code!=='ENOENT')throw e});
 await rmdir(temp);
}
