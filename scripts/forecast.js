import assert from 'node:assert/strict';

// At 10 px/cm, a rectangle 100 px tall and x px wide covers x cm².
// Keep the five observation days relative to local today at every run.
async function seed(page){
 await page.evaluate(()=>{
  const today=FloraDays.local();
  const plant={id:'plot1',name:'Selada teras',species:'Lactuca sativa',
   planted:FloraDays.shift(today,-20),location:'Teras',medium:'Tanah',waterEvery:2,feedEvery:7};
  const canvas=document.createElement('canvas');
  canvas.width=240;
  canvas.height=180;
  const ctx=canvas.getContext('2d');
  const links=[];
  const scans=[100,110,120,130,140].map((width,i)=>{
   const date=FloraDays.shift(today,i-4);
   const id=Date.parse(date+'T08:00:00');
   links.push({scanId:id,plantId:plant.id,date,view:'top',height:false});
   ctx.fillStyle='white';
   ctx.fillRect(0,0,240,180);
   ctx.fillStyle='#249440';
   ctx.fillRect(40,40,width,100);
   const area=width*100;
   return {id,type:'Lokal',saved:true,green:(100*area/(240*180)).toFixed(1),
    pic:canvas.toDataURL('image/jpeg'),results:[{name:'Selada',latin:plant.species}],
    segment:{width:240,height:180,sensitivity:50,area,touchesEdge:false,
     box:{x:40,y:40,width,height:100},colors:{yellowGreen:0,green:area,blueGreen:0},
     measurement:{method:'manual',cm:5,points:[{x:10,y:10},{x:60,y:10}],
      widthCm:width/10,lengthCm:10,areaCm2:width,field:{view:'top'}}}};
  });
  FloraHistory.write(scans);
  FloraGardenStore.read();
  FloraGardenStore.write({version:1,plants:[plant],care:[],links});
 });
}

async function fits(page){
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),
  'Proyeksi panen melebar melebihi layar');
}

export async function testForecast(page,offline){
 const stored=()=>page.evaluate(()=>[localStorage.getItem('flora-garden-v1'),localStorage.getItem('flora-v1')]);
 const garden=async()=>JSON.parse((await stored())[0]);
 const message=async state=>{
  const el=page.locator('#targetMessage[data-state="'+state+'"]');
  await el.waitFor({state:'visible'});
  assert.ok((await el.textContent()).trim());
 };
 async function apply(unit,value,state){
  await page.selectOption('#targetUnit',unit);
  await page.fill('#targetValue',String(value));
  await page.click('#targetApply');
  await message(state);
  await fits(page);
 }

 const before=await stored();
 await page.click('nav a[href="#garden"]');
 await page.click('#gardenDemo');
 await page.waitForSelector('#harvestPlan');
 await page.waitForSelector('#forecastChart');
 await apply('area',260,'within');
 await apply('area',5000,'beyond');
 await apply('area',200,'reached');
 await page.click('#gardenBack');
 assert.deepEqual(await stored(),before,'Simulasi target tidak boleh menyimpan data');

 await seed(page);
 const initial=await stored();
 await page.reload();
 await page.click('#gardenCards button[data-plant="plot1"]');
 await page.waitForSelector('#forecastChart');
 await apply('area',160,'within');
 const target={unit:'area',value:160};
 assert.deepEqual((await garden()).plants[0].target,target);
 await page.click('#plantEdit');
 await page.fill('#plantName','Selada target');
 await page.click('#plantSubmit');
 await message('within');
 assert.deepEqual((await garden()).plants[0].target,target);
 await page.reload();
 await message('within');
 assert.equal(await page.inputValue('#targetUnit'),'area');
 assert.equal(await page.inputValue('#targetValue'),'160');
 await page.click('#plantEdit');
 await page.fill('#plantName','Selada teras baru');
 await page.click('#plantSubmit');
 await page.waitForSelector('dialog',{state:'hidden'});
 await message('within');
 assert.equal((await garden()).plants[0].name,'Selada teras baru');
 assert.deepEqual((await garden()).plants[0].target,target);

 const size=page.viewportSize();
 await page.setViewportSize({...size,width:320});
 await fits(page);
 await page.click('#targetClear');
 assert.equal((await garden()).plants[0].target,undefined);
 await apply('shoot',150,'model');
 assert.deepEqual((await garden()).weights||[],[]);
 assert.equal((await stored())[1],initial[1],'Mengatur target tidak boleh mengubah foto');
 // Five independently labelled plants fit grams = 2 × area + 7.
 await page.evaluate(()=>{
  const data=FloraGardenStore.read().data,scans=FloraHistory.read().records;
  const [original]=scans,plant=data.plants[0];
  data.weights=[];
  for(const width of [100,120,140,160,180]){
   const id='extra'+width,date=FloraDays.local(),scan=structuredClone(original);
   const segment=scan.segment;
   segment.area=segment.colors.green=width*100;
   segment.box.width=width;
   segment.measurement.widthCm=width/10;
   segment.measurement.areaCm2=width;
   scan.id=width;
   scans.push(scan);
   data.plants.push({...plant,id,target:null});
   data.links.push({plantId:id,scanId:width,date,view:'top',height:false});
   data.weights.push({id:'w'+id,plantId:id,date,time:'',part:'shoot',harvest:true,grams:2*width+7,topId:width,sideId:null});
  }
  FloraHistory.write(scans);
  FloraGardenStore.write(data);
 });
 await page.reload();
 await apply('shoot',327,'within');
 assert.match(await page.textContent('#forecastRead'),/160 cm² · sekitar 327 g/);
 await apply('shoot',500,'model');
 await page.setViewportSize(size);
 console.log('Proyeksi panen '+(offline?'HTML luring':'server lokal')+' lulus untuk simulasi, target, profil dan batas model.');
}
