// A plant has its own stable identity. A scan stays in FloraHistory and can be
// attached to one profile at a time. Missing photos can return after a backup import.
function createGarden(library){
 const store=FloraGardenStore;
 const {local,between,shift,schedule}=FloraDays;
 const dateFormat=new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeZone:'UTC'});
 const date=d=>dateFormat.format(new Date(d+'T00:00:00Z'));
 const newest=(a,b)=>b.date.localeCompare(a.date);
 const kinds={water:'Penyiraman',feed:'Pemupukan'};
 const views={top:'Atas',side:'Samping',other:'Lainnya'};
 const list=$('#gardenList'),detail=$('#gardenDetail'),notice=$('#gardenNotice');
 const add=$('#gardenAdd'),cards=$('#gardenCards'),query=$('#gardenSearch'),filter=$('#gardenFilter');
 const file=$('#gardenFile'),start=$('#gardenStart');
 let data,seenDay,scans=new Map(),selected=null,preview=false,target=null;
 const stamp=day=>day<local()?day:local();
 const replace=(items,item,key='id')=>[item,...items.filter(x=>x[key]!==item[key])];
 const input=id=>$('#'+id).value.trim();
 const options=(items,active)=>items.map(([id,label])=>'<option value="'+esc(id)+'"'+(id===active?' selected':'')+'>'+esc(label)+'</option>').join('');
 const field=(id,label,value='',attrs='')=>'<label>'+label+'<input id="'+id+'" value="'+esc(value)+'" '+attrs+'></label>';
 const select=(id,label,choices,active)=>'<label>'+label+'<select id="'+id+'">'+options(choices,active)+'</select></label>';
 const dayField=(id,label,value,from='1900-01-01')=>field(id,label,value,'type="date" min="'+from+'" max="'+local()+'" required');
 const errorArea='<p class="warning" id="gardenError" role="alert" hidden></p>';
 const weighing=createWeights({state:()=>({data,scans}),save,form,field,select,dayField,confirmAction,date,renderPlant,go});
 const shortId=p=>p.id.slice(0,8);
 const avatar=(entry,cls='')=>'<span class="gardenAvatar '+cls+'">'+(entry?
  '<img loading="lazy" alt="" src="'+esc(entry.pic)+'">':icons.Sprout)+'</span>';

 function go(id='',replacePage=false){
  history[replacePage?'replaceState':'pushState'](null,'',id?'#garden/'+id:'#garden');
  route();
 }
 function warn(e){
  const p=$('#gardenError');
  if(!p||!dialog.open)return toast(e.message);
  p.textContent=e.message;
  p.hidden=false;
  p.scrollIntoView({block:'nearest'});
 }
 function save(next){
  if(preview)throw Error('Contoh tidak dapat diubah.');
  data=store.write(next);
  dialog.close();
 }
 function form(title,body,id,label,submit){
  modal('<h2>'+title+'</h2><form id="gardenForm">'+body+errorArea+
   '<button id="'+id+'" class="primary" type="submit">'+icons.Check+label+'</button></form>');
  const f=$('#gardenForm');
  f.oninput=()=>$('#gardenError').hidden=true;
  f.onsubmit=e=>{
   e.preventDefault();
   try{submit()}catch(error){warn(error)}
  };
 }
 function confirmAction(title,body,id,label,action){
  modal('<h2>'+title+'</h2><p>'+body+'</p>'+errorArea+
   button(id,label,'Check','gardenConfirm primary'));
  on(id,()=>{try{action()}catch(e){warn(e)}});
 }
 function reminder(d){
  if(d.days===0)return 'Hari ini';
  if(d.days<0)return 'Lewat '+(-d.days)+' hari';
  return d.days===1?'Besok':date(d.date);
 }
 function summary(p){
  const logs=data.care.filter(c=>c.plantId===p.id).sort(newest);
  const harvest=data.weights?.find(w=>w.plantId===p.id&&w.harvest);
  const plan=harvest?[]:schedule(p,logs,seenDay);
  const photos=data.links.filter(l=>l.plantId===p.id).sort(newest)
   .map(link=>({link,entry:scans.get(link.scanId)}));
  const visible=photos.filter(photo=>photo.entry);
  return {p,logs,plan,photos,visible,harvest,age:between(p.planted,harvest?.date||seenDay),due:plan.some(d=>d.days<=0)};
 }
 function renderList(){
  const term=query.value.trim().toLowerCase();
  const all=data.plants.map(summary);
  const shown=all.filter(({p,due,harvest})=>(!filter.value||(filter.value==='due'?due:harvest))&&
   [p.name,p.species,p.location,p.medium,p.id].some(v=>v.toLowerCase().includes(term)));
  const due=all.filter(p=>p.due).length;
  $('#title').textContent='Kebun saya';
  $('#intro').textContent=all.length?all.length+' tanaman · '+(due?due+' perlu perawatan':'Tidak ada jadwal yang jatuh tempo'):
   'Pantau pertumbuhan dan perawatan setiap tanaman.';
  start.hidden=!!all.length;
  query.hidden=filter.hidden=!all.length;
  $('#gardenExport').hidden=!all.length;
  $('#gardenCount').hidden=!all.length||shown.length===all.length;
  $('#gardenCount').textContent=shown.length+' dari '+all.length+' tanaman';
  add.hidden=false;
  if(all.length)$('.heading').append(add);
  else $('#gardenDemo').before(add);
  if(!all.length){
   cards.replaceChildren();
   return;
  }
  if(!shown.length){
   cards.innerHTML='<div class="empty"><h2>Tidak ada tanaman yang sesuai</h2>'+button('gardenReset','Hapus filter','RotateCcw')+'</div>';
   on('gardenReset',()=>{query.value=filter.value='';renderList()});
   return;
  }
  cards.innerHTML=shown.map(({p,age,plan,visible,due,harvest})=>{
   const next=plan[0];
   return '<button data-plant="'+p.id+'">'+avatar(visible[0]?.entry,'cardPhoto')+
    '<span class="gardenCardBody"><span class="gardenCardTitle"><b>'+esc(p.name)+'</b>'+icons.ChevronRight+'</span>'+
    '<small>'+esc([p.species,p.location].filter(Boolean).join(' · ')||'ID '+shortId(p))+'</small>'+
    '<span class="gardenMeta">'+age+' hari · '+visible.length+' foto · #'+shortId(p)+'</span>'+
    '<span class="gardenNext'+(due?' due':'')+'">'+(harvest?icons.Check+'Panen · '+weighing.grams(harvest.grams):next?icons[next.type==='water'?'Droplets':'Leaf']+
     kinds[next.type]+' · '+reminder(next):'Belum ada jadwal')+'</span></span></button>';
  }).join('');
 }
 function plantForm(p,entry){
  const m=entry?.segment?.measurement;
  const common=entry?.type==='Pl@ntNet'?entry.results[0]:null;
  const every='type="number" min="0" max="365" step="1" inputmode="numeric" placeholder="Nonaktif"';
  form(p?'Ubah profil':'Tambah tanaman',
   '<div class="gardenFields">'+field('plantName','Nama tanaman *',p?.name??m?.field?.plantId??common?.name??'','required maxlength="60" placeholder="Selada pot A"')+
   dayField('plantDate','Tanggal tanam *',p?.planted||stamp(local(entry?.id)))+'</div>'+
   field('plantSpecies','Spesies',p?.species??common?.latin??'','maxlength="80" placeholder="Lactuca sativa"')+
   '<div class="gardenFields">'+field('plantLocation','Lokasi',p?.location,'maxlength="80" placeholder="Teras"')+
   field('plantMedium','Media tanam',p?.medium,'maxlength="80" placeholder="Tanah"')+'</div>'+
   '<h3>Pengingat di Kebun</h3><p>Isi jeda hari sejak perawatan terakhir atau tanggal tanam. Kosongkan untuk menonaktifkan.</p>'+
   '<div class="gardenFields">'+field('waterEvery','Siram tiap (hari)',p?.waterEvery||'',every)+
   field('feedEvery','Pupuk tiap (hari)',p?.feedEvery||'',every)+'</div>',
   'plantSubmit',p?'Simpan perubahan':'Simpan tanaman',()=>{
    const plant={...p,id:p?.id||crypto.randomUUID(),name:input('plantName'),species:input('plantSpecies'),planted:input('plantDate'),
     location:input('plantLocation'),medium:input('plantMedium'),waterEvery:Number(input('waterEvery')),feedEvery:Number(input('feedEvery'))};
    save({...data,plants:replace(data.plants,plant)});
    go(plant.id,!!p);
    if(entry&&scans.has(entry.id))linkForm(selected,null,entry.id);
    else toast(p?'Profil tanaman diperbarui.':'Tanaman ditambahkan ke Kebun.');
   });
 }
 function deletePlant(p){
  confirmAction('Hapus tanaman?',esc(p.name)+' beserta '+data.care.filter(c=>c.plantId===p.id).length+
   ' catatan perawatan dan '+(data.weights||[]).filter(w=>w.plantId===p.id).length+' catatan berat akan dihapus dari Kebun. Semua foto tetap ada di Riwayat.',
   'confirmPlantDelete','Hapus tanaman',()=>{
    save({...data,plants:data.plants.filter(item=>item.id!==p.id),care:data.care.filter(c=>c.plantId!==p.id),
     links:data.links.filter(l=>l.plantId!==p.id),weights:(data.weights||[]).filter(w=>w.plantId!==p.id)});
    go('',true);
    toast('Tanaman dihapus. Foto asli tetap di Riwayat.');
   });
 }
 function careForm(p,event,type='water'){
  form(event?'Ubah perawatan':'Catat perawatan',
   '<div class="gardenFields">'+select('careType','Jenis',Object.entries(kinds),event?.type||type)+
   dayField('careDate','Tanggal',event?.date||local(),p.planted)+'</div>'+
   field('careNote','Catatan',event?.note,'maxlength="180" placeholder="Misalnya, 200 ml pada pagi hari"'),
   'careSubmit','Simpan perawatan',()=>{
    const item={id:event?.id||crypto.randomUUID(),plantId:p.id,type:input('careType'),date:input('careDate'),note:input('careNote')};
    save({...data,care:replace(data.care,item)});
    renderPlant();
    toast('Perawatan disimpan.');
   });
  if(event){
   $('#details').insertAdjacentHTML('beforeend',button('careRemove','Hapus catatan','Trash2','gardenDanger'));
   on('careRemove',()=>confirmAction('Hapus catatan?',kinds[event.type]+' pada '+date(event.date)+' akan dihapus. Jadwal akan dihitung ulang.',
    'confirmCareRemove','Hapus catatan',()=>{
     save({...data,care:data.care.filter(c=>c.id!==event.id)});
     renderPlant();
    }));
  }
 }

 function pickable(){
  const used=new Set(data.links.map(l=>l.scanId));
  return [...scans.values()].filter(s=>!used.has(s.id));
 }
 function unlink(link){
  const detached=weighing.detach(link.scanId);
  confirmAction('Lepas foto?', 'Foto akan dikeluarkan dari galeri dan grafik tanaman. Hasil pemindaian tetap di Riwayat.'+
   (detached?' Tautan ke penimbangan juga akan dilepas. Berat aktual tetap tersimpan.':''),
   'confirmUnlink','Lepas foto',()=>{
    save({...data,links:data.links.filter(l=>l.scanId!==link.scanId),weights:detached||data.weights});
    renderPlant();
    toast('Tautan foto dilepas.');
   });
 }
 function linkForm(p,link=null,requestedId){
  if(link&&!scans.has(link.scanId))return unlink(link);
  const choices=link?[scans.get(link.scanId)]:pickable();
  if(!choices.length){
   modal('<h2>Tautkan foto</h2><p>Belum ada foto pribadi yang bisa ditautkan. Simpan hasil pemindaian baru atau lepas foto dari tanaman lain.</p>'+
    button('gardenScanNow','Buka pemindai','ScanLine','gardenConfirm primary'));
   return on('gardenScanNow',()=>scanFor(p));
  }
  const chosen=choices.find(r=>r.id===requestedId)||choices[0];
  const choicesText=choices.map((entry,i)=>{
   const m=entry.segment?.measurement;
   return [entry.id,(i+1)+'. '+date(local(entry.id))+' · '+(m?.field?.plantId||entry.results[0].name)+(m?' · '+physicalValue(m.widthCm):'')];
  });
  form(link?'Foto pengamatan':'Tautkan foto',
   (link?'':select('linkScan','Foto dari Riwayat',choicesText,chosen.id))+
   '<div class="gardenPreview"><img id="linkImage" alt="Pratinjau pemindaian"><span id="linkCaption"></span></div>'+
   '<div class="gardenFields">'+dayField('linkDate','Tanggal foto',local(),p.planted)+
   select('linkView','Sudut foto',Object.entries(views),'other')+'</div>'+
   '<label class="gardenCheck" hidden><input id="linkHeight" type="checkbox">Garis penggaris mengukur tinggi dari pangkal ke pucuk</label>'+
   '<p id="linkHint"></p>','linkSubmit',link?'Simpan perubahan':'Tautkan foto',()=>{
    const next={plantId:p.id,scanId:entry.id,date:input('linkDate'),view:view.value,
     height:view.value==='side'&&!!entry.segment?.measurement?.ruler&&height.checked};
    const detached=link&&(link.view!==next.view||link.height!==next.height||link.date!==next.date)&&weighing.detach(link.scanId);
    function commit(){
     save({...data,links:replace(data.links,next,'scanId'),weights:detached||data.weights});
     renderPlant();
     toast(link?'Foto pengamatan diperbarui.':'Foto ditautkan ke '+p.name+'.');
    }
    if(detached)return confirmAction('Lepas dari penimbangan?', 'Perubahan ini akan melepas foto dari catatan berat. Berat aktual tetap tersimpan. Periksa kembali pasangan foto sebelum ekspor.','confirmWeightDetach','Ubah foto dan lepas tautan',commit);
    commit();
   });
  const view=$('#linkView'),height=$('#linkHeight');
  let entry;
  function hint(){
   const m=entry.segment?.measurement;
   const canRecordHeight=view.value==='side'&&!!m?.ruler;
   height.parentElement.hidden=!canRecordHeight;
   $('#linkHint').textContent=!m?'Foto tanpa ukuran dalam cm hanya muncul di galeri.':
    view.value==='top'?'Grafik memakai lebar, panjang dan luas proyeksi dari foto atas.':
    view.value==='other'?'Pilih atas atau samping untuk menyertakan ukuran di grafik.':
    canRecordHeight?'Centang hanya jika jarak '+physicalValue(m.ruler.distanceCm)+' adalah tinggi tanaman.':
    'Grafik tinggi memerlukan garis penggaris pada foto samping.';
  }
  function previewScan(scan){
   entry=scan;
   const m=entry.segment?.measurement;
   $('#linkImage').src=entry.pic;
   $('#linkCaption').textContent=[m?.field?.plantId,entry.results[0].name,
    m?physicalValue(m.widthCm)+' × '+physicalValue(m.lengthCm):'Tanpa ukuran'].filter(Boolean).join(' · ');
   $('#linkDate').value=link?.date||stamp(local(entry.id));
   view.value=link?.view||m?.field?.view||'other';
   height.checked=!!link?.height;
   hint();
  }
  view.onchange=hint;
  previewScan(chosen);
  if(link){
   $('#details').insertAdjacentHTML('beforeend','<div class="gardenActions">'+button('openGardenScan','Buka hasil','ArrowUpRight')+
    button('unlinkPhoto','Lepas foto','X','gardenDanger')+'</div>');
   on('unlinkPhoto',()=>unlink(link));
   on('openGardenScan',()=>{
    history.pushState(null,'','#scan');
    route();
    show(entry);
    stage.scrollIntoView({block:'nearest'});
   });
  }else $('#linkScan').onchange=e=>previewScan(scans.get(Number(e.target.value)));
 }
 function scanFor(p){
  history.pushState(null,'','#scan');
  route();
  target=p;
  $('#intro').textContent='Foto untuk '+p.name+'. Simpan hasil pemindaian lalu pilih Tautkan ke tanaman.';
  window.scrollTo(0,0);
 }
 function fromScan(id){
  const preferred=target?.id;
  go();
  const entry=scans.get(id);
  if(!entry||!notice.hidden)return toast('Periksa penyimpanan Kebun dan Riwayat.');
  const link=data.links.find(l=>l.scanId===id);
  if(link)return go(link.plantId,true);
  if(preferred&&data.plants.some(p=>p.id===preferred)){
   go(preferred,true);
   return linkForm(selected,null,id);
  }
  if(!data.plants.length)return plantForm(null,entry);
  const matches=data.plants.map(p=>[p.id,p.name+' · '+(p.location||p.species||date(p.planted))+' · #'+shortId(p)]);
  form('Pilih tanaman',select('targetPlant','Profil tujuan',matches,matches[0][0]),'pickPlant','Lanjutkan',()=>{
   const plantId=input('targetPlant');
   go(plantId,true);
   linkForm(selected,null,id);
  });
  $('#details').insertAdjacentHTML('beforeend',button('newFromScan','Buat tanaman baru','Sprout','gardenConfirm'));
  on('newFromScan',()=>plantForm(null,entry));
 }
 function renderPlant(){
  const p=selected;
  const {logs,photos,visible,plan,age,harvest}=summary(p);
  list.hidden=add.hidden=true;
  detail.hidden=false;
  $('.heading').hidden=true;
  const cover=visible[0]?.entry;
  const frames=FloraSequence.order(visible,p.id);
  const scheduleHtml=plan.map(d=>'<div class="gardenSchedule'+(d.days<=0?' due':'')+'">'+
   icons[d.type==='water'?'Droplets':'Leaf']+'<span>'+kinds[d.type]+'<small>Tiap '+d.every+' hari</small></span>'+
   '<strong>'+reminder(d)+'</strong></div>').join('');
  const actions=preview?'':button('plantEdit','Ubah profil','SlidersHorizontal')+
   '<button id="plantDelete" aria-label="Hapus tanaman" title="Hapus tanaman" class="gardenDanger">'+icons.Trash2+'</button>';
  const info=[p.location,p.medium].map((v,i)=>v?row(i?'Media':'Lokasi',v):'').join('');
  const gallery=photos.map(({entry,link})=>{
   const label=entry?views[link.view]+(link.height?' · Tinggi':''):'Foto tidak tersedia';
   return '<button type="button" data-scan="'+link.scanId+'"'+(preview?' disabled':'')+'>'+avatar(entry)+
    '<span><b>'+date(link.date)+'</b><small>'+label+'</small></span></button>';
  }).join('');
  const events=logs.map(c=>'<button type="button" data-care="'+c.id+'"'+(preview?' disabled':'')+'>'+
   icons[c.type==='water'?'Droplets':'Leaf']+'<span><b>'+kinds[c.type]+'</b><small>'+date(c.date)+'</small>'+
   (c.note?'<span>'+esc(c.note)+'</span>':'')+'</span>'+(preview?'':icons.ChevronRight)+'</button>').join('');
  detail.innerHTML='<div class="gardenBar"><button id="gardenBack">'+icons.ArrowRight+(preview?'Tutup contoh':'Semua tanaman')+
   '</button>'+FloraTimeline.actions(frames)+actions+'</div>'+
   (preview?'<p class="gardenDemoFlag">Contoh kebun · Foto dan angka simulasi ini tidak disimpan.</p>':'')+
   '<div class="gardenGrid"><section class="gardenPanel gardenProfile">'+avatar(cover,'profilePhoto')+
    '<h1>'+esc(p.name)+'</h1><p>'+esc(p.species||'Spesies belum diisi')+'</p>'+
    '<div class="gardenMeta">#'+shortId(p)+' · '+age+(harvest?' hari saat panen':' hari sejak tanam')+'</div>'+
    row('Tanggal tanam',date(p.planted))+info+
    (harvest?'<p class="weightHarvestFlag">'+icons.Check+'Panen akhir · '+date(harvest.date)+' · '+weighing.grams(harvest.grams)+'</p>':
     scheduleHtml||'<p class="gardenMuted">Atur pengingat siram dan pupuk di Ubah profil.</p>')+'</section>'+
   '<div class="gardenPanel" id="growth"></div>'+
   (harvest?'':'<section class="gardenPanel" id="harvestPlan" aria-label="Proyeksi panen"></section>')+
   '<section class="gardenPanel" id="weightPanel" aria-label="Berat dan panen"></section>'+
   '<section class="gardenPanel gardenGallery"><div class="gardenSubhead"><h2>Galeri foto</h2>'+
    (preview?'':button('gardenLink','Tautkan foto','Image'))+'</div>'+
    (!gallery?'<p>Hubungkan foto dari Riwayat ke tanaman ini. Catat tanggal foto dan sudut pengambilan.</p>':'')+
    (frames.length===1?'<p class="gardenTimeNote">Tautkan satu lagi foto dari sudut yang sama pada tanggal berbeda untuk membuka timelapse dan perbandingan.</p>':'')+
    (photos.length!==visible.length?'<p class="warning">Sebagian foto tidak ditemukan. Impor cadangan Riwayat atau pilih foto untuk melepas tautannya.</p>':'')+
    '<div id="gardenPhotos">'+gallery+'</div></section>'+
   '<section class="gardenPanel gardenCare"><div class="gardenSubhead"><h2>Perawatan</h2>'+
    (preview?'':button('careAdd','Catat','Droplets'))+'</div>'+
    '<div id="careRows">'+(events||'<p>Belum ada catatan penyiraman atau pemupukan.</p>')+'</div></section></div>';
  FloraGrowth.render($('#growth'),visible);
  weighing.profile(p,preview);
  if(!harvest)FloraForecastView.render($('#harvestPlan'),{
   plant:p,photos:visible,preview,date,rows:()=>preview?[]:FloraDataset.rows(data,scans),
   persist:target=>{
    if(preview)return;
    const plant={...selected,target};
    save({...data,plants:replace(data.plants,plant)});
    selected=data.plants.find(item=>item.id===plant.id);
   }
  });
  if($('#openTimeline'))on('openTimeline',()=>FloraTimeline.open(frames,p.name,preview));
  if($('#openComparison'))on('openComparison',()=>FloraTimeline.open(frames,p.name,preview,true));
  on('gardenBack',()=>go());
  if(preview)return;
  if(!$('#growthMetric')){
   $('#growth').insertAdjacentHTML('beforeend','<div class="gardenGuide">'+
    '<div>'+icons.Focus+'<span><b>Ambil foto dengan acuan</b><small>Letakkan marker atau penggaris sejajar dengan tanaman.</small></span></div>'+
    '<div>'+icons.ScanLine+'<span><b>Pilih Ukur tanaman</b><small>Kalibrasi, pilih Gunakan hasil, lalu simpan analisis.</small></span></div>'+
    '<div>'+icons.Sprout+'<span><b>Tautkan ke tanaman</b><small>Isi tanggal dan sudut foto. Ulangi pada hari lain.</small></span></div>'+
    '</div>'+button('firstGardenScan','Pindai tanaman ini','Camera','primary'));
   on('firstGardenScan',()=>scanFor(p));
  }
  on('plantEdit',()=>plantForm(selected));
  on('plantDelete',()=>deletePlant(p));
  on('careAdd',()=>careForm(p));
  on('gardenLink',()=>linkForm(p));
  if($('#growthMetric')){
   $('#gardenPhotos').insertAdjacentHTML('afterend',button('nextGardenScan','Pindai tanaman ini','Camera'));
   on('nextGardenScan',()=>scanFor(p));
  }
  $('#careRows').onclick=e=>{
   const b=e.target.closest('[data-care]');
   if(b)careForm(p,logs.find(c=>c.id===b.dataset.care));
  };
  $('#gardenPhotos').onclick=e=>{
   const b=e.target.closest('[data-scan]');
   if(b)linkForm(p,photos.find(o=>o.link.scanId===Number(b.dataset.scan)).link);
  };
 }

 function open(id,retainFilter=false){
  const saved=store.read();
  const historyState=library.refresh();
  data=saved.data;
  seenDay=local();
  preview=false;
  selected=data.plants.find(p=>p.id===id);
  scans=new Map(historyState.records.filter(r=>r.type!=='Contoh').map(r=>[r.id,r]));
  detail.hidden=true;
  detail.replaceChildren();
  $('#datasetView').hidden=true;
  $('#datasetView').replaceChildren();
  $('#modelView').hidden=true;
  $('#modelView').replaceChildren();
  list.hidden=!!saved.issue;
  notice.hidden=!saved.issue&&!historyState.issue;
  notice.className='warning';
  $('.heading').hidden=false;
  $('#title').textContent='Kebun saya';
  $('#intro').textContent='Profil dan perawatan tanaman di browser ini.';
  if(saved.issue){
   add.hidden=true;
   notice.innerHTML=saved.issue==='blocked'?'Izinkan penyimpanan browser untuk menggunakan Kebun.':
    'Data kebun tidak dapat dibaca. Salinan asli tetap ada.'+button('gardenRaw','Unduh salinan asli','Upload');
   if(saved.issue==='damaged')on('gardenRaw',()=>download(saved.raw,'asli-'));
   return;
  }
  if(historyState.issue)notice.innerHTML='Sebagian foto mungkin tidak muncul. <a href="#history">Periksa Riwayat</a>';
  if(location.hash==='#forecast/demo'){
   example();
   $('#harvestPlan').scrollIntoView({block:'start'});
   return;
  }
  if(location.hash==='#model'||location.hash==='#model/demo'){
   list.hidden=add.hidden=$('.heading').hidden=true;
   const demo=location.hash==='#model/demo';
   return FloraModelView.render($('#modelView'),demo?null:{data,scans},date);
  }
  if(location.hash==='#dataset'||location.hash==='#dataset/demo'){
   list.hidden=add.hidden=$('.heading').hidden=true;
   return weighing.report(location.hash==='#dataset/demo');
  }
  if(selected)return renderPlant();
  if(id)history.replaceState(null,'','#garden');
  if(!retainFilter)query.value=filter.value='';
  renderList();
 }
 function example(){
  // A read-only view isolated from localStorage and photo validation.
  preview=true;
  const ago=days=>shift(seenDay,-days);
  selected={id:'contoh',name:'Selada teras',species:'Lactuca sativa',location:'Teras timur',medium:'Cocopeat',
   planted:ago(28),waterEvery:2,feedEvery:7,target:{unit:'area',value:280}};
  data={plants:[selected],links:[],care:[
   {plantId:'contoh',type:'water',date:ago(1),note:'Disiram pagi hari'},
   {plantId:'contoh',type:'feed',date:ago(4),note:'Pupuk cair'}
  ]};
  scans=new Map();
  [7.2,9.1,12.8,16.4,18.6,19.8].forEach((widthCm,i)=>{
   const factor=widthCm/19.8;
   const pic=measurementExample(factor).toDataURL('image/jpeg',.78);
   const measurement={method:'aruco',widthCm,lengthCm:18.2*factor,areaCm2:224.9*factor**2};
   scans.set(i,{pic,segment:{measurement}});
   data.links.push({plantId:'contoh',scanId:i,view:'top',date:ago(20-i*4)});
  });
  window.scrollTo(0,0);
  renderPlant();
 }
 function download(raw,prefix=''){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  a.download='tiliktunas-kebun-'+prefix+local()+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 file.onchange=async()=>{
  const f=file.files[0];
  file.value='';
  if(!f)return;
  if(f.size>store.maxBytes)return toast('Pilih cadangan kebun hingga 4 MiB.');
  const initial=data;
  try{
   const raw=await f.text();
   if(initial!==data||$('#gardenView').hidden||dialog.open)return;
   const {data:merged,added,skipped}=store.merge(data,raw);
   const today=local();
   if(merged.weights?.some(w=>w.date>today)||merged.plants.some(p=>p.planted>today)||merged.links.some(l=>l.date>today)||merged.care.some(c=>c.date>today)){
    throw Error('Periksa tanggal di cadangan. Ada catatan setelah hari ini.');
   }
   if(!(added.plants+added.care+added.links+(added.weights||0)))return toast('Semua catatan kebun sudah ada.');
   const missing=merged.links.filter(l=>!scans.has(l.scanId)).length;
   confirmAction('Impor kebun?',added.plants+' tanaman, '+added.care+' catatan perawatan dan '+added.links+
    ' tautan foto serta '+(added.weights||0)+' penimbangan akan ditambahkan. '+skipped+' duplikat dilewati. Data yang ada tetap dipertahankan.'+
    (missing?' Ada '+missing+' tautan yang memerlukan cadangan Riwayat.':''),'acceptGarden','Tambahkan data',()=>{
     save(merged);
     open();
     toast('Kebun berhasil diimpor.');
    });
  }catch(e){toast(e.message)}
 };
 query.oninput=filter.onchange=renderList;
 cards.onclick=e=>{
  const id=e.target.closest('[data-plant]')?.dataset.plant;
  if(id)go(id);
 };
 $('#gardenIllustration').src=asset('plant.webp');
 on('gardenDemo',example);
 on('gardenAdd',()=>plantForm());
 on('gardenImport',()=>file.click());
 on('gardenDataset',()=>location.hash='#dataset');
 on('gardenExport',()=>{
  try{if(!preview)download(store.exportJSON(data))}catch(e){toast(e.message)}
 });
 addEventListener('storage',e=>{
  if($('#gardenView').hidden||![null,store.key,'flora-v1'].includes(e.key))return;
  dialog.close();
  open(location.hash.slice(8),true);
  toast('Kebun diperbarui dari tab lain.');
 });
 // A tab may stay open overnight. Do not replace a form while the user is typing.
 function checkToday(){
  if(!$('#gardenView').hidden&&!preview&&!dialog.open&&seenDay!==local())open(location.hash.slice(8),true);
 }
 document.addEventListener('visibilitychange',checkToday);
 setInterval(checkToday,60000);
 return {open,fromScan,clearTarget:()=>{target=null},targetLabel:()=>target?'Tautkan ke tanaman':'Buka di Kebun',linked:id=>store.read().data.links.some(link=>link.scanId===id)};
}
