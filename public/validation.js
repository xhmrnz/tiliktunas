// This page only edits the independent reference and field notes. Estimated sizes
// always come from the saved scan, never from a recompressed thumbnail.
function createTrials(library){
 const {samples,stats,csv}=FloraValidation;
 const plant=$('#trialPlantFilter'),method=$('#trialMethod'),axis=$('#trialAxis'),view=$('#trialViewFilter');
 const filters=[plant,method,axis,view];
 const list=$('#trialRows'),download=$('#trialCsv'),start=$('#trialStart'),report=$('#trialReport');
 const date=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
 const numbers=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
 const methods={aruco:'ArUco',manual:'Dua titik'};
 const dimensions={width:'Lebar',length:'Panjang',ruler:'Penggaris'};
 const views={top:'Atas',side:'Samping'};
 let rows=[],selected=[],demo=false,issue=null;

 function metric(n,unit=' cm',signed=false){
  if(!Number.isFinite(n))return '—';
  if(signed&&n!==0&&Math.abs(n)<.005)return '≈ 0'+unit;
  const sign=signed&&n!==0?(n<0?'−':'+'):'';
  return sign+(n&&Math.abs(n)<.005?'< 0,005':numbers.format(Math.abs(n)))+unit;
 }
 const signed=n=>metric(n,' cm',true);
 const numeric=n=>n==null?'':String(n).replace('.',',');
 function illustration(){
  const img=$('#trialPhoto');
  if(!img.getAttribute('src'))img.src=measurementExample().toDataURL('image/jpeg',.82);
  return img.src;
 }
 // An opt-in preview. No sample passes through the write or export paths.
 function example(){
  const pic=illustration();
  return samples([19.8,19.1,20.3,20.5,18.9,19.6].map((widthCm,i)=>({
   id:Date.UTC(2026,4,2,3,30-i*3),type:'Lokal',pic,
   segment:{measurement:{
    method:i%2?'manual':'aruco',widthCm,lengthCm:18.2,areaCm2:224.9,cm:5,
    validation:{axis:'width',actualCm:20},
    field:{plantId:'Selada A',view:'top',light:'natural',distanceCm:40+10*Math.floor(i/2)}
   }}
  })));
 }

 function open(preview=false){
  demo=preview;
  $('#trialSummary').open=false;
  filters.forEach(input=>input.value='');
  refresh();
 }
 function refresh(){
  const data=library.refresh();
  issue=data.issue;
  rows=demo?example():samples(data.records);
  const warning=$('#trialWarning');
  warning.hidden=!issue;
  if(issue)warning.innerHTML=issue==='blocked'?'Izinkan penyimpanan browser untuk membuka data pengukuran.':
   'Sebagian riwayat tidak terbaca. <a href="#history">Tinjau pemulihan di Riwayat</a>';
  report.hidden=!rows.length;
  start.hidden=!!rows.length;
  $('#trialPreview').hidden=!demo;
  download.hidden=$('#trialPrivacy').hidden=demo;
  if(!rows.length){
   illustration();
   list.replaceChildren();
   selected=[];
   return;
  }
  const previous=plant.value;
  const plants=[...new Set(rows.map(r=>r.field.plantId).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'id'));
  plant.replaceChildren(new Option('Semua tanaman',''),...plants.map(id=>new Option(id,id)));
  if(plants.includes(previous))plant.value=previous;
  render();
 }
 function methodTable(){
  const label=['Metode','Foto','MAE','RMSE','MAPE','Bias'];
  const body=Object.entries(methods).filter(([key])=>!method.value||key===method.value).map(([key,title])=>{
   const s=stats(selected.filter(r=>r.method===key));
   return '<tr><th scope="row">'+title+'</th>'+[s.count,metric(s.mae),metric(s.rmse),metric(s.mape,'%'),signed(s.bias)]
    .map((v,i)=>'<td data-label="'+label[i+1]+'">'+esc(v)+'</td>').join('')+'</tr>';
  }).join('');
  $('#trialMethods').innerHTML='<table aria-label="Hasil per metode dalam filter aktif"><thead><tr>'+
   label.map(text=>'<th scope="col">'+text+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>';
 }
 function item(row,max){
  const {entry,field,edge,method,axis,estimate,actual,error,pct}=row;
  const m=entry.segment.measurement;
  const title=field.plantId||entry.results[0].name;
  const subtitle=[views[field.view],field.distanceCm?physicalValue(field.distanceCm):''].filter(Boolean);
  const width=max?Math.abs(error)/max*50:0;
  const bar='<i aria-hidden="true" class="deviation"><i style="width:'+width+'%;'+
   (error<0?'right:50%':'left:50%')+'"></i></i>';
  const part=axis?'<span class="trialDeviation"><b>'+esc(signed(error))+'</b><small>'+esc(metric(pct,'%'))+'</small>'+bar+'</span>':
   '<span class="trialPending">Belum dibandingkan</span>';
  return '<button type="button" data-id="'+entry.id+'"'+(demo||issue?' disabled':'')+'>'+
   '<span class="trialIdentity"><img loading="lazy" src="'+esc(entry.pic)+'" alt=""><span><b>'+esc(title)+'</b><small>'+esc(date.format(entry.id))+'</small>'+
   (edge?'<small class="trialEdge">Area menyentuh tepi</small>':'')+'</span></span>'+
   '<span class="trialSource"><b>'+methods[method]+'</b><small>'+esc(subtitle.join(' · ')||'Acuan '+physicalValue(m.cm))+'</small></span>'+
   '<span class="trialEstimate"><b>'+esc(metric(axis?estimate:m.widthCm))+'</b><small>'+esc(dimensions[axis]||'Lebar')+'</small></span>'+
   '<span class="trialActual"><b>'+esc(metric(actual))+'</b><small>Aktual</small></span>'+part+
   (demo||issue?'':icons.ChevronRight)+'</button>';
 }
 function render(){
  selected=rows.filter(r=>(!plant.value||plant.value===r.field.plantId)&&(!method.value||method.value===r.method)&&
   (!axis.value||axis.value===(r.axis||'pending'))&&(!view.value||view.value===r.field.view));
  const s=stats(selected);
  $('#trialCount').textContent=s.count;
  $('#trialPending').textContent=(selected.length-s.count)+' tanpa pembanding';
  $('#trialMae').textContent=metric(s.mae);
  $('#trialMape').textContent=metric(s.mape,'%');
  $('#trialBias').textContent=signed(s.bias);
  $('#trialTrend').textContent=!s.count?'Belum ada data':Math.abs(s.bias)<.005?'Mendekati nol':
   s.bias>0?'TilikTunas lebih besar':'TilikTunas lebih kecil';
  $('#trialTotal').textContent=selected.length+' dari '+rows.length+' foto';
  $('#trialHint').textContent=!selected.length?'':demo?'Garis tengah berarti estimasi sama dengan ukuran aktual.':
   issue?'Laporan hanya dapat dibaca sampai riwayat dipulihkan.':
   'Pilih foto untuk mengisi ukuran aktual dan kondisi pemotretan. Selisih dihitung dari estimasi dikurangi ukuran aktual.';
  download.disabled=!selected.length;
  $('#trialLabels').hidden=!selected.length;
  methodTable();
  if(!selected.length){
   list.innerHTML='<div class="empty"><h2>Tidak ada foto yang sesuai</h2>'+button('trialReset','Hapus filter','RotateCcw')+'</div>';
   on('trialReset',()=>open(demo));
   return;
  }
  list.innerHTML=selected.map(r=>item(r,s.maxAbs)).join('');
 }

 function form(row){
  const m=row.entry.segment.measurement;
  const options=Object.keys(dimensions).map(key=>'<option value="'+key+'"'+
   (key==='ruler'&&!m.ruler?' disabled':'')+'>'+dimensions[key]+'</option>').join('');
  return '<h2>Validasi ukuran</h2><form id="trialForm" novalidate>'+
   '<div class="trialBrief"><img alt="Pratinjau foto" src="'+esc(row.entry.pic)+'">'+
   '<span><b>'+methods[m.method]+' · '+esc(physicalValue(m.cm))+'</b><small>'+esc(date.format(row.entry.id))+'</small></span></div>'+
   (row.edge?'<p class="warning">Area hijau menyentuh tepi foto. Pastikan seluruh tanaman terlihat.</p>':'')+
   '<p>Bandingkan satu ukuran per foto. Gunakan penggaris pada arah yang sama dengan estimasi.</p>'+
   '<div class="trialFields"><label>Ukuran<select id="trialDimension">'+options+'</select></label>'+
   '<label>Aktual (cm)<input id="trialActual" placeholder="Belum diisi" inputmode="decimal" maxlength="24" aria-describedby="trialDelta"></label></div>'+
   '<p id="trialDelta" role="status"></p>'+
   '<h3>Data lapangan <small>· opsional</small></h3>'+
   '<div class="trialFields">'+
   '<label>ID tanaman<input id="trialPlant" placeholder="Selada-01" maxlength="80" autocomplete="off"></label>'+
   '<label>Sudut foto<select id="trialView"><option value="">Belum diisi</option><option value="top">Atas</option><option value="side">Samping</option></select></label>'+
   '<label>Cahaya<select id="trialLight"><option value="">Belum diisi</option><option value="natural">Alami</option><option value="artificial">Lampu</option><option value="mixed">Campuran</option></select></label>'+
   '<label>Jarak kamera (cm)<input id="trialDistance" placeholder="Belum diisi" inputmode="decimal" maxlength="16"></label></div>'+
   '<p id="trialError" class="warning" role="alert" hidden></p>'+
   '<button type="submit" class="primary" id="trialSubmit">'+icons.Check+'Simpan validasi</button></form>';
 }
 function decimal(input){
  const raw=input.value.trim().replace(',','.');
  if(!raw)return null;
  return /^(?:\d+\.?\d*|\.\d+)$/.test(raw)?Number(raw):NaN;
 }
 function edit(id){
  if(demo||issue)return;
  const row=rows.find(r=>r.entry.id===id);
  if(!row)return toast('Foto sudah tidak tersedia. Periksa Riwayat.');
  const {entry,field}=row,original=entry.segment.measurement;
  modal(form(row));
  const actual=$('#trialActual'),dimension=$('#trialDimension'),plantInput=$('#trialPlant');
  const light=$('#trialLight'),distance=$('#trialDistance'),angle=$('#trialView');
  const result=$('#trialDelta'),error=$('#trialError');
  dimension.value=row.axis||'width';
  actual.value=numeric(row.actual);
  plantInput.value=field.plantId||'';
  light.value=field.light||'';
  angle.value=field.view||'';
  distance.value=numeric(field.distanceCm);
  function preview(){
   const axis=dimension.value;
   const estimate=axis==='ruler'?original.ruler.distanceCm:axis==='length'?original.lengthCm:original.widthCm;
   const n=decimal(actual);
   let detail='';
   if(n>0&&n<=10000)detail=' · Selisih '+signed(estimate-n);
   else if(n===null&&row.axis)detail=' · Jika disimpan, pembanding lama dihapus.';
   result.textContent='Estimasi '+metric(estimate)+detail;
   if(n>0&&n<=10000&&row.axis&&axis!==row.axis)result.textContent+=' · Mengganti pembanding lama.';
  }
  preview();
  dimension.onchange=()=>{
   actual.value=dimension.value===row.axis?numeric(row.actual):'';
   preview();
  };
  actual.oninput=preview;
  function warn(input,text){
   error.textContent=text;
   error.hidden=false;
   input.focus();
   error.scrollIntoView({block:'nearest'});
  }
  $('#trialForm').oninput=()=>error.hidden=true;
  $('#trialForm').onsubmit=e=>{
   e.preventDefault();
   const actualCm=decimal(actual),distanceCm=decimal(distance),plantId=plantInput.value.trim();
   if(actualCm!==null&&!(actualCm>0&&actualCm<=10000))return warn(actual,'Ukuran aktual harus lebih dari 0 dan maksimal 10.000 cm.');
   if(plantId&&!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,39}$/u.test(plantId)){
    return warn(plantInput,'Awali ID dengan huruf atau angka. Gunakan maksimal 40 huruf, angka, spasi, titik, garis bawah atau tanda hubung.');
   }
   if(distanceCm!==null&&!(distanceCm>=.1&&distanceCm<=10000))return warn(distance,'Jarak kamera harus antara 0,1 dan 10.000 cm.');
   const measurement={...original};
   if(actualCm!==null)measurement.validation={axis:dimension.value,actualCm};
   else delete measurement.validation;
   const notes={};
   if(plantId)notes.plantId=plantId;
   if(angle.value)notes.view=angle.value;
   if(light.value)notes.light=light.value;
   if(distanceCm!==null)notes.distanceCm=distanceCm;
   if(Object.keys(notes).length)measurement.field=notes;
   else delete measurement.field;
   const updated={...entry,segment:{...entry.segment,measurement}};
   if(!library.store(updated,true)){
    warn($('#trialSubmit'),$('#toast').textContent);
    return;
   }
   dialog.close();
   refresh();
   const changed=list.querySelector('button[data-id="'+id+'"]');
   if(changed)changed.focus({preventScroll:true});
   toast(changed?'Catatan pengukuran disimpan.':'Tersimpan. Foto tidak lagi sesuai filter aktif.');
  };
 }
 list.onclick=e=>{
  const target=e.target.closest('button[data-id]');
  if(target)edit(Number(target.dataset.id));
 };
 filters.forEach(input=>input.onchange=render);
 download.onclick=()=>{
  if(demo||!selected.length)return;
  const url=URL.createObjectURL(new Blob([csv(selected)],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='tiliktunas-validasi-'+new Date().toISOString().slice(0,10)+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 };
 $('#trialMarker').href=asset('Marker-TilikTunas.pdf');
 on('trialScan',()=>location.hash='#scan');
 on('trialDemo',()=>open(true));
 on('trialExitDemo',()=>open(false));
 return {open,refresh,edit};
}
