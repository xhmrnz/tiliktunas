// Estimates are transient. Every date of the displayed plant is held out.
globalThis.FloraScanEstimate=(()=>{
 const personal=source=>source==='Lokal'||source==='Pl@ntNet';
 const decimal=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
 const grams=n=>(n>0&&n<.01?'< 0,01':decimal.format(n))+' g';
 const parts={shoot:'Tajuk tanpa akar',whole:'Tanaman beserta akar'};

 function fit(rows,plant,part){
  const others=rows.filter(row=>personal(row.features?.top_source)&&row.features.plant_id!==plant.id);
  return FloraModel.train(others,{species:plant.species,part});
 }

 function inspect(data,scans,entry,selectedPart){
  const scan=scans.get(entry.id);
  // The result on screen must still represent the stored photo and area.
  if(!scan||!personal(entry.type)||scan.type!==entry.type||scan.pic!==entry.pic||
     scan.segment?.measurement?.areaCm2!==entry.segment?.measurement?.areaCm2)return {status:'missing'};
  const link=data.links.find(l=>l.scanId===entry.id);
  if(!link)return {status:'unlinked'};
  if(link.view!=='top')return {status:'side'};
  const plant=data.plants.find(p=>p.id===link.plantId);
  if(!plant)return {status:'missing'};
  if(!plant.species?.trim())return {status:'species'};
  const query={plantId:plant.id,date:link.date,topId:entry.id,sideId:null};
  const issue=FloraDataset.pairStatus(query,data.links,scans);
  if(issue!=='ready')return {status:issue};
  const weights=(data.weights||[]).filter(w=>w.plantId===plant.id);
  if(weights.some(w=>w.harvest&&w.date<link.date))return {status:'harvested'};
  const actual=weights.find(w=>w.date===link.date);
  const rows=FloraDataset.rows(data,scans);
  let part=selectedPart;
  if(!part&&actual&&Object.hasOwn(parts,actual.part))part=actual.part;
  if(!part){
   const counts={shoot:new Set(),whole:new Set()};
   for(const row of rows){
    const f=row.features;
    if(f&&personal(f.top_source)&&f.plant_id!==plant.id&&FloraModel.eligible(row,plant.species,f.part)){
     counts[f.part].add(f.plant_id);
    }
   }
   part=counts.whole.size>counts.shoot.size?'whole':'shoot';
  }
  const source={plant,part,date:link.date};
  if(actual&&actual.part===part)return {...source,status:'actual',grams:actual.grams};
  const report=fit(rows,plant,part);
  if(report.status!=='ready')return {...source,status:report.status,report};
  const area=scan.segment.measurement.areaCm2;
  const value=FloraModel.predict(report,area);
  if(value===null){
   const outside=area<report.model.minArea||area>report.model.maxArea;
   return {...source,status:outside?'range':'invalid',report};
  }
  return {...source,status:'estimate',grams:value,report};
 }

 const hints={
  side:'Gunakan foto atas untuk memperkirakan berat.',
  species:'Isi spesies di profil tanaman untuk memperkirakan berat.',
  edge:'Ambil ulang foto atas dengan seluruh tanaman di dalam bingkai.',
  uncalibrated:'Kalibrasi foto atas untuk memperkirakan berat.',
  harvested:'Tanggal foto melewati panen akhir. Periksa galeri tanaman.',
  missing:'Periksa foto di Riwayat dan tautannya di Kebun.',
  storage:'Periksa penyimpanan Riwayat dan Kebun untuk melihat berat.',
  stale:'Data berubah di tab lain. Buka kembali hasil dari Riwayat.',
  weak:'Model belum mengungguli acuan atau trennya tidak positif.',
  degenerate:'Luas pada data latih belum cukup bervariasi.',
  invalid:'Perkiraan tidak positif. Periksa ukuran dan kalibrasi.'
 };
 function hint(root,status){
  root.dataset.status=status;
  const action=document.getElementById('gardenEntry')?.textContent||'Buka di Kebun';
  const text=status==='unlinked'?'Untuk estimasi berat, pilih “'+action+'” dan tautkan foto atas ke profil tanaman.':hints[status]||hints.missing;
  root.textContent=text;
 }
 function render(root,entry,library){
  const {data,issue}=FloraGardenStore.read();
  const history=library.refresh();
  if(issue||history.issue)return hint(root,'storage');
  const scans=new Map(history.records.map(r=>[r.id,r]));
  const initial=inspect(data,scans,entry);
  if(!initial.plant)return hint(root,initial.status);
  const date=new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(initial.date+'T00:00:00Z'));
  root.innerHTML='<div class="scanWeightHead"><b>Berat segar</b><a href="#model">Model berat</a></div>'+
   '<div class="scanWeightPlant"></div><select id="scanWeightPart" aria-label="Bagian tanaman untuk berat segar">'+
   Object.entries(parts).map(([value,text])=>'<option value="'+value+'">'+text+'</option>').join('')+
   '</select><div class="scanWeightResult" role="status"></div>';
  root.querySelector('.scanWeightPlant').textContent=initial.plant.name+' · '+initial.plant.species+' · '+date;
  const select=root.querySelector('select'),result=root.querySelector('.scanWeightResult');
  function draw({status,report,grams:value}){
   root.dataset.status=status;
   const measured=status==='actual';
   if(measured||status==='estimate'){
    result.innerHTML='<div><b>'+(measured?'Hasil timbangan':'Estimasi percobaan')+'</b><strong id="scanWeightOutput"></strong></div><small></small>';
    result.querySelector('strong').textContent=grams(value);
    result.querySelector('small').textContent=measured?'Berat aktual yang dicatat pada tanggal foto.':
     'MAE uji silang '+grams(report.metrics.mae)+' dari '+report.plants+' tanaman lain. Periksa dengan timbangan.';
   }else if(status==='insufficient'){
    result.textContent='Perlu data timbang dari minimal '+FloraModel.minPlants+' tanaman lain untuk spesies dan bagian ini. Tersedia '+report.plants+'.';
   }else if(status==='range'){
    result.textContent='Luas di luar rentang latih '+decimal.format(report.model.minArea)+'–'+decimal.format(report.model.maxArea)+' cm².';
   }else result.textContent=hints[status]||hints.missing;
  }
  select.value=initial.part;
  select.onchange=()=>draw(inspect(data,scans,entry,select.value));
  draw(initial);
 }
 // Do not leave estimates or actual readings visible after another tab edits a source.
 if(typeof window!=='undefined')window.addEventListener('storage',e=>{
  if(e.key!==null&&e.key!=='flora-v1'&&e.key!==FloraGardenStore.key)return;
  const root=document.getElementById('scanEstimate');
  if(root)hint(root,'stale');
 });
 return Object.freeze({fit,inspect,render});
})();
