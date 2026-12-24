import assert from 'node:assert/strict';

export async function testMedia(page){
 // Kedua sumber memakai Canvas dan tidak mengakses perangkat asli.
 await page.evaluate(()=>{
  const media=window.testMediaState={next:'allow',tracks:[],requests:[]};
  function stream(screen){
   const canvas=document.createElement('canvas');
   canvas.width=320;
   canvas.height=180;
   const ctx=canvas.getContext('2d');
   const source=canvas.captureStream(15);
   const [track]=source.getVideoTracks();
   media.tracks.push(track);
   ctx.fillStyle=screen?'#2040ef':'#20ef40';
   function draw(){
    if(track.readyState!=='live')return;
    ctx.fillRect(0,0,320,180);
    requestAnimationFrame(draw);
   }
   draw();
   return source;
  }
  function request(screen,options){
   media.requests.push({screen,...options});
   const mode=media.next;
   media.next='allow';
   if(mode==='deny')return Promise.reject(new DOMException('Izin ditolak','NotAllowedError'));
   if(mode==='delay')return new Promise(resolve=>{media.grant=()=>resolve(stream(screen))});
   return Promise.resolve(stream(screen));
  }
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
   getUserMedia:options=>request(false,options),
   getDisplayMedia:options=>request(true,options)
  }});
 });

 const click=id=>page.locator('#'+id).click();
 const permission=mode=>page.evaluate(value=>{window.testMediaState.next=value},mode);
 async function live(id){
  await click(id);
  await page.waitForFunction(()=>{
   const video=document.querySelector('video');
   const track=window.testMediaState.tracks.at(-1);
   return track?.readyState==='live'&&video.srcObject?.getVideoTracks()[0]===track&&video.readyState>=2;
  });
  assert.equal(await page.locator('#flip').isVisible(),id!=='screen');
  assert.equal(await page.locator('#tag span').textContent(),id==='screen'?'Layar aktif':'Kamera aktif');
 }
 async function stopped(){
  const result=await page.evaluate(()=>({
   live:window.testMediaState.tracks.filter(track=>track.readyState==='live').length,
   detached:document.querySelector('video').srcObject===null
  }));
  assert.deepEqual(result,{live:0,detached:true},'Semua track harus berhenti dan video dilepas');
 }
 async function snap(screen){
  await click('snap');
  await page.locator('#crop').waitFor();
  await stopped();
  const photo=await page.locator('#preview').evaluate(img=>{
   const ctx=document.createElement('canvas').getContext('2d');
   ctx.drawImage(img,0,0,1,1);
   const [,green,blue]=ctx.getImageData(0,0,1,1).data;
   return [img.naturalWidth,img.naturalHeight,blue>green];
  });
  assert.deepEqual(photo,[320,180,screen],'Foto harus sesuai dengan sumber yang dipilih');
  await click('cancel');
 }

 await live('camera');
 await live('flip');
 assert.deepEqual(await page.evaluate(()=>window.testMediaState.requests.map(r=>r.video.facingMode.ideal)),['environment','user']);
 assert.equal(await page.evaluate(()=>window.testMediaState.tracks[0].readyState),'ended');
 await snap(false);
 await live('screen');
 await snap(true);
 await live('camera');
 await click('cancel');
 await stopped();

 await live('screen');
 await page.locator('nav a[href="#history"]').click();
 await page.locator('#library').waitFor();
 await stopped();
 await page.locator('nav a[href="#scan"]').click();

 // Pengguna membatalkan kamera, lalu izin lama baru diberikan.
 await permission('delay');
 await click('camera');
 assert.ok(await page.locator('#demoSegment').isHidden(),'Jangan buka segmentasi saat ada permintaan izin');
 await click('cancel');
 await page.evaluate(()=>window.testMediaState.grant());
 await stopped();
 assert.ok(await page.locator('#camera').isVisible());

 // Pengguna menghentikan berbagi melalui kontrol browser.
 await live('screen');
 await page.evaluate(()=>{
  const track=window.testMediaState.tracks.at(-1);
  track.stop();
  track.dispatchEvent(new Event('ended'));
 });
 await page.locator('#camera').waitFor();
 await stopped();

 for(const [id,message] of [['camera',/kamera ditolak/i],['screen',/layar dibatalkan/i]]){
  await permission('deny');
  await click(id);
  await page.locator('#toast').filter({hasText:message}).waitFor();
  assert.ok(await page.locator('#upload').isVisible());
  await stopped();
 }
 const requests=await page.evaluate(()=>window.testMediaState.requests);
 assert.ok(requests.every(r=>r.audio===false),'Media harus diminta tanpa audio');
 assert.ok(requests.some(r=>r.screen&&r.video===true),'Berbagi layar harus meminta video');
 console.log('Media simulasi lulus untuk kamera, layar, foto, izin dan penghentian track.');
}
