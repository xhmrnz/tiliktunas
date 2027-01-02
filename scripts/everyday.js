import assert from 'node:assert/strict';
import {simulateCamera} from './identify.js';

// The path most people take on a phone: photograph, read the name, add to Garden, record watering.
export async function testEveryday(page){
 const size=page.viewportSize();
 const onScreen=async selector=>{
  const box=await page.locator(selector).first().evaluate(el=>{const r=el.getBoundingClientRect();return [r.top,r.bottom]});
  assert.ok(box[0]>=0&&box[1]<=size.height,selector+' harus terlihat tanpa digulir di '+size.width+'×'+size.height+': '+box);
 };
 const garden=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('flora-garden-v1')));
 const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Halaman melebar melebihi layar');
 await page.route('https://my-api.plantnet.org/**',route=>route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{results:[
  {score:.82,species:{scientificNameWithoutAuthor:'Manihot esculenta',family:{scientificNameWithoutAuthor:'Euphorbiaceae'}},gbif:{id:'3060998'}},
  {score:.05,species:{scientificNameWithoutAuthor:'Plumeria alba'}}]}}));
 await simulateCamera(page);
 await onScreen('#quick');
 assert.equal(await page.locator('#screen').count(),0);
 await page.click('#guide');
 assert.equal(await page.locator('#details .steps li').count(),3);
 assert.equal(await page.isVisible('#guideMarker'),false);
 await page.click('#details .more summary');
 assert.equal(await page.isVisible('#guideMarker'),true);
 await page.keyboard.press('Escape');

 // An uploaded photo puts identification before measuring and technical figures.
 await page.setInputFiles('#file','public/sample0.webp');
 await page.waitForSelector('#identify');
 await onScreen('#identify');
 assert.equal(await page.locator('#panel button').first().getAttribute('id'),'identify');
 assert.equal(await page.isVisible('#segment'),false);
 await page.click('#cancel');

 await page.click('#quick');
 await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2);
 await onScreen('#snap');
 await page.click('#snap');
 await page.waitForSelector('#save');
 assert.equal(await page.textContent('#panel h2'),'Singkong');
 assert.equal(await page.textContent('#panel .verdict'),'Sangat mungkin');
 await onScreen('#panel h2');
 for(const id of ['#segment','#measureEntry','#panel .candidate'])assert.equal(await page.isVisible(id),false);
 assert.match(await page.textContent('#panel .care'),/Umbi mentah beracun/);
 assert.equal(await page.getAttribute('#panel .care a','href'),'https://plants.ces.ncsu.edu/plants/manihot-esculenta/');
 await page.click('#more summary');
 assert.equal(await page.isVisible('#segment'),true);
 assert.match(await page.textContent('#more'),/Skor kecocokan\s*82,0%/);
 assert.equal(await page.textContent('#save'),'Jadikan favorit');
 await page.click('#save');
 assert.equal(await page.textContent('#save'),'Difavoritkan');
 assert.equal(await page.getAttribute('#save','aria-pressed'),'true');
 await fits();

 assert.equal(await page.textContent('#gardenEntry'),'Tambah ke Kebun');
 const [ink,fill]=await page.locator('#gardenEntry').evaluate(el=>{const s=getComputedStyle(el);return [s.color,s.backgroundColor]});
 assert.notEqual(ink,fill,'Tulisan tombol harus terbaca');
 await page.click('#gardenEntry');
 assert.equal(await page.inputValue('#plantName'),'Singkong');
 await page.fill('#waterEvery','2');
 await page.click('#plantSubmit');
 await page.waitForSelector('[data-quick=water]');
 const {plants,links}=await garden();
 assert.deepEqual(links.map(l=>[l.plantId,l.view,l.height]),[[plants[0].id,'other',false]]);
 assert.equal(await page.locator('#gardenPhotos [data-scan]').count(),1);
 assert.match(await page.textContent('.gardenProfile .care'),/Siram saat permukaan tanah sudah kering/);
 await page.evaluate(()=>scrollTo(0,0));
 await onScreen('[data-quick=water]');
 await page.click('[data-quick=water]');
 assert.equal(await page.textContent('[data-quick=water]'),'Disiram hari ini');
 assert.equal(await page.isDisabled('[data-quick=water]'),true);
 assert.equal(await page.isEnabled('[data-quick=feed]'),true);
 assert.deepEqual((await garden()).care.map(c=>[c.type,c.note]),[['water','']]);
 assert.equal(await page.locator('#careRows [data-care]').count(),1);
 await fits();

 // Removing a mistaken tap makes the button available again.
 await page.click('#careRows [data-care]');
 await page.click('#careRemove');
 await page.click('#confirmCareRemove');
 await page.waitForSelector('[data-quick=water]:enabled');
 assert.equal(await page.locator('nav a').count(),3);
 await page.click('nav a[href="#history"]');
 await page.click('#favorites');
 await page.locator('#entries .item').filter({hasText:'Singkong'}).click();
 assert.equal(await page.textContent('#gardenEntry'),'Buka di Kebun');
 console.log('Alur sehari-hari lulus di HP '+size.width+' × '+size.height+'.');
}
