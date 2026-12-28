// The demo is a presentation-only fixture. It has no garden writes or export path.
globalThis.FloraDatasetView=(()=>{
 const num=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
 const metrics={area_cm2:['Luas proyeksi','cm²'],width_cm:['Lebar','cm'],height_cm:['Tinggi','cm'],age_days:['Umur','hari']};
 const featureLabel=(f,k)=>num.format(f[k])+' '+metrics[k][1];
 function example(){
  const today=FloraDays.local();
  return [95.5,112,101.2,128,145.4,139,180.6,175,210,167.4].map((grams,i)=>{
   const day=FloraDays.shift(today,-Math.floor(i/2)),age=24+i;
   const plant={id:'pot-'+(i+1),name:'Selada '+String.fromCharCode(65+i),species:'Lactuca sativa',planted:FloraDays.shift(day,-age)};
   const weight={id:'demo-'+i,date:day,part:'shoot',harvest:true,grams};
   const status=i===9?'unpaired':i===8?'edge':'ready';
   const features=status==='ready'?{age_days:age,area_cm2:128+15*i,width_cm:14+i*.87,height_cm:i%3?9+i*.6:null}:null;
   return {weight,plant,status,features};
  });
 }
 function render(root,rows,{parts,badge,grams,date,go,edit,plantCount}){
  const demo=rows===null;
  const previous=new Map(Array.from(root.querySelectorAll('select'),el=>[el.id,el.value]));
  if(demo)rows=example();
  const allSpecies=[...new Set(rows.map(r=>r.plant.species).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id'));
  const option=(key,label)=>'<option value="'+esc(key)+'">'+esc(label)+'</option>';
  const menu=(id,description,choices)=>'<select id="'+id+'" aria-label="'+description+'">'+option('',description)+
   choices.map(([key,label])=>option(key,label)).join('')+'</select>';
  const empty=!rows.length;
  root.innerHTML='<div class="gardenBar">'+button('datasetBack','Kebun saya','ArrowRight')+
   (demo?button('exitDatasetDemo','Tutup contoh','X'):button('datasetDemo','Lihat contoh','Eye'))+'</div>'+
   '<div class="dsHeader"><div><h1>Dataset berat</h1><p>Pasangan berat segar dan ukuran tanaman pada hari yang sama.</p></div>'+
   '<div class="dsActions">'+button('datasetModel','Estimasi berat','Sprout')+
   (demo?'':button('datasetCsv','Unduh CSV','Upload','primary'))+'</div></div>'+
   (demo?'<p class="gardenDemoFlag">Contoh simulasi · Semua angka di sini hanya untuk mencoba laporan. Data ini tidak disimpan atau diekspor.</p>':'')+
   (empty?'<div class="dsEmpty"><div>'+icons.Sprout+'<h2>Mulai dari hasil timbangan</h2>'+
    '<p>Di profil tanaman, pilih <b>Catat berat</b>. Masukkan berat segar dalam gram dan pilih foto terukur dari atas pada tanggal yang sama.</p>'+
    button('datasetStart',plantCount?'Pilih tanaman':'Buka Kebun','ArrowRight','primary')+'</div></div>':
    '<div class="dsTools">'+menu('dsSpecies','Semua spesies',allSpecies.map(s=>[s,s]))+
    menu('dsPart','Semua bagian',Object.entries(parts))+
    menu('dsStage','Semua tahap',[['final','Panen akhir'],['other','Sebelum panen akhir']])+
    menu('dsStatus','Semua status',[['ready','Siap ekspor'],['pending','Perlu diperiksa']])+'</div>'+
    '<div id="dsSummary" role="status"></div>'+
    '<div class="dsReview"><section class="gardenPanel"><div class="gardenSubhead"><h2>Berat dan ukuran</h2>'+
     '<select aria-label="Sumbu mendatar" id="dsFeature">'+Object.entries(metrics).map(([k,m])=>option(k,m[0])).join('')+'</select></div>'+
     '<div id="dsPlot"></div></section><section class="gardenPanel dsNotes"><h2>Kesiapan data</h2><div id="dsQuality"></div></section></div>'+
    '<div class="dsTableHead"><h2>Penimbangan</h2><span id="dsTotal"></span></div>'+
    '<div id="datasetRows"></div>'+
    '<p class="dsFoot">'+(demo?'Simulasi ini terpisah dari semua data tanaman pribadi.':
     'Pilih catatan untuk mengubah pasangan foto. CSV hanya berisi baris siap ekspor sesuai filter, termasuk ID, spesies, media tanam dan tanggal. Foto, nama tanaman, lokasi dan catatan pribadi tidak disertakan.')+'</p>');
  on('datasetBack',()=>go());
  on('datasetModel',()=>location.hash=demo?'#model/demo':'#model');
  if(demo)on('exitDatasetDemo',()=>location.hash='#dataset');
  else on('datasetDemo',()=>location.hash='#dataset/demo');
  const download=$('#datasetCsv');
  if(empty){
   download.disabled=true;
   on('datasetStart',()=>go());
   return;
  }
  const filters=[$('#dsSpecies'),$('#dsPart'),$('#dsStage'),$('#dsStatus')];
  const feature=$('#dsFeature'),list=$('#datasetRows');
  for(const el of [...filters,feature]){
   const value=previous.get(el.id);
   if(value&&Array.from(el.options).some(o=>o.value===value))el.value=value;
  }
  let ready=[],subset=[];
  function draw(){
   const [species,part,stage,status]=filters.map(f=>f.value);
   subset=rows.filter(r=>(!species||r.plant.species===species)&&(!part||r.weight.part===part)&&
    (!stage||r.weight.harvest===(stage==='final'))&&(!status||((r.status==='ready')===(status==='ready'))));
   ready=subset.filter(r=>r.status==='ready');
   const harvest=subset.filter(r=>r.weight.harvest);
   const individuals=new Set(ready.map(r=>r.plant.id)).size;
   const sum=harvest.reduce((acc,r)=>acc+r.weight.grams,0);
   if(download){
    download.disabled=!ready.length;
    download.innerHTML=icons.Upload+'Unduh CSV'+(ready.length?' ('+ready.length+')':'');
   }
   $('#dsSummary').innerHTML=[
    ['Siap ekspor',ready.length,'dari '+subset.length+' penimbangan'],
    ['Tanaman unik',individuals,'dalam data siap ekspor'],
    ['Perlu diperiksa',subset.length-ready.length,'belum masuk CSV'],
    ['Berat panen akhir',harvest.length?grams(sum):'—',harvest.length+' tanaman sesuai filter']
   ].map(([label,value,note])=>'<div><span>'+label+'</span><strong>'+esc(value)+'</strong><small>'+note+'</small></div>').join('');
   const issues=['unpaired','edge','uncalibrated','missing','mismatch'].map(k=>{
    const count=subset.filter(r=>r.status===k).length;
    return count?'<div>'+badge(k)+'<b>'+count+'</b></div>':'';
   }).join('');
   const mixed=new Set(ready.map(r=>r.weight.part)).size>1;
   $('#dsQuality').innerHTML='<div>'+badge('ready')+'<b>'+ready.length+'</b></div>'+issues+
    '<p>Gunakan foto atas terkalibrasi. Foto samping opsional dan perlu konfirmasi tinggi. Pastikan seluruh tanaman terlihat di setiap foto yang dipilih.</p>'+
    (mixed?'<p class="warning">Bagian yang ditimbang berbeda. Saring satu bagian sebelum melatih model.</p>':'')+
    '<p>Gunakan <b>weight_g</b> sebagai target. Pisahkan data latih dan uji menurut <b>plant_id</b> agar tanaman yang sama tidak masuk kedua kelompok.</p>';
   $('#dsTotal').textContent=subset.length+' dari '+rows.length+' catatan';
   list.innerHTML=subset.map(({plant,weight:w,status,features:f})=>
    '<button data-weight="'+w.id+'"'+(demo?' disabled':'')+'><span><b>'+esc(plant.name)+'</b><small>#'+esc(plant.id.slice(0,8))+' · '+date(w.date)+'</small></span>'+
    '<span><b>'+esc(grams(w.grams))+'</b><small>'+parts[w.part]+(w.harvest?' · Panen akhir':'')+'</small></span>'+
    '<span class="dsArea">'+(f?featureLabel(f,'area_cm2'):'—')+'<small>Luas proyeksi</small></span>'+
    badge(status)+(demo?'':icons.ChevronRight)+'</button>').join('')||
    '<div class="empty"><h2>Tidak ada catatan yang sesuai</h2>'+button('dsReset','Hapus filter','RotateCcw')+'</div>';
   if(!subset.length)on('dsReset',()=>{filters.forEach(f=>f.value='');draw()});
   plot();
  }
  function plot(){
   const area=$('#dsPlot'),k=feature.value;
   const points=ready.filter(r=>Number.isFinite(r.features[k]));
   if(!points.length){
    area.innerHTML='<p class="dsNoData">'+(ready.length?'Belum ada tinggi terkonfirmasi untuk pilihan ini.':'Belum ada pasangan siap ekspor untuk pilihan ini.')+'</p>';
    return;
   }
   const maxX=points.reduce((v,r)=>Math.max(v,r.features[k]),1)*1.12;
   const maxY=points.reduce((v,r)=>Math.max(v,r.weight.grams),1)*1.12;
   const compact=new Intl.NumberFormat('id-ID',{notation:'compact',maximumFractionDigits:1});
   const axes=(max,i)=>(max>=1000?compact:num).format(max*i/4);
   const dots=points.map((r,i)=>{
    const x=r.features[k]/maxX*100,y=r.weight.grams/maxY*100;
    const desc=r.plant.name+' · '+date(r.weight.date)+' · '+featureLabel(r.features,k)+' · '+grams(r.weight.grams);
    return '<button type="button" style="left:'+x+'%;bottom:'+y+'%" data-point="'+i+'" aria-label="'+esc(desc)+'" title="'+esc(desc)+'"></button>';
   }).join('');
   area.innerHTML='<div class="dsYAxis">Berat segar (g)</div><div class="dsGraph">'+
    '<div class="dsTicks">'+[4,3,2,1,0].map(i=>'<span>'+axes(maxY,i)+'</span>').join('')+'</div>'+
    '<div class="dsDots">'+dots+'</div><div class="dsXTicks">'+[0,1,2,3,4].map(i=>'<span>'+axes(maxX,i)+'</span>').join('')+'</div></div>'+
    '<div class="dsAxis">'+metrics[k][0]+' ('+metrics[k][1]+') · '+points.length+' titik</div><output id="dsReading"></output>';
   function pick(btn){
    if(!btn?.hasAttribute('data-point'))return;
    area.querySelector('[aria-current]')?.removeAttribute('aria-current');
    btn.setAttribute('aria-current','true');
    $('#dsReading').textContent=btn.title;
   }
   const dotsLayer=area.querySelector('.dsDots');
   dotsLayer.addEventListener('focusin',e=>pick(e.target));
   dotsLayer.onclick=dotsLayer.onpointerover=e=>pick(e.target);
   pick(area.querySelector('[data-point]'));
  }
  feature.onchange=plot;
  filters.forEach(f=>f.onchange=draw);
  list.onclick=e=>{
   if(demo)return;
   const id=e.target.closest('[data-weight]')?.dataset.weight;
   const r=rows.find(row=>row.weight.id===id);
   if(r)edit(r.plant,r.weight);
  };
  if(download)download.onclick=()=>{
   if(demo||!ready.length)return;
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([FloraDataset.csv(ready)],{type:'text/csv;charset=utf-8'}));
   a.download='tiliktunas-dataset-berat-'+FloraDays.local()+'.csv';
   a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  draw();
 }
 return Object.freeze({render,example});
})();
