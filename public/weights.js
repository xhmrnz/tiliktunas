// Weights belong to an individual, on an observation day. The scale reading is
// independent of its optional image links and must survive losing either photo.
function createWeights({state,save,form,field,select,dayField,confirmAction,date,renderPlant,go}){
 const parts={shoot:'Tajuk tanpa akar',whole:'Tanaman beserta akar',other:'Bagian lain'};
 const status={ready:'Siap ekspor',unpaired:'Belum dipasangkan',missing:'Foto tidak tersedia',
  mismatch:'Periksa pasangan',uncalibrated:'Tanpa kalibrasi',edge:'Area menyentuh tepi'};
 const hints={
  ready:'Ukuran foto dan berat ini siap diekspor.',
  unpaired:'Pilih foto atas dari galeri pada tanggal timbang. Kamu dapat menyimpan berat dulu.',
  missing:'Pulihkan foto lewat impor Riwayat atau pilih foto lain.',
  mismatch:'Periksa kembali tanaman, tanggal, dan sudut foto.',
  uncalibrated:'Gunakan hasil terukur dalam cm. Foto samping perlu garis tinggi yang dikonfirmasi.',
  edge:'Gunakan foto dengan seluruh tanaman di dalam bingkai.'
 };
 const fmt=new Intl.NumberFormat('id-ID',{maximumFractionDigits:3});
 const grams=n=>(n<.001?'< 0,001':fmt.format(n))+' g';
 const badge=key=>'<span class="sampleBadge '+key+'">'+status[key]+'</span>';
 const readId=el=>el.value===''?null:Number(el.value);
 const value=id=>$('#'+id).value.trim();
 const reportView=$('#datasetView');
 const heading=p=>esc(p.name)+' · #'+esc(p.id.slice(0,8));
 const today=FloraDays.local;

 function detach(scanId){
  const {weights=[]}=state().data;
  if(!weights.some(w=>w.topId===scanId||w.sideId===scanId))return null;
  return weights.map(w=>{
   if(w.topId===scanId)return {...w,topId:null,sideId:null};
   if(w.sideId===scanId)return {...w,sideId:null};
   return w;
  });
 }
 function availableDay(plant,records){
  const last=records.find(w=>w.harvest);
  let day=last?FloraDays.shift(last.date,-1):today();
  const used=new Set(records.map(w=>w.date));
  while(day>=plant.planted&&used.has(day))day=FloraDays.shift(day,-1);
  return day>=plant.planted?day:null;
 }
 function edit(plant,old,after=renderPlant){
  const {data,scans}=state();
  const weights=data.weights||[];
  const last=weights.find(w=>w.plantId===plant.id&&w.harvest&&w.id!==old?.id);
  const labels=weights.filter(w=>w.plantId===plant.id);
  const dateValue=old?.date||availableDay(plant,labels);
  const part=old?.part||labels[0]?.part||'shoot';
  const dateControl=dayField('weightDate','Tanggal timbang',dateValue,plant.planted);
  const weightText=old?old.grams.toLocaleString('id-ID',{useGrouping:false,maximumSignificantDigits:17}):'';
  const body='<p class="weightPlant">'+heading(plant)+'</p>'+
   '<div class="gardenFields">'+dateControl+field('weightTime','Jam lokal (opsional)',old?.time||'','type="time"')+'</div>'+
   '<div class="gardenFields">'+field('weightGrams','Berat segar (g)',weightText,'inputmode="decimal" required maxlength="22" autocomplete="off" placeholder="Contoh 125,5"')+
    select('weightPart','Bagian yang ditimbang',Object.entries(parts),part)+'</div>'+
   '<p class="weightHelp">Timbang tanpa pot, media tanam, atau air bebas.</p>'+
   '<label class="gardenCheck"><input type="checkbox" id="weightHarvest"'+(old?.harvest?' checked':'')+
    '>Panen akhir · hentikan pengingat perawatan</label>'+
   '<h3>Foto pengukuran</h3><p class="weightHelp">Pilih foto tanaman ini yang diambil pada hari timbang, sebelum dipanen.</p>'+
   '<div class="gardenFields">'+select('weightTop','Foto atas',[])+select('weightSide','Foto samping (opsional)',[])+'</div>'+
   '<div id="weightPair" role="status"></div>'+
   field('weightNote','Catatan (opsional)',old?.note||'','maxlength="180" placeholder="Misalnya, bagian yang ditimbang"');
  form(old?'Ubah berat':'Catat berat',body,'weightSubmit',old?'Simpan perubahan':'Simpan berat',()=>{
   const raw=value('weightGrams').replace(',','.');
   if(!/^(?:\d+\.?\d*|\.\d+)$/.test(raw)||!(Number(raw)>0&&Number(raw)<=1000000)){
    throw Error('Masukkan berat lebih dari 0 hingga 1.000.000 g. Gunakan koma atau titik sebagai tanda desimal.');
   }
   const w={...draft(),id:old?.id||crypto.randomUUID(),grams:Number(raw),time:value('weightTime'),
    part:value('weightPart'),harvest:$('#weightHarvest').checked,note:value('weightNote')};
   save({...data,weights:[w,...weights.filter(item=>item.id!==w.id)]});
   after();
   toast(w.harvest?'Panen akhir disimpan. Pengingat perawatan dihentikan.':'Berat aktual disimpan.');
  });
  const day=$('#weightDate'),top=$('#weightTop'),side=$('#weightSide');
  if(last){
   day.max=FloraDays.shift(last.date,-1);
   $('#weightHarvest').disabled=true;
   $('#weightHarvest').nextSibling.textContent='Panen akhir sudah dicatat pada '+date(last.date)+'.';
  }
  function draft(){
   return {plantId:plant.id,date:day.value,topId:readId(top),sideId:readId(side)};
  }
  function choices(el,links,placeholder,original){
   const options=[new Option(placeholder,'')];
   links.forEach(({scanId},i)=>{
    const entry=scans.get(scanId),m=entry?.segment?.measurement;
    const size=el===top?m?.areaCm2:m?.ruler?.distanceCm;
    const label=!entry?'Foto hilang':size?physicalValue(size,el===top?'cm²':'cm'):'Tanpa ukuran';
    const opt=new Option('#'+(i+1)+' · '+label,String(scanId));
    opt.disabled=!entry&&scanId!==original;
    options.push(opt);
   });
   el.replaceChildren(...options);
   if(original!=null&&old?.date===day.value)el.value=String(original);
  }
  function showPair(){
   const w=draft();
   const info=$('#weightPair');
   const linkable=top.options.length>1;
   const images=[w.topId,w.sideId].map(id=>id==null?null:scans.get(id)).filter(Boolean);
   const issue=FloraDataset.pairStatus(w,data.links,scans);
   const text=!linkable?'Belum ada foto atas di galeri pada tanggal ini. Berat tetap bisa disimpan.':hints[issue];
   info.innerHTML=images.map(o=>'<img alt="Pratinjau foto terpilih" src="'+esc(o.pic)+'">').join('')+
    '<span>'+esc(text)+(old?.topId!=null&&w.topId===null?' Tautan lama akan dilepas.':'')+'</span>';
  }
  function updateSide(){
   side.disabled=top.value===''||side.options.length===1;
   if(side.disabled)side.value='';
   showPair();
  }
  function refresh(){
   const links=data.links.filter(l=>l.plantId===plant.id&&l.date===day.value);
   choices(top,links.filter(l=>l.view==='top'),'Tanpa foto',old?.topId);
   choices(side,links.filter(l=>l.view==='side'&&l.height),'Tanpa tinggi',old?.sideId);
   updateSide();
  }
  day.oninput=refresh;
  top.onchange=updateSide;
  side.onchange=showPair;
  refresh();
  if(old){
   $('#details').insertAdjacentHTML('beforeend',button('weightRemove','Hapus penimbangan','Trash2','gardenDanger'));
   on('weightRemove',()=>confirmAction('Hapus penimbangan?',grams(old.grams)+' pada '+date(old.date)+
    ' akan dihapus. Foto tetap di galeri.'+(old.harvest?' Jadwal perawatan diaktifkan kembali.':''),
    'confirmWeightRemove','Hapus penimbangan',()=>{
     save({...data,weights:weights.filter(w=>w.id!==old.id)});
     after();
     toast('Penimbangan dihapus.');
    }));
  }
 }
 function profile(plant,preview){
  const {data,scans}=state();
  const records=preview?[]:FloraDataset.rows(data,scans).filter(r=>r.plant.id===plant.id);
  const labels=records.map(r=>r.weight);
  const settled=labels.some(w=>w.harvest);
  const btn=button('weightAdd',settled?'Catat berat sebelumnya':'Catat berat','Bookmark','primary');
  const list=records.map(({weight:w,status:key})=>'<button type="button" data-weight="'+w.id+'">'+
    '<span><b>'+grams(w.grams)+'</b><small>'+date(w.date)+(w.time?' · '+w.time:'')+'</small></span>'+
    '<span class="weightPartName">'+parts[w.part]+(w.harvest?' · Panen akhir':'')+'</span>'+badge(key)+icons.ChevronRight+'</button>').join('');
  const intro=preview?'Buka contoh dataset untuk melihat pasangan foto dan berat simulasi.':
   'Masukkan berat hasil timbangan, lalu pasangkan dengan foto dari hari yang sama.';
  $('#weightPanel').innerHTML='<div class="gardenSubhead"><h2>Berat dan panen</h2><div class="weightActions">'+
    button('plantDataset',preview?'Contoh dataset':'Dataset berat','Grid2X2')+(preview||!availableDay(plant,labels)?'':btn)+'</div></div>'+
    (list?'':'<p>'+intro+'</p>')+'<div id="weightRows">'+list+'</div>';
  on('plantDataset',()=>location.hash=preview?'#dataset/demo':'#dataset');
  if(preview)return;
  if($('#weightAdd'))on('weightAdd',()=>edit(plant));
  $('#weightRows').onclick=e=>{
   const id=e.target.closest('[data-weight]')?.dataset.weight;
   if(id)edit(plant,records.find(r=>r.weight.id===id).weight);
  };
 }
 function report(demo){
  const {data,scans}=state();
  reportView.hidden=false;
  FloraDatasetView.render(reportView,demo?null:FloraDataset.rows(data,scans),{
   parts,badge,grams,date,go,edit:(plant,weight)=>edit(plant,weight,()=>report(false)),plantCount:data.plants.length
  });
 }
 return {profile,report,detach,grams};
}
