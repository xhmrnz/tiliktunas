import assert from 'node:assert/strict';

// Always use a fresh Playwright profile. No real photos, garden or site preferences.
export async function testPreferences(page) {
 const expectTheme=theme=>page.waitForSelector('html[data-theme="'+theme+'"]');
 const expectLanguage=lang=>page.waitForSelector('html[lang="'+lang+'"] #language');
 const storage=()=>page.evaluate(()=>[localStorage.getItem('flora-v1'),localStorage.getItem('flora-garden-v1')]);
 const fits=async()=>assert.ok(await page.evaluate(()=>{
  const [logo,nav,tools]=[...document.querySelector('.top').children].map(el=>el.getBoundingClientRect());
  return document.documentElement.scrollWidth<=innerWidth && logo.right<=tools.left &&
   (nav.top>=logo.bottom || (logo.right<=nav.left && nav.right<=tools.left));
 }),'Kontrol tema, bahasa, dan navigasi harus muat di layar');
 const language=async lang=>{
  await page.selectOption('#language',lang);
  await expectLanguage(lang);
 };
 const theme=async value=>page.selectOption('#theme',value);
 await expectLanguage('id');
 assert.equal(await page.inputValue('#theme'),'system');
 await page.emulateMedia({colorScheme:'dark'});
 await expectTheme('dark');
 const dark=await page.locator('body').evaluate(x=>getComputedStyle(x).backgroundColor);
 await theme('light');
 await expectTheme('light');
 assert.notEqual(await page.locator('body').evaluate(x=>getComputedStyle(x).backgroundColor),dark);
 await theme('dark');
 await page.emulateMedia({colorScheme:'light'});
 await expectTheme('dark');
 await language('en');
 await expectTheme('dark');
 assert.equal(await page.inputValue('#theme'),'dark');
 assert.equal(await page.getAttribute('#theme','aria-label'),'Theme');
 assert.equal(await page.title(),'TilikTunas · Identify a plant');
 assert.equal(await page.textContent('#camera'),'Open camera');
 assert.equal(await page.getAttribute('#preview','alt'),'Sample Monstera plant');
 await page.click('#guide');
 assert.match(await page.textContent('#details'),/How to use TilikTunas/);
 await page.keyboard.press('Escape');
 for (const width of [320,390,761,940,1061,1131,1231,1366]) {
  await page.setViewportSize({width,height:820});
  await fits();
 }
 await page.setViewportSize({width:390,height:840});
 await page.getByText('Lettuce',{exact:true}).click();
 await page.locator('#panel').filter({hasText:'Lactuca sativa'}).waitFor();
 await page.click('nav a[href="#history"]');
 await page.selectOption('#filter','Contoh');
 await page.locator('#entries .item').filter({hasText:'Lettuce'}).waitFor();
 const original=await storage();
 assert.equal(JSON.parse(original[0])[0].type,'Contoh');
 await page.reload();
 await expectLanguage('en');
 await expectTheme('dark');
 await page.locator('#entries .item').filter({hasText:'Lettuce'}).waitFor();
 await language('id');
 await page.locator('#entries .item').filter({hasText:'Selada'}).waitFor();
 assert.deepEqual(await storage(),original);
 await theme('system');
 await expectTheme('light');
 await page.emulateMedia({colorScheme:'dark'});
 await expectTheme('dark');
 await language('en');
 await page.click('.brand');
 await page.click('#discover a');
 await fits();
 await page.click('#tools a[href="#model"]');
 await page.click('#modelDemo');
 await page.waitForSelector('#modelEstimate');
 assert.match(await page.textContent('#modelEstimate'),/134\.18 g/);
 await fits();
 await page.click('.brand');
 await page.click('#discover a');
 await page.click('#tools a[href="#forecast/demo"]');
 await page.waitForSelector('#forecastChart');
 assert.match(await page.textContent('#targetMessage'),/280 cm²/);
 await fits();
 await page.click('.brand');
 await page.click('#discover a');
 await page.click('#tools a[href="#validation"]');
 await page.click('#trialDemo');
 await page.waitForSelector('#trialRows button');
 assert.match(await page.textContent('#trialSummary'),/calibration methods/);
 await fits();
 await page.click('nav a[href="#garden"]');
 await page.click('#gardenAdd');
 await page.fill('#plantName','Selada teras');
 await page.fill('#plantSpecies','Lactuca sativa');
 await page.click('#plantSubmit');
 await page.waitForSelector('#gardenDetail');
 assert.match(await page.textContent('#gardenDetail'),/Selada teras/);
 const withGarden=await storage();
 await language('id');
 await page.waitForSelector('#gardenDetail');
 assert.deepEqual(await storage(),withGarden);
 await fits();
 console.log('Tema, bahasa, tata letak dan kompatibilitas Riwayat serta Kebun lulus.');
}
