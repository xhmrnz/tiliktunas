globalThis.FloraForecastView=(()=>{
 const decimal=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
 const inputNumber=new Intl.NumberFormat('id-ID',{maximumSignificantDigits:17,useGrouping:false});
 const shortDay=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',timeZone:'UTC'});
 const short=d=>shortDay.format(new Date(d+'T00:00:00Z'));
 const num=v=>v>0&&v<.01?'< 0,01':decimal.format(v);
 const area=v=>num(v)+' cm²';
 const labels={area:'Luas proyeksi (cm²)',shoot:'Tajuk tanpa akar (g)',whole:'Dengan akar (g)'};

 // A mass target can only be translated within a supported area range.
 // Leave this entire plant out, just as on the result screen.
 function resolve(target,plant,rows,latest){
  if(!target)return {};
  if(target.unit==='area')return {threshold:target.value};
  if(!plant.species)return {issue:'Isi spesies di profil untuk menghitung target berat.'};
  const report=FloraScanEstimate.fit(rows(),plant,target.unit);
  if(report.status!=='ready')return {issue:report.status==='insufficient'?
   'Perlu '+FloraModel.minPlants+' tanaman lain dengan spesies dan bagian timbang yang sama. Tersedia '+report.plants+'.':
   'Model dari tanaman lain belum lolos uji. Periksa hasil timbang atau gunakan target luas.'};
  const {minArea,maxArea,slope,intercept}=report.model;
  const threshold=(target.value-intercept)/slope;
  if(!Number.isFinite(threshold)||threshold<minArea||threshold>maxArea)
   return {issue:'Target berat berada di luar rentang model. Coba target luas.'};
  if(latest&&FloraModel.predict(report,latest.value)===null)
   return {issue:'Luas terakhir di luar rentang yang dapat diperkirakan oleh model.'};
  return {threshold,report};
 }

 function reason(f){
  if(f.status==='insufficient')return 'Tambahkan pengukuran dari atas pada '+f.missing+' tanggal berbeda lagi. Gunakan metode kalibrasi yang sama dan pastikan semua daun terlihat.';
  if(f.status==='quality')return f.reason==='edge'?'Tanaman menyentuh tepi foto. Gunakan foto yang memuat seluruh tanaman.':
   f.reason==='method'?'Lima tanggal terakhir perlu memakai metode kalibrasi yang sama.':'Periksa kembali tanggal dan hasil pengukuran.';
  if(f.status==='stale')return 'Pengamatan terakhir sudah terlalu lama. Ukur kembali dari atas untuk memperbarui proyeksi.';
  if(f.status==='flat')return 'Luas terukur belum menunjukkan kenaikan yang konsisten. Tambahkan pengamatan sebelum memperkirakan tanggal.';
  return '';
 }

 function render(root,{plant,photos,preview,date,rows,persist}){
  let target=plant.target||null;
  const points=FloraGrowth.series(photos,'area').slice(-5);
  const today=FloraDays.local();
  const initial=FloraForecast.project(points,{today});
  root.innerHTML='<div class="gardenSubhead"><h2>Proyeksi panen</h2><span class="forecastTag">'+
   (preview?'Simulasi · '+esc(plant.name):'Percobaan')+'</span></div>'+
   '<div class="forecastLayout"><div class="forecastHistory"></div><div class="forecastControls">'+
    '<form id="targetForm"><label>Target panen<select id="targetUnit">'+Object.entries(labels).filter(([u])=>!preview||u==='area')
     .map(([u,t])=>'<option value="'+u+'">'+t+'</option>').join('')+'</select></label>'+
     '<label><span id="targetLabel">Luas (cm²)</span><input id="targetValue" autocomplete="off" inputmode="decimal" maxlength="22" required></label>'+
     button('targetApply',preview?'Coba target':'Simpan target','Check','primary')+
    '</form><p id="targetError" role="alert" hidden></p>'+
    '<div id="targetMessage" role="status"></div>'+
    '<button type="button" id="targetClear" hidden>Hapus target</button>'+
   '</div></div>'+
   '<p class="forecastFoot">Tanggal menunjukkan perkiraan tercapainya target. Periksa kondisi tanaman sebelum panen.</p>';
  const unit=$('#targetUnit'),input=$('#targetValue'),message=$('#targetMessage'),error=$('#targetError');
  const history=root.querySelector('.forecastHistory');
  function unitLabel(){
   $('#targetLabel').textContent=unit.value==='area'?'Luas (cm²)':'Berat (g)';
   input.placeholder=unit.value==='area'?'Mis. 280':'Mis. 150';
  }
  function update(){
   unit.value=target?.unit||'area';
   input.value=target?inputNumber.format(target.value):'';
   unitLabel();
   $('#targetClear').hidden=!target||preview;
   error.hidden=true;
   const {threshold,issue,report}=resolve(target,plant,rows,initial.latest);
   const f=threshold?FloraForecast.project(points,{today,target:threshold}):initial;
   if(f.status==='ready')chart(history,points,f,threshold,report,today,date);
   else history.innerHTML='<div class="forecastWaiting"><b>'+points.length+' dari 5 tanggal pengamatan</b><p>'+reason(f)+'</p></div>';
   const state=issue?'model':f.targetStatus;
   const description=state==='within'?date(f.targetDate):
    state==='beyond'?'Di luar periode proyeksi':
    state==='overdue'?'Perlu pengukuran baru':
    state==='reached'?(report?'Model menunjukkan target tercapai':'Luas target tercapai'):
    state==='model'?'Estimasi berat belum tersedia':target?'Menunggu data':'Belum ada target';
   const detail=issue||(state==='within'?'Perkiraan dari laju luas tajuk pada lima tanggal terakhir.':
    state==='beyond'?'Target belum tercapai hingga '+date(f.series.at(-1).date)+'.':
    state==='overdue'?'Tanggal perkiraan sudah lewat. Periksa tanaman dan ambil foto baru.':
    state==='reached'?'Berdasarkan pengamatan '+date(f.latest.date)+'.':
    target?'Proyeksi baru tersedia bila pengamatan mencukupi.':'Tentukan ukuran yang ingin dicapai untuk melihat perkiraan tanggal.');
   message.dataset.state=state;
   message.innerHTML='<small>'+(target?'Target '+esc(num(target.value))+(target.unit==='area'?' cm²':' g'):'Rencana panen')+
    '</small><strong>'+esc(description)+'</strong><p>'+esc(detail)+'</p>'+
    (report?'<p>Target setara sekitar '+esc(area(threshold))+'. MAE model berat '+esc(num(report.metrics.mae))+' g dari '+report.plants+' tanaman lain.</p>':'');
  }
  function change(next){
   try{
    if(!preview)persist(next);
    target=next;
    update();
    if(!preview)toast(next?'Target panen disimpan.':'Target panen dihapus.');
   }catch(e){error.textContent=e.message;error.hidden=false}
  }
  unit.onchange=()=>{unitLabel();input.value='';input.focus()};
  $('#targetForm').oninput=()=>{error.hidden=true};
  $('#targetForm').onsubmit=e=>{
   e.preventDefault();
   const text=input.value.trim().replace(',','.'),value=Number(text);
   const max=unit.value==='area'?10000000:1000000;
   if(!/^(?:\d+\.?\d*|\.\d+)$/.test(text)||!Number.isFinite(value)||value<=0||value>max){
    error.textContent='Gunakan angka lebih dari 0 hingga '+num(max)+' tanpa pemisah ribuan.';
    error.hidden=false;
    return;
   }
   change({unit:unit.value,value});
  };
  on('targetClear',()=>change(null));
  update();
 }
 function chart(root,points,f,threshold,report,today,date){
  const series=[...points,...f.series],first=series[0].date,last=series.at(-1);
  const end=FloraDays.between(first,last.date);
  const x=d=>FloraDays.between(first,d)/end*1000;
  const max=Math.max(last.value,...points.map(p=>p.value))*1.08;
  const y=v=>200-185*(v/max);
  const line=rows=>rows.map(p=>x(p.date)+','+y(p.value)).join(' ');
  const actual=line(points),future=line(series.slice(4));
  const left=x(f.latest.date)/10;
  const mark=threshold>0&&threshold<=last.value&&threshold>=points[0].value?
   '<line class="forecastGoal" x1="0" x2="1000" y1="'+y(threshold)+'" y2="'+y(threshold)+'"/>':'';
  const dot=p=>'<span class="forecastDot" style="left:'+x(p.date)/10+'%;top:'+y(p.value)/2+'%"></span>';
  const start=f.series.findIndex(p=>p.date>today);
  const index=Math.max(0,start,Math.min(f.horizon-1,6));
  root.innerHTML='<div class="forecastStats"><div><span>Luas terakhir</span><b>'+esc(area(f.latest.value))+'</b></div>'+
    '<div><span>Laju per hari</span><b>+'+esc(area(f.slope))+'</b></div>'+
    '<div><span>Galat rata-rata</span><b>'+esc(area(f.mae))+'</b></div></div>'+
   '<div id="forecastChart"><div class="forecastPlot" aria-hidden="true">'+
    '<div class="forecastZone" style="left:'+left+'%"></div>'+
    '<svg viewBox="0 0 1000 200" preserveAspectRatio="none"><polygon points="0,200 '+actual+' '+x(f.latest.date)+',200" fill="#e3f3de"/>'+
    mark+'<polyline points="'+actual+'"/><polyline class="forecastDash" points="'+future+'"/></svg>'+
    points.map(dot).join('')+'<span id="forecastCursor" class="forecastDot"></span></div>'+
    '<div class="forecastDates"><span>'+short(first)+'</span><span style="left:'+left+'%">'+short(f.latest.date)+'</span><span>'+short(last.date)+'</span></div>'+
    '<div class="forecastLegend"><span>Terukur</span><span>Proyeksi</span>'+(mark?'<span>Target</span>':'')+'</div></div>'+
   '<label class="forecastSlider">Pilih tanggal proyeksi<input type="range" id="forecastDay" min="'+start+'" max="'+(f.horizon-1)+'" value="'+index+'"></label>'+
   '<output id="forecastRead" for="forecastDay"></output>'+
   '<details class="forecastExplain"><summary>Cara menghitung proyeksi</summary><p>Laju dihitung dari lima tanggal terakhir. Garis putus-putus mengikuti laju itu dari luas terakhir hingga '+f.horizon+' hari. Galat membandingkan dua pengamatan terakhir dengan proyeksi dari data sebelumnya. Dua uji belum cukup untuk memastikan akurasi.</p></details>';
  const slider=$('#forecastDay'),cursor=$('#forecastCursor');
  function read(){
   const point=f.series[Number(slider.value)];
   cursor.style.left=x(point.date)/10+'%';
   cursor.style.top=y(point.value)/2+'%';
   const g=report&&FloraModel.predict(report,point.value);
   const text=date(point.date)+' · '+area(point.value)+(g?' · sekitar '+num(g)+' g':'');
   slider.setAttribute('aria-valuetext',text);
   $('#forecastRead').textContent=text;
  }
  slider.oninput=read;
  if(f.targetStatus==='within'&&f.targetDate>today)slider.value=f.series.findIndex(p=>p.date===f.targetDate);
  read();
 }
 return Object.freeze({render});
})();
