// Fits live only on this screen. Navigating away or receiving a storage
// change discards the fit, including any estimate based on the old data.
globalThis.FloraModelView=(()=>{
 const labels={shoot:'Tajuk tanpa akar',whole:'Tanaman beserta akar'};
 const number=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
 const precise=new Intl.NumberFormat('id-ID',{maximumSignificantDigits:6});
 const inputNumber=new Intl.NumberFormat('id-ID',{useGrouping:false,maximumSignificantDigits:17});
 const num=n=>!Number.isFinite(n)?'—':n!==0&&Math.abs(n)<.01?(Math.abs(n)<1e-9?'≈ 0':precise.format(n)):number.format(n);
 const grams=n=>num(n)+' g';
 const area=n=>num(n)+' cm²';
 const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
 function bounds(m){
  const low=Math.ceil(m.minArea*100)/100,high=Math.floor(m.maxArea*100)/100;
  return (low<high?num(low)+'–'+num(high):inputNumber.format(m.minArea)+'–'+inputNumber.format(m.maxArea))+' cm²';
 }
 function simulation(){
  return FloraDatasetView.example().filter(r=>r.status==='ready').map(({weight,plant,features,status})=>({
   plant,weight,status,features:{...features,plant_id:plant.id,species:plant.species,part:weight.part,weight_g:weight.grams}
  }));
 }

 function render(root,garden,date){
  const demo=garden===null;
  const rows=demo?simulation():FloraDataset.rows(garden.data,garden.scans);
  const groups=new Map();
  let skipped=0;
  for(const r of rows){
   const {species,part}=r.features||{};
   if(!FloraModel.eligible(r,species,part)){skipped++;continue}
   if(!groups.has(species))groups.set(species,{shoot:new Set(),whole:new Set()});
   groups.get(species)[part].add(r.features.plant_id);
  }
  const size=s=>Math.max(groups.get(s).shoot.size,groups.get(s).whole.size);
  const species=[...groups.keys()].sort((a,b)=>size(b)-size(a)||a.localeCompare(b,'id'));
  const min=FloraModel.minPlants;
  root.hidden=false;
  root.innerHTML='<div class="gardenBar">'+button('modelBack','Dataset berat','ArrowRight')+
   (demo?button('exitModelDemo','Tutup contoh','X'):button('modelDemo','Coba simulasi','Eye'))+'</div>'+
   '<div class="dsHeader"><div><h1>Estimasi berat</h1><p>Perkirakan berat segar dari luas proyeksi tanaman pada foto atas.</p></div></div>'+
   (demo?'<p class="gardenDemoFlag"><b>Simulasi selada</b> · Model ini dilatih dengan '+rows.length+' tanaman contoh. Data Kebun tetap terpisah dan model simulasi tidak bisa diekspor.</p>':
   !species.length?'<div id="modelEmpty" class="dsEmpty"><div>'+icons.Sprout+'<h2>Kumpulkan hasil timbang</h2>'+
    '<p>Siapkan foto atas terkalibrasi dan berat pada hari yang sama untuk minimal <b>'+min+' tanaman berbeda</b>. Isi spesies di profil. Timbang tajuk tanpa akar atau tanaman beserta akar secara konsisten.</p>'+
    (skipped?'<p>'+skipped+' catatan belum sesuai. Periksa status foto, spesies dan bagian yang ditimbang di dataset.</p>':'')+
    button('modelStart','Buka Kebun','ArrowRight','primary')+'</div></div>':
    '<div class="gardenPanel modelSetup"><label>Spesies<select id="modelSpecies">'+species.map(s=>option(s,s)).join('')+'</select></label>'+
     '<label>Bagian yang ditimbang<select id="modelPart">'+Object.entries(labels).map(([v,t])=>option(v,t)).join('')+'</select></label>'+
     '<div id="modelCount" role="status"></div>'+button('modelTrain','Latih model','Sprout','primary')+'</div>'+
    '<p class="modelHint" id="modelHint"></p>')+
   '<section id="modelResult" aria-label="Hasil model" hidden></section>';
  on('modelBack',()=>location.hash=demo?'#dataset/demo':'#dataset');
  const result=$('#modelResult');
  if(demo){
   on('exitModelDemo',()=>location.hash='#model');
   result.hidden=false;
   return showReport(result,FloraModel.train(rows,{species:species[0],part:'shoot'}),null,date);
  }
  on('modelDemo',()=>location.hash='#model/demo');
  if(!species.length){
   on('modelStart',()=>location.hash='#garden');
   return;
  }
  const s=$('#modelSpecies'),part=$('#modelPart'),train=$('#modelTrain');
  function reset(){
   result.hidden=true;
   result.replaceChildren();
   const plants=groups.get(s.value)[part.value].size;
   const count=rows.filter(row=>FloraModel.eligible(row,s.value,part.value)).length;
   $('#modelCount').innerHTML='<b>'+plants+' tanaman</b><small>'+count+' penimbangan</small>';
   train.disabled=plants<min;
   $('#modelHint').textContent=train.disabled?
    'Perlu '+(min-plants)+' tanaman lagi. Syarat awal percobaan ini adalah '+min+' tanaman berbeda untuk spesies dan bagian yang sama.':
    'Pelatihan mencakup semua pasangan siap ekspor untuk pilihan ini. Filter laporan tidak berlaku di sini. Model hanya aktif di halaman ini.';
  }
  function selectSpecies(){
   const g=groups.get(s.value);
   part.value=g.whole.size>g.shoot.size?'whole':'shoot';
   reset();
  }
  function fit(){
   const report=FloraModel.train(rows,{species:s.value,part:part.value});
   result.hidden=false;
   if(!report.model){
    result.innerHTML='<p class="modelWarning" role="alert">Luas foto belum cukup bervariasi untuk diuji. Periksa ukuran dan tambahkan tanaman dengan luas berbeda.</p>';
    return;
   }
   showReport(result,report,garden,date);
  }
  s.onchange=selectSpecies;
  part.onchange=reset;
  train.onclick=fit;
  selectSpecies();
 }

 function showReport(root,report,garden,date){
  const {model:m,metrics,baseline,plants,count,status}=report;
  const stats=[
   ['mae','Galat regresi',grams(metrics.mae),'Rata-rata mutlak (MAE)'],
   ['baseline','Galat acuan',grams(baseline.mae),'MAE rata-rata berat'],
   ['rmse','RMSE',grams(metrics.rmse),'Peka pada galat besar'],
   ['r2','R²',num(metrics.r2),metrics.r2===null?'Berat tidak bervariasi':'Nilai ideal 1']
  ];
  const ready=status==='ready';
  const formula='Berat (g) ≈ '+precise.format(m.intercept)+(m.slope<0?' − ':' + ')+precise.format(Math.abs(m.slope))+' × luas (cm²)';
  root.innerHTML='<div id="modelStats" role="status">'+stats.map(([key,label,value,help])=>
    '<div><span>'+label+'</span><strong data-metric="'+key+'">'+value+'</strong><small>'+help+'</small></div>').join('')+'</div>'+
   (ready?'':'<p class="modelWarning" role="alert">Estimasi dan ekspor dinonaktifkan. '+
    (m.slope<=0?'Berat tidak meningkat seiring luas pada data ini.':'Galat rata-rata regresi belum lebih kecil dari pembanding.')+
    ' Periksa kalibrasi, bagian yang ditimbang, dan variasi ukuran tanaman.</p>')+
   '<div class="modelReview"><section class="gardenPanel modelGraph"><div class="gardenSubhead"><h2>Hasil uji silang</h2>'+
   '<select id="modelSeries" aria-label="Seri pada grafik"><option value="predicted">Regresi linear</option><option value="baseline">Rata-rata</option></select></div>'+
   '<div id="modelPlot"></div><p>Garis putus-putus menunjukkan perkiraan yang tepat. Pilih titik untuk melihat selisihnya.</p></section>'+
   '<section class="gardenPanel" id="modelTry"></section></div>'+
   '<div class="gardenPanel modelNotes"><div class="gardenSubhead"><h2>Cara membaca hasil</h2>'+
   (garden&&ready?button('modelExport','Unduh model JSON','Upload'):'')+'</div>'+
   '<p>Setiap putaran menyisihkan satu tanaman beserta semua tanggalnya. TilikTunas menguji regresi dan rata-rata berat tanaman lain pada tanaman yang disisihkan. Angka di atas merangkum '+count+' penimbangan dari '+plants+' tanaman. Makin kecil MAE, makin dekat perkiraan dengan timbangan.</p>'+
   '<p>Ini uji internal. Akurasi pada tanaman baru tetap perlu diperiksa dengan timbangan. Galat rata-rata tidak menunjukkan batas kesalahan satu prediksi.</p>'+
   (garden&&ready?'<p>JSON berisi spesies, bagian, koefisien, rentang luas dan ringkasan evaluasi. Foto dan catatan tiap tanaman tetap di Kebun.</p>':'')+
   '<details id="modelDetails"><summary>Rumus dan rincian tiap penimbangan</summary><p>Regresi yang dihitung dari seluruh pilihan memakai rumus berikut dengan koefisien dibulatkan. Setiap titik uji memakai rumus yang dilatih tanpa tanaman itu.</p>'+
   '<div class="modelFormula">'+esc(formula)+'</div><div id="modelTable"></div></details></div>';
  const chart=()=>drawPlot(report.points,$('#modelSeries').value,date);
  $('#modelSeries').onchange=chart;
  chart();
  if(ready)estimator(garden,report,date);
  else $('#modelTry').innerHTML='<h2>Periksa data</h2><p>Untuk mencoba perkiraan berat, gunakan data dengan kemiringan regresi positif dan MAE lebih rendah daripada pembanding.</p>'+
    '<p>Tambahkan pengamatan baru dari tanaman lain dengan teknik pengambilan foto yang sama.</p>';
  if(garden&&ready)on('modelExport',()=>download(report));
  $('#modelDetails').ontoggle=e=>{
   if(e.target.isConnected&&e.target.open&&!$('#modelTable').children.length)table(report.points,date,0);
  };
 }
 function drawPlot(points,key,date){
  const root=$('#modelPlot');
  let min=Infinity,max=-Infinity;
  for(const p of points){
   min=Math.min(min,p.actual,p.predicted,p.baseline);
   max=Math.max(max,p.actual,p.predicted,p.baseline);
  }
  const pad=.09*(max-min)||1;
  min-=pad;
  max+=pad;
  const pos=n=>(n-min)/(max-min)*100;
  const tick=new Intl.NumberFormat('id-ID',{notation:'compact',maximumSignificantDigits:3});
  const ticks=[0,1,2,3,4].map(i=>'<span>'+tick.format(min+i*(max-min)/4)+'</span>');
  // Cap interactive marks on small devices. The table and scores use every row.
  const n=Math.min(points.length,200);
  const dots=Array.from({length:n},(_,i)=>{
   const j=Math.round(i*(points.length-1)/(n-1)),p=points[j];
   const title=p.row.plant.name+' · '+date(p.row.weight.date)+' · Aktual '+grams(p.actual)+' · Perkiraan '+grams(p[key]);
   return '<button type="button" style="left:'+pos(p.actual)+'%;bottom:'+pos(p[key])+'%" data-sample="'+j+'" aria-label="'+esc(title)+'" title="'+esc(title)+'"></button>';
  }).join('');
  root.innerHTML='<div class="dsYAxis">Perkiraan (g)</div><div class="dsGraph">'+
   '<div class="dsTicks">'+[...ticks].reverse().join('')+'</div><div class="dsDots">'+
   '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100 L100 0" stroke="#789482" stroke-width="1.5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/></svg>'+
   dots+'</div><div class="dsXTicks">'+ticks.join('')+'</div></div>'+
   '<div class="dsAxis">Berat aktual (g) · '+n+(n<points.length?' dari '+points.length:'')+' titik</div>'+
   '<output id="modelReading"></output>';
  function choose(target){
   if(!target?.matches('button[data-sample]'))return;
   const p=points[Number(target.dataset.sample)];
   root.querySelector('[aria-current]')?.removeAttribute('aria-current');
   target.setAttribute('aria-current','true');
   $('#modelReading').textContent=target.title+' · Selisih mutlak '+grams(Math.abs(p[key]-p.actual));
  }
  const dotsLayer=root.querySelector('.dsDots');
  dotsLayer.addEventListener('focusin',e=>choose(e.target));
  dotsLayer.onclick=dotsLayer.onpointerover=e=>choose(e.target);
  choose(root.querySelector('[data-sample]'));
 }

 function table(points,date,start){
  const end=Math.min(start+10,points.length);
  $('#modelTable').innerHTML='<table><thead><tr><th>Tanaman</th><th>Aktual</th><th>Regresi</th><th>Rata-rata</th></tr></thead><tbody>'+
   points.slice(start,end).map(({row,actual,predicted,baseline,area:x})=>
    '<tr><td>'+esc(row.plant.name)+'<small>#'+esc(row.plant.id.slice(0,8))+' · '+date(row.weight.date)+' · '+area(x)+'</small></td>'+
    '<td>'+grams(actual)+'</td><td>'+grams(predicted)+'</td><td>'+grams(baseline)+'</td></tr>').join('')+'</tbody></table>'+
    (points.length>10?'<div class="modelPages">'+button('prevModel','Sebelumnya','ArrowRight')+'<span>'+(start+1)+'–'+end+' / '+points.length+'</span>'+button('nextModel','Berikutnya','ArrowRight')+'</div>':'');
  if(points.length>10){
   $('#prevModel').disabled=start===0;
   $('#nextModel').disabled=end===points.length;
   on('prevModel',()=>table(points,date,start-10));
   on('nextModel',()=>table(points,date,end));
  }
 }

 function estimator(garden,report,date){
  const m=report.model,choices=FloraModelData.candidates(garden,report);
  const form=$('#modelTry');
  form.innerHTML='<h2>Coba estimasi</h2><p>'+esc(m.species)+' · '+labels[m.part]+'</p>'+
   '<form id="modelForm">'+
   (choices.length?'<label>Foto tanaman baru<select id="modelScan">'+option('','Masukkan luas sendiri')+
    choices.map(({link,plant,area:x})=>option(link.scanId,plant.name+' · '+date(link.date)+' · '+area(x))).join('')+
    '</select></label><div id="modelPreview" hidden></div>':'')+
   '<label>Luas proyeksi (cm²)<input id="modelArea" inputmode="decimal" autocomplete="off" aria-describedby="modelLimits" placeholder="Masukkan luas"></label>'+
   '<small id="modelLimits">Rentang latih '+bounds(m)+'</small>'+
   button('modelPredict','Hitung estimasi','ArrowRight','primary')+'</form>'+
   '<p class="modelWarning" id="modelError" role="alert" hidden></p>'+
   '<output id="modelEstimate" aria-live="polite" hidden></output>'+
   '<p class="modelFine">'+(garden?'Gunakan foto atas terkalibrasi dari tanaman baru. Estimasi tidak disimpan sebagai berat aktual.':
   'Simulasi ini hanya untuk mencoba alur perhitungan.')+'</p>';
  const input=$('#modelArea'),scan=$('#modelScan'),out=$('#modelEstimate'),error=$('#modelError');
  function clear(){
   out.hidden=error.hidden=true;
   out.textContent=error.textContent='';
  }
  if(scan)scan.onchange=()=>{
   clear();
   const entry=choices.find(v=>String(v.link.scanId)===scan.value);
   const preview=$('#modelPreview');
   preview.hidden=!entry;
   preview.innerHTML=entry?'<img src="'+esc(entry.scan.pic)+'" alt="Foto atas terpilih"><span>'+esc(entry.plant.name)+
    ' · #'+esc(entry.plant.id.slice(0,8))+'<br>'+date(entry.link.date)+'</span>':'';
   input.value=entry?inputNumber.format(entry.area):'';
  };
  input.oninput=()=>{
   clear();
   if(scan){
    scan.value='';
    $('#modelPreview').hidden=true;
   }
  };
  function calculate(){
   clear();
   const raw=input.value.trim().replace(',','.');
   const x=/^(?:\d+\.?\d*|\.\d+)$/.test(raw)?Number(raw):NaN;
   const prediction=FloraModel.predict(report,x);
   if(prediction===null){
    error.textContent=!Number.isFinite(x)||x<=0?'Masukkan luas positif tanpa pemisah ribuan.':
     x<m.minArea||x>m.maxArea?'Luas di luar rentang latih. Gunakan '+bounds(m)+'.':
     'Perkiraan tidak positif. Periksa ukuran dan data latih.';
    error.hidden=false;
    return;
   }
   out.innerHTML='<span>'+(garden?'Estimasi berat segar':'Estimasi simulasi')+'</span> <strong>'+grams(prediction)+'</strong>';
   out.hidden=false;
  }
  $('#modelForm').onsubmit=e=>{e.preventDefault();calculate()};
  if(!garden){input.value='180';calculate()}
 }

 function download(report){
  const json=FloraModelData.serialize(report);
  if(!json)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  a.download='tiliktunas-model-berat-'+FloraDays.local()+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 return Object.freeze({render});
})();
