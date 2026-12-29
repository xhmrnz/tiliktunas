const $=selector=>document.querySelector(selector);
const stage=$('#stage'),img=$('#preview'),video=$('video'),panel=$('#panel'),file=$('#file'),dialog=$('dialog'),cloud=$('#cloud');
const mask=$('#mask'),highlight=$('#highlight'),depth=$('#depth'),caption=$('#caption');
const assets=window.inlineAssets||{};
const asset=name=>assets[name]||name;
$('#skipMain').onclick=()=>$('#mainContent').focus();
const samples=[
 {name:'Monstera',latin:'Monstera deliciosa',family:'Araceae'},
 {name:'Selada',latin:'Lactuca sativa',family:'Asteraceae'},
 {name:'Tomat',latin:'Solanum lycopersicum',family:'Solanaceae'}
];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const button=(id,label,i,cls='')=>'<button class="'+cls+'" id="'+id+'">'+(icons[i]||'')+label+'</button>';
const row=(label,value)=>'<div class="row"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
const on=(id,handler)=>$('#'+id).onclick=handler;
const percent=value=>Number(value).toLocaleString('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icons[el.dataset.i]));

let generation=0,stream,release,request,timer,thumbnail=false,facing='environment';
const library=createLibrary();
const trials=createTrials(library);
const garden=createGarden(library);
const segmentation=createSegmentation();
// The static website has no server, so species identification is unavailable there.
const web=window.tilikWeb===true;
const api={ready:false,local:web};
const statusReady=checkServer();

function toast(text){
 clearTimeout(timer);
 $('#toast').textContent=text;
 $('#toast').hidden=false;
 timer=setTimeout(()=>$('#toast').hidden=true,5500);
}
function modal(html){
 $('#details').innerHTML=html;
 $('#details h2').id='dialog-title';
 dialog.showModal();
 dialog.scrollTop=0;
}
$('.close').onclick=()=>dialog.close();

async function checkServer(){
 if(!web&&!window.inlineAssets&&location.protocol!=='file:'){
  try{
   const res=await fetch('/api/status',{signal:AbortSignal.timeout(4000),cache:'no-store'});
   if(!res.ok)throw Error();
   const info=await res.json();
   api.ready=info.ready===true;
   api.local=info.local===true;
  }catch{api.offline=true}
 }
 updateMode();
}
function updateMode(){
 const mode=$('#mode');
 const label=api.problem||(!api.ready?'Mode lokal':api.verified?'Pl@ntNet terhubung':'Kunci Pl@ntNet terpasang');
 mode.innerHTML=icons[api.problem?'Info':'Leaf']+esc(label);
 mode.hidden=$('#scanner').hidden;
}
function modeText(){
 if(web)return 'Foto, riwayat dan catatan kebun diproses dan disimpan di browser ini, tidak dikirim ke server. Pengenalan spesies otomatis belum tersedia di versi web.';
 if(api.problem)return api.problem+'. Analisis warna tetap tersedia di perangkat ini.';
 if(api.offline)return 'Status server belum bisa diperiksa. Muat ulang untuk mencoba lagi.';
 if(!api.ready)return 'Analisis warna, segmentasi dan contoh tersedia di perangkat ini. Untuk mengenali spesies, isi PLANTNET_API_KEY di .env, mulai ulang server TilikTunas dan buka aplikasi melalui server.';
 return api.verified?'Pl@ntNet berhasil mengembalikan kandidat untuk foto sebelumnya.':'Kunci API terpasang. Server baru memeriksa kunci dan kuota saat kamu memilih identifikasi.';
}
on('mode',()=>modal('<h2>Mode pemindaian</h2><p>'+modeText()+'</p>'+(web?'':'<p>Foto hanya dikirim ke Pl@ntNet jika kamu memilih Identifikasi tanaman. Nama ilmiah bisa diteruskan ke GBIF.</p>')));
on('guide',()=>modal('<h2>Panduan pemindai</h2>'+
 '<h3>1. Pilih satu tanaman</h3><p>Ambil foto daun atau bunga yang tajam dalam cahaya alami. Hindari latar ramai. Kamera memerlukan HTTPS atau localhost.</p>'+
 '<h3>2. Tinjau gambar</h3><p>Potong foto untuk membuang latar yang mengganggu. Sorot hijau memperlihatkan warna yang ikut dihitung, termasuk latar. Warna saja tidak menentukan kesehatan tanaman.</p>'+
 '<p>Segmentasi memilih area hijau secara lokal. Sesuaikan sensitivitas, periksa kontur, lalu unduh PNG transparan atau masker hitam putih. Luas dalam px² menghitung piksel terpilih pada resolusi analisis. Persentase tiap warna dihitung dari area itu.</p>'+
 '<p>Visual 3D memakai kecerahan piksel untuk membuat efek kedalaman. Geser untuk memutar. Kedalaman ini hanya ilustrasi.</p>'+
 '<h3>3. Ukur tanaman</h3><p>Pilih Ukur tanaman setelah mengunggah foto. Letakkan satu marker TilikTunas atau penggaris setinggi tajuk, lalu potret tegak lurus dari atas. Cetak marker pada skala 100% dan periksa panjang sisi hitam dengan penggaris. Masukkan panjang aktual. Tanpa marker, pilih Dua titik dan tandai kedua ujung acuan.</p>'+
 '<p>Lebar dan panjang mengikuti sumbu marker atau sumbu foto untuk metode manual. Luas dihitung dari proyeksi area hijau pada bidang acuan. Untuk tinggi, gunakan Penggaris pada foto samping dengan acuan sebidang dari pangkal sampai pucuk.</p>'+
 '<a id="guideMarker" href="'+asset('Marker-TilikTunas.pdf')+'" download="Marker-TilikTunas.pdf">Unduh marker TilikTunas 5 cm (PDF)</a>'+
 '<h3>4. Identifikasi</h3><p>'+modeText()+'</p>'+(web?'':'<p>Saat kamu memilih identifikasi, foto dikirim ke Pl@ntNet. Nama ilmiah bisa diteruskan ke GBIF. Periksa kembali kandidat yang muncul.</p>')+
 '<h3>5. Validasi ukuran</h3><p>Simpan analisis dalam cm. Di Validasi, buka foto dan masukkan hasil penggaris asli pada arah yang sama. Beri ID tanaman yang sama saat mengulang foto. Gunakan filter untuk membandingkan sudut dan ukuran yang sejenis. Unduh angka dalam CSV atau cadangkan seluruh riwayat lewat menu Riwayat.</p>'+
 '<h3>6. Kebun digital</h3><p>Tambah tanaman di Kebun, lalu tautkan foto dari Riwayat dengan tanggal pengamatan. Gunakan foto atas untuk lebar, panjang dan luas. Untuk tinggi, pilih foto samping dan tandai jarak pangkal ke pucuk. Jadwal penyiraman dan pemupukan akan ditampilkan di Kebun sesuai interval yang kamu isi.</p>'+
 '<h3>7. Perubahan dari foto</h3><p>Di profil tanaman, buka Timelapse untuk memutar dua foto atau lebih, atau pilih Bandingkan foto untuk meninjau dua tanggal dengan sudut yang sama. Pertahankan posisi kamera dan arah acuan. Grafik memberi tanda jika laju pertumbuhan terukur melambat. Periksa kembali foto dan kalibrasi sebelum mengambil kesimpulan.</p>'+
 '<h3>8. Berat dan panen</h3><p>Di profil tanaman, pilih Catat berat. Masukkan hasil timbangan dalam gram dan pilih foto atas dari tanggal yang sama. Gunakan Panen akhir setelah panen terakhir untuk menghentikan pengingat. Tinjau data atau ekspor CSV lewat Kebun → Dataset berat.</p>'+
 '<h3>9. Estimasi berat</h3><p>Buka Kebun → Dataset berat → Estimasi berat. Pilih satu spesies dan bagian tanaman yang sama dari sedikitnya lima tanaman berbeda. Pilih Latih model untuk menguji regresi linear. Gunakan luas foto atas yang terkalibrasi dalam rentang latih. Estimasi bersifat percobaan dan tidak masuk ke catatan timbangan.</p>'+
 '<h3>10. Proyeksi panen</h3><p>Gunakan lima tanggal foto atas dengan metode kalibrasi yang sama. Di profil tanaman, tetapkan target luas atau berat. Proyeksi menunjukkan kapan target mungkin tercapai. Periksa ukuran dan kondisi sebenarnya sebelum panen.</p>'+
 '<h3>Riwayat pribadi</h3><p>Hasil dan pratinjau kecil disimpan di browser ini. Buka Riwayat untuk mencari hasil, mengekspor cadangan atau mengimpor kembali file JSON. Simpan cadangan di tempat pribadi.</p>'+
 '<a href="https://my.plantnet.org/" rel="noopener" target="_blank">Pl@ntNet · layanan identifikasi</a>'));

// A view owns its streams, animation and pending request until the next navigation.
function photoView(){
 release?.();
 release=null;
 cloud.hidden=mask.hidden=true;
 stage.classList.remove('spatial','highlighted');
 highlight.setAttribute('aria-pressed','false');
 caption.textContent=stage.dataset.caption||'';
 depth.innerHTML=icons.Box+'Visual 3D';
}
function stop(){
 segmentation.close();
 generation++;
 request?.abort();
 request=null;
 photoView();
 highlight.hidden=$('#demoSegment').hidden=$('#demoMeasure').hidden=true;
 mask.width=mask.height=0;
 stage.classList.remove('live');
 stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});
 stream=null;
 video.srcObject=null;
 video.hidden=true;
 img.hidden=false;
 depth.hidden=false;
}
function tag(text,description=''){
 $('#tag span').textContent=text;
 stage.dataset.caption=caption.textContent=description;
}
on('depth',async()=>{
 if(release)return photoView();
 const id=generation;
 await statusReady;
 if(id!==generation||$('#scanner').hidden||release||!img.complete||!img.naturalWidth||img.hidden)return;
 photoView();
 cloud.hidden=false;
 stage.classList.add('spatial');
 caption.textContent='Menyiapkan visual…';
 release=mountCloud(cloud,img,api.local,renderer=>{caption.textContent=renderer+' · Geser untuk memutar'});
 depth.innerHTML=icons.Image+'Foto 2D';
});
on('highlight',()=>{
 if(!mask.hidden)return photoView();
 if(!img.complete||!img.naturalWidth)return toast('Tunggu sampai foto terlihat.');
 photoView();
 const sample=pixels(img,170,true);
 mask.width=sample.mask.width;
 mask.height=sample.mask.height;
 mask.getContext('2d').putImageData(sample.mask,0,0);
 mask.hidden=false;
 highlight.setAttribute('aria-pressed','true');
 stage.classList.add('highlighted');
 caption.textContent=percent(sample.green)+(thumbnail?' hijau pada pratinjau':' hijau pada gambar ini');
});
function enlarge(toggle){
 stage.classList.toggle('full',toggle);
 $('#expand').innerHTML=toggle?icons.X:icons.Maximize2;
 $('#expand').title=toggle?'Tutup layar penuh':'Perbesar tampilan';
 $('#expand').setAttribute('aria-label',$('#expand').title);
}
on('expand',()=>enlarge(!stage.classList.contains('full')));
addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open)enlarge(false)});

function home(){
 stop();
 enlarge(false);
 stage.classList.remove('photo');
 $('#demoSegment').hidden=$('#demoMeasure').hidden=false;
 img.src=asset('plant.webp');
 img.alt='Contoh tanaman Monstera';
 tag('Pratinjau','Monstera deliciosa');
 panel.innerHTML='<h2>Mulai pemindaian</h2><p>Pilih sumber gambar tanamanmu.</p>'+
  button('camera','Buka kamera','Camera','primary')+'<div class="or">atau</div>'+
  button('upload','<span>Unggah gambar</span><small>Tarik file ke sini atau klik untuk memilih</small><small>JPG, PNG, WebP · Maks. 10 MB</small>','CloudUpload','drop')+
  button('screen','Tangkap layar','MonitorUp');
 on('camera',()=>live(false));
 on('screen',()=>live(true));
 on('upload',()=>file.click());
 const drop=$('#upload');
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
 drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');read(e.dataTransfer.files[0])};
}
on('demoMeasure',()=>segmentation.open({
 title:'Simulasi tampak atas · Acuan 5 cm',simulation:true,measure:true,
 icon:'ImageUp',label:'Coba foto sendiri',done:()=>file.click()
}));
on('demoSegment',()=>segmentation.open({
 title:'Monstera · Contoh bawaan',icon:'ImageUp',label:'Coba foto sendiri',
 done:()=>file.click()
}));
function cancel(){return button('cancel','Kembali','RotateCcw')}
async function live(screen){
 stop();
 const id=generation;
 panel.innerHTML='<h2>Menunggu izin…</h2><p>Izinkan akses di browser untuk melanjutkan.</p>'+cancel();
 on('cancel',home);
 try{
  if(!navigator.mediaDevices?.[screen?'getDisplayMedia':'getUserMedia'])throw new DOMException('','NotSupportedError');
  const next=await (screen?navigator.mediaDevices.getDisplayMedia({video:true,audio:false}):
   navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1920}},audio:false}));
  if(generation!==id){next.getTracks().forEach(t=>t.stop());return}
  stream=next;
  video.srcObject=stream;
  video.hidden=false;
  img.hidden=depth.hidden=true;
  stage.classList.add('photo','live');
  tag(screen?'Layar aktif':'Kamera aktif');
  stage.scrollIntoView({block:'nearest'});
  stream.getVideoTracks()[0].onended=()=>{if(id===generation)home()};
  panel.innerHTML='<h2>Ambil gambar</h2><p>Pastikan hanya satu tanaman yang menjadi fokus.</p>'+
   button('snap','Ambil foto','Camera','primary')+(screen?'':button('flip','Ganti kamera','SwitchCamera'))+cancel();
  on('cancel',home);
  if(!screen)on('flip',()=>{facing=facing==='user'?'environment':'user';live(false)});
  on('snap',()=>{
   if(!video.videoWidth||video.readyState<2)return toast('Tunggu sampai gambar terlihat.');
   review(scale(video,1920));
  });
 }catch(e){
  if(generation!==id)return;
  home();
  const messages={
   NotSupportedError:'Fitur tidak tersedia. Gunakan HTTPS atau localhost di browser yang mendukung.',
   NotAllowedError:screen?'Berbagi layar dibatalkan atau diblokir.':'Akses kamera ditolak. Periksa izin situs atau unggah gambar.',
   NotFoundError:'Sumber video tidak ditemukan. Coba unggah foto.',
   NotReadableError:'Sumber video tidak dapat dibuka. Periksa aplikasi lain yang sedang menggunakannya.',
   AbortError:'Pengambilan gambar dibatalkan.'
  };
  toast(messages[e.name]||'Akses tidak tersedia. Periksa izin browser atau unggah gambar.');
 }
}

function scale(el,max){
 const w=el.videoWidth||el.naturalWidth||el.width,h=el.videoHeight||el.naturalHeight||el.height;
 const canvas=document.createElement('canvas'),k=Math.min(1,max/Math.max(w,h));
 canvas.width=Math.max(1,Math.round(w*k));
 canvas.height=Math.max(1,Math.round(h*k));
 canvas.getContext('2d').drawImage(el,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/jpeg',max>600 ? .9 : .8);
}
file.onchange=()=>{read(file.files[0]);file.value=''};
async function read(f){
 if(!f)return;
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>10485760)return toast('Gunakan JPG, PNG, atau WebP hingga 10 MB.');
 stop();
 const id=generation,photo=new Image();
 photo.src=URL.createObjectURL(f);
 try{
  await photo.decode();
  if(id===generation)review(scale(photo,1920));
 }catch{if(id===generation){home();toast('Gambar rusak atau tidak bisa dibuka.')}}
 finally{URL.revokeObjectURL(photo.src)}
}
async function prepare(src,label){
 stop();
 enlarge(false);
 const id=generation;
 stage.classList.add('photo');
 panel.innerHTML='<p role="status">Memproses gambar…</p>';
 thumbnail=false;
 img.src=src;
 img.alt=label;
 tag(label);
 try{
  await Promise.all([img.decode(),statusReady]);
  if(id!==generation)return;
  highlight.hidden=false;
  return pixels(img).green;
 }catch{
  if(id===generation){home();toast('Gambar tidak bisa dibuka. Coba foto lain.')}
 }
}

function analysisButtons(preview=false){
 return '<div class="analysisButtons">'+button('segment',preview?'Segmentasi pratinjau':'Segmentasi','ScanSearch','segmentAction')+
  button('measureEntry',preview?'Ukur pratinjau':'Ukur tanaman','Focus','segmentAction')+'</div>';
}
function measurementInfo(measurement){
 if(!measurement)return '';
 const {method,cm,widthCm,lengthCm,ruler,validation}=measurement;
 const axisName={width:'Lebar',length:'Panjang',ruler:'Jarak'};
 return row('Acuan '+(method==='manual'?'dua titik':'ArUco'),physicalValue(cm))+
  row('Lebar × panjang',physicalValue(widthCm)+' × '+physicalValue(lengthCm))+
  (ruler?row('Penggaris',physicalValue(ruler.distanceCm)):'')+
  (validation?row(axisName[validation.axis]+' aktual',physicalValue(validation.actualCm))+row('Selisih absolut',measurementDifference(measurement)):'');
}
function segmentInfo(summary){
 if(!summary)return '';
 const {area,width,height,box,measurement}=summary;
 const {yellowGreen,green,blueGreen}=summary.colors;
 const share=count=>percent(100*count/area);
 const label=measurement?'Estimasi luas · '+physicalValue(measurement.areaCm2,'cm²'):'Area terpilih · '+area.toLocaleString('id-ID')+' px²';
 return '<details class="segSaved"><summary>'+esc(label)+
  '<small>Kotak '+box.width+' × '+box.height+' px pada gambar '+width+' × '+height+' px</small></summary>'+
  measurementInfo(measurement)+(measurement?row('Area terpilih',area.toLocaleString('id-ID')+' px²'):'')+
  row('Sensitivitas warna',summary.sensitivity)+row('Hijau kekuningan',share(yellowGreen))+
  row('Hijau',share(green))+row('Hijau kebiruan',share(blueGreen))+'</details>';
}
async function review(data,original=data){
 let attached;
 const green=await prepare(data,'Foto dipilih');
 if(green===undefined)return;
 panel.innerHTML='<h2>Tinjau gambar</h2>'+
  row('Resolusi',img.naturalWidth+' × '+img.naturalHeight)+row('Piksel hijau',percent(green))+
  '<div id="segAttached"></div>'+analysisButtons()+
  '<div class="actions">'+button('crop','Potong foto','Focus')+(original!==data?button('undo','Foto awal','RotateCcw'):'')+'</div>'+
  '<p class="note">'+(api.ready?'Identifikasi akan mengirim foto ini ke Pl@ntNet. Nama ilmiah dapat diteruskan ke GBIF.':'Segmentasi dan analisis warna diproses di perangkat ini.'+(web?'':' Buka Panduan untuk mengaktifkan identifikasi spesies.'))+'</p>'+
  '<p id="scanError" class="warning" role="alert" hidden></p>'+
  (api.ready?button('identify','Identifikasi tanaman','ScanLine','primary'):'')+
  button('local','Simpan analisis warna','Bookmark',api.ready?'':'primary')+cancel();
 const analyze=measure=>segmentation.open({
  measure,previous:attached?.measurement,
  title:'Foto pribadi · Sebelum disimpan',label:'Gunakan hasil',icon:'Check',save:true,initial:attached?.sensitivity,
  done:summary=>{
   attached=summary;
   $('#segAttached').innerHTML=segmentInfo(summary);
   $('#segment').innerHTML=icons.ScanSearch+'Segmentasi';
   $('#local').innerHTML=icons.Bookmark+'Simpan analisis';
   toast('Analisis siap disimpan. Memotong foto akan menghapus hasil sementara.');
  }
 });
 on('segment',()=>analyze(false));
 on('measureEntry',()=>analyze(true));
 on('crop',()=>openCrop(img,cropped=>review(cropped,original)));
 if(original!==data)on('undo',()=>review(original));
 on('cancel',home);
 on('local',()=>add([{name:'Analisis warna',latin:'Foto pribadi'}],green,'Lokal',undefined,true,attached));
 if(api.ready)on('identify',()=>identify(data,green,attached));
}

async function identify(source,green,segment){
 if(request)return;
 const id=generation;
 const controller=request=new AbortController();
 const signal=controller.signal;
 let timedOut=false;
 const timeout=setTimeout(()=>{timedOut=true;controller.abort()},34000);
 const btn=$('#identify'),error=$('#scanError');
 const controls=panel.querySelectorAll('button:not(#cancel)');
 function busy(active){
  controls.forEach(el=>el.disabled=active);
  btn.innerHTML=active?'Mengidentifikasi…':icons.ScanLine+'Identifikasi tanaman';
  $('#cancel').innerHTML=icons.RotateCcw+(active?'Batalkan identifikasi':'Kembali');
  on('cancel',active?()=>controller.abort():home);
 }
 error.hidden=true;
 busy(true);
 try{
  const body=await (await fetch(source,{signal})).blob();
  signal.throwIfAborted();
  const res=await fetch('/api/identify',{method:'POST',body,headers:{'X-Flora':'scan'},signal});
  const data=await res.json();
  if(id!==generation)return;
  signal.throwIfAborted();
  if(!res.ok||!Array.isArray(data)||!data.length){
   api.problem=({KEY_MISSING:'Kunci belum terpasang',KEY_REJECTED:'Kunci ditolak',QUOTA_EXCEEDED:'Kuota habis',TIMEOUT:'Waktu tunggu habis',PROVIDER_ERROR:'Layanan terganggu'})[data?.code]||'';
   updateMode();
   error.textContent=typeof data?.error==='string'?data.error:'Tidak ada hasil yang dapat ditampilkan. Coba foto lain.';
   error.hidden=false;
   return;
  }
  api.problem='';
  api.verified=true;
  updateMode();
  add(data,green,'Pl@ntNet',undefined,false,segment);
 }catch{
  if(id!==generation)return;
  if(signal.aborted&&!timedOut)return toast('Identifikasi dibatalkan. Foto tetap tersedia untuk ditinjau.');
  api.problem=timedOut?'Waktu tunggu habis':'Layanan terganggu';
  updateMode();
  error.textContent=api.problem+'. Coba lagi atau simpan analisis warna.';
  error.hidden=false;
 }finally{
  clearTimeout(timeout);
  if(id===generation){request=null;busy(false)}
 }
}
function add(results,green,type,index,saved=false,segment){
 const entry={id:library.nextId(),results,green,type,index,segment,pic:index===undefined?scale(img,560):'',saved};
 const written=library.store(entry);
 show(entry,written,true);
}
function photoFor(entry){return entry.pic||asset('sample'+entry.index+'.webp')}
function show(entry,written=true,keepPhoto=false){
 stop();
 enlarge(false);
 stage.classList.add('photo');
 if(!keepPhoto){
  img.src=photoFor(entry);
  thumbnail=!!entry.pic;
 }
 highlight.hidden=false;
 const [first,...others]=entry.results;
 img.alt=first.name;
 tag(entry.type,first.latin);
 panel.innerHTML='<h2>'+esc(first.name)+'</h2><p><i>'+esc(first.latin)+'</i></p>'+
  (first.family?row('Famili',first.family):'')+row(thumbnail?'Piksel hijau saat dipindai':'Piksel hijau',percent(entry.green))+
  (first.score!=null?row('Skor kecocokan',percent(first.score*100)):'')+
  (first.id?'<a href="https://www.gbif.org/species/'+encodeURIComponent(first.id)+'" target="_blank" rel="noopener">Detail GBIF ↗</a>':'')+
  (others.length?'<p>Kandidat lain</p>'+others.map(o=>row(o.latin,percent(o.score*100))).join(''):'')+
  segmentInfo(entry.segment)+
  (written&&entry.type!=='Contoh'&&entry.segment?.measurement?'<div id="scanEstimate"></div>':'')+
  analysisButtons(thumbnail)+
  (written&&entry.type!=='Contoh'&&entry.segment?.measurement?button('validateEntry','Validasi ukuran','Grid2X2'):'')+
  (written&&entry.type!=='Contoh'?button('gardenEntry',garden.targetLabel(),'Sprout'):'')+
  (entry.type==='Contoh'?'<p class="note">Contoh berlabel untuk mencoba alur. Identifikasi AI tidak dijalankan.</p>':
   entry.type==='Lokal'?'<p class="note">Warna dihitung dari seluruh gambar, termasuk latar. Hasil disimpan sebagai analisis lokal.</p>':
   '<p class="note">Kandidat dari Pl@ntNet. Periksa lagi ciri tanaman untuk memastikan spesiesnya.</p>')+
  (!written?'<p class="warning" role="alert">Hasil belum tersimpan. Coba lagi atau unduh salinan JSON berisi hasil dan pratinjau foto sebelum pergi.</p>':'')+
  '<div class="actions">'+button('save',written&&entry.saved?'Tersimpan':'Simpan',written&&entry.saved?'Check':'Bookmark')+
  (written?button('delete','Hapus','Trash2'):button('exportEntry','Unduh JSON','Upload'))+'</div>'+button('again','Pindai lagi','ScanLine','primary');
 if($('#scanEstimate'))FloraScanEstimate.render($('#scanEstimate'),entry,library);
 const previewOnly=thumbnail&&!!entry.segment;
 const analyze=measure=>segmentation.open({
  measure,previous:thumbnail?undefined:entry.segment?.measurement,
  previewScale:thumbnail?entry.segment?.measurement:undefined,
  title:first.name+(thumbnail?' · Pratinjau riwayat':' · '+entry.type),
  initial:entry.segment?.sensitivity,
  label:previewOnly?'Kembali ke hasil tersimpan':'Simpan ke riwayat',
  icon:previewOnly?'Check':'Bookmark',
  save:!previewOnly,
  done:previewOnly?undefined:segment=>{
   const updated={...entry,segment};
   if(library.store(updated,written)){
    show(updated,true,true);
    toast('Hasil analisis disimpan di Riwayat.');
   }
  }
 });
 on('segment',()=>analyze(false));
 on('measureEntry',()=>analyze(true));
 if($('#validateEntry'))on('validateEntry',()=>{
  history.pushState(null,'','#validation');
  route();
  trials.edit(entry.id);
 });
 if($('#gardenEntry'))on('gardenEntry',()=>garden.fromScan(entry.id));
 on('again',home);
 on('save',()=>{
  const updated={...entry,saved:!written||!entry.saved};
  if(library.store(updated,written))show(updated,true,true);
 });
 if(!written)on('exportEntry',()=>library.exportEntry(entry));
 if(written)on('delete',()=>{
  modal('<h2>Hapus hasil ini?</h2><p>Foto dan data ini akan dihapus dari browser.'+
   (garden.linked(entry.id)?' Foto ini juga tidak akan tersedia di galeri dan grafik Kebun. Jika ditautkan ke penimbangan, catatannya tetap tersimpan dan dikeluarkan dari ekspor dataset.':'')+'</p>'+button('remove','Hapus hasil','Trash2','primary'));
  on('remove',()=>{dialog.close();if(library.remove(entry.id))home()});
 });
}
function card(data,src,subtitle,favorite=false){
 return '<button class="item"><img loading="lazy" src="'+esc(src)+'" alt=""><span><strong>'+esc(data.name)+'</strong><small>'+esc(subtitle)+'</small></span>'+
  (favorite?'<span aria-label="Tersimpan" class="favorite">'+icons.Bookmark+'</span>':icons.ArrowUpRight)+'</button>';
}
$('#choices').innerHTML=samples.map((s,i)=>card(s,asset('sample'+i+'.webp'),s.latin)).join('');
$('#choices').querySelectorAll('button').forEach((b,index)=>b.onclick=async()=>{
 const green=await prepare(asset('sample'+index+'.webp'),samples[index].name);
 if(green===undefined)return;
 add([samples[index]],green,'Contoh',index);
 stage.scrollIntoView({block:'nearest'});
});
function route(){
 garden.clearTarget();
 stop();
 $('.heading').hidden=false;
 dialog.close();
 enlarge(false);
 const saved=location.hash==='#saved',validate=location.hash==='#validation';
 const isGarden=['#garden','#dataset','#dataset/demo','#model','#model/demo','#forecast/demo'].includes(location.hash)||location.hash.startsWith('#garden/');
 const scan=!saved&&!validate&&!isGarden&&location.hash!=='#history';
 const pageTitle=location.hash==='#forecast/demo'?'Simulasi panen':location.hash.startsWith('#model')?'Estimasi berat':
  location.hash.startsWith('#dataset')?'Dataset berat':isGarden?'Kebun saya':saved?'Tersimpan':validate?'Validasi pengukuran':scan?'Pemindai tanaman':'Riwayat pemindaian';
 document.title='TilikTunas · '+pageTitle;
 document.querySelectorAll('nav a').forEach(a=>{
  const active=a.hash===(scan?'#scan':isGarden?'#garden':location.hash);
  a.classList.toggle('on',active);
  if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 $('#title').textContent=validate?'Validasi pengukuran':scan?'Pemindai tanaman':saved?'Tersimpan':'Riwayat pemindaian';
 $('#intro').textContent=validate?'Bandingkan estimasi TilikTunas dengan hasil penggaris asli.':scan?'Kenali tanaman lewat kamera, gambar, atau tangkapan layar.':
  saved?'Hasil pemindaian yang kamu tandai di browser ini.':'Foto dan hasil pemindaian di browser ini.';
 $('#scanner').hidden=!scan;
 $('#library').hidden=scan||validate||isGarden;
 $('#gardenView').hidden=!isGarden;
 $('#gardenAdd').hidden=true;
 $('#validation').hidden=!validate;
 updateMode();
 if(scan)return home();
 if(isGarden){
  window.scrollTo(0,0);
  return garden.open(location.hash.slice(8));
 }
 if(validate){
  window.scrollTo(0,0);
  return trials.open();
 }
 library.open(saved);
}
document.querySelectorAll('a[href="#scan"]').forEach(a=>a.addEventListener('click',()=>{if(location.hash==='#scan')route()}));
window.onpageshow=e=>{if(e.persisted)route()};
window.onhashchange=route;
window.onpagehide=stop;
route();
