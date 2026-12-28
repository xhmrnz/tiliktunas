// View and actions for both Riwayat and Tersimpan. All writes go through FloraHistory.
function createLibrary(){
 const search=$('#search'),filter=$('#filter'),backup=$('#backup'),entries=$('#entries');
 const warning=$('#storageWarning'),transfer=$('.transfer');
 const date=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
 let state=FloraHistory.read(),savedOnly=false;

 function write(records){
  try{
   state.records=FloraHistory.write(records);
   return true;
  }catch(e){
   toast(e.message);
   return false;
  }
 }
 function nextId(){
  let id=Date.now();
  while(state.records.some(entry=>entry.id===id))id++;
  return id;
 }
 function store(entry,update=false){
  // A new scan can join records added by another tab without replacing them.
  if(!update)state=FloraHistory.read();
  const exists=state.records.some(row=>row.id===entry.id);
  if(exists!==update){
   toast('Riwayat sudah berubah. Buka kembali Riwayat untuk melihat hasil terbaru.');
   return false;
  }
  return write([entry,...state.records.filter(row=>row.id!==entry.id)]);
 }
 function remove(id){return write(state.records.filter(row=>row.id!==id))}

 function reset(){
  search.value=filter.value='';
  render();
 }
 function render(){
  const term=search.value.trim().toLowerCase();
  const all=state.records.filter(row=>!savedOnly||row.saved);
  const list=all.filter(row=>(!filter.value||row.type===filter.value)&&
   (!term||row.results.some(item=>[item.name,item.latin,item.family].some(text=>text?.toLowerCase().includes(term)))));
  $('#count').textContent=(list.length===all.length?list.length:list.length+' dari '+all.length)+' hasil';
  if(!list.length){
   const title=all.length?'Tidak ada hasil yang cocok':savedOnly?'Belum ada tanaman tersimpan':'Belum ada pemindaian';
   entries.innerHTML='<div class="empty">'+icons.Sprout+'<h2>'+title+'</h2>'+
    (all.length?button('reset','Hapus filter','RotateCcw'):button('first','Buka pemindai','ScanLine','primary'))+'</div>';
   if(all.length)on('reset',reset);
   else on('first',()=>location.hash='#scan');
   return;
  }
  entries.innerHTML=list.map(x=>card(x.results[0],photoFor(x),x.type+' · '+date.format(x.id),x.saved)).join('');
  entries.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
   history.pushState(null,'','#scan');
   route();
   show(list[i]);
   stage.scrollIntoView({block:'nearest'});
  });
 }
 function download(json,name){
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  link.href=url;
  link.download='tiliktunas-'+name+'-'+new Date().toISOString().slice(0,10)+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function recover(){
  const {raw,records}=state;
  modal('<h2>Pulihkan riwayat?</h2><p>TilikTunas dapat membaca '+records.length+' hasil. Pemulihan akan mengganti data lama dengan hasil yang terbaca dan menghapus bagian yang rusak. Unduh salinan asli terlebih dahulu jika ingin menyimpannya.</p>'+
   button('downloadOriginal','Unduh data asli','Upload')+button('repair','Pulihkan '+records.length+' hasil','RotateCcw','primary'));
  on('downloadOriginal',()=>download(raw,'asli'));
  on('repair',()=>{
   dialog.close();
   try{
    FloraHistory.repair(raw,records);
    open(false);
    toast('Riwayat dipulihkan.');
   }catch(e){toast(e.message)}
  });
 }
 function refresh(){
  state=FloraHistory.read();
  return state;
 }
 function open(saved){
  savedOnly=saved;
  refresh();
  transfer.hidden=saved;
  warning.hidden=!state.issue;
  $('#exportHistory').disabled=!state.records.length;
  $('#importHistory').disabled=!!state.issue;
  if(state.issue==='blocked'){
   warning.textContent='Penyimpanan browser diblokir. Izinkan penyimpanan situs untuk membuka dan menyimpan hasil.';
  }else if(state.issue){
   warning.innerHTML='<p>Sebagian riwayat tidak dapat dibaca. Data asli tetap disimpan sampai kamu memilih pemulihan.</p>'+
    (saved?'<a href="#history">Buka Riwayat</a>':button('recover','Tinjau pemulihan','RotateCcw'));
   if(!saved)on('recover',recover);
  }
  reset();
 }

 search.oninput=filter.onchange=render;
 on('exportHistory',()=>{
  const {records}=state;
  modal('<h2>Ekspor riwayat</h2><p>File JSON berisi seluruh '+records.length+' hasil yang terbaca, termasuk pratinjau foto pribadi dan penanda Tersimpan. Jaga kerahasiaan file ini.</p>'+
   button('download','Unduh cadangan','Upload','primary'));
  on('download',()=>{
   dialog.close();
   try{download(FloraHistory.exportJSON(records),'riwayat')}catch(e){toast(e.message)}
  });
 });
 on('importHistory',()=>backup.click());
 backup.onchange=async()=>{
  const file=backup.files[0];
  backup.value='';
  if(!file)return;
  if(file.size>FloraHistory.maxBytes)return toast('Pilih file JSON hingga 12 MiB.');
  const id=generation;
  try{
   const text=await file.text();
   if(generation!==id||dialog.open)return;
   const original=state;
   const merged=FloraHistory.merge(state.records,text);
   if(!merged.added)return toast('Tidak ada hasil baru. '+merged.skipped+' duplikat dilewati.');
   modal('<h2>Impor riwayat?</h2><p>'+merged.added+' hasil baru akan ditambahkan. '+merged.skipped+' duplikat dilewati. Semua hasil lama tetap ada.</p>'+
    button('acceptImport','Tambahkan hasil','Check','primary'));
   on('acceptImport',()=>{
    dialog.close();
    if(original!==state)return toast('Riwayat sudah berubah. Ulangi impor.');
    if(write(merged.records)){
     open(false);
     toast(merged.added+' hasil ditambahkan.');
    }
   });
  }catch(e){toast(e.message||'Cadangan tidak dapat dibaca.')}
 };
 addEventListener('storage',e=>{
  if(e.key!==null&&e.key!=='flora-v1')return;
  if(!$('#validation').hidden){
   if(dialog.open)dialog.close();
   trials.refresh();
   toast('Riwayat diperbarui dari tab lain.');
   return;
  }
  if($('#library').hidden)return;
  if(dialog.open)dialog.close();
  open(savedOnly);
  toast('Riwayat diperbarui dari tab lain.');
 });
 function exportEntry(entry){
  try{download(FloraHistory.exportJSON([entry]),'hasil')}catch(e){toast(e.message)}
 }
 return {nextId,store,remove,open,exportEntry,refresh};
}
