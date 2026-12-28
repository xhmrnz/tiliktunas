// Garden backups carry scan IDs only. FloraHistory owns the actual photos.
globalThis.FloraGardenStore=(()=>{
 const key='flora-garden-v1',maxBytes=4*1024*1024;
 const blocked='Penyimpanan browser diblokir. Periksa izin situs.';
 const empty=()=>({version:1,plants:[],care:[],links:[]});
 let snapshot;

 function text(value,limit,required=false){
  if(typeof value!=='string'||/[<>\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(value)){
   throw Error('Teks harus satu baris tanpa tanda kurung sudut atau karakter kontrol.');
  }
  const clean=value.trim();
  if(required&&!clean)throw Error('Masukkan nama tanaman.');
  if([...clean].length>limit)throw Error('Panjang teks maksimal '+limit+' karakter.');
  return clean;
 }
 function id(value){
  if(typeof value!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(value))throw Error('ID kebun tidak valid.');
  return value;
 }
 function interval(value){
  if(!Number.isInteger(value)||value<0||value>365)throw Error('Jeda perawatan harus bilangan bulat 0–365 hari.');
  return value;
 }
 function harvestTarget(input){
  if(typeof input!=='object'||Array.isArray(input)||!['area','shoot','whole'].includes(input.unit)){
   throw Error('Pilih luas proyeksi, berat tajuk atau berat seluruh tanaman untuk target panen.');
  }
  const {unit,value}=input;
  const area=unit==='area';
  if(!Number.isFinite(value)||value<=0||value>(area?10000000:1000000)){
   throw Error('Target panen harus lebih dari 0 dan maksimal '+(area?'10.000.000 cm².':'1.000.000 gram.'));
  }
  return {unit,value};
 }

 function date(value,planted){
  // Compare calendar dates, independent of the browser's UTC offset.
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||
     !Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value){
   throw Error('Masukkan tanggal yang valid mulai tahun 1900.');
  }
  if(planted&&value<planted)throw Error('Tanggal catatan mendahului tanggal tanam.');
  return value;
 }
 // One target per plant and observation date. The garden can be restored
 // before photo history, so verify links here without depending on image data.
 function normalizeWeights(input,reference,scans){
  if(!Array.isArray(input))throw Error('Daftar penimbangan tidak valid.');
  const ids=new Set(),dates=new Set(),finals=new Map(),weights=[];
  for(const row of input){
   const {plantId,date}=reference(row);
   const weightId=id(row.id);
   if(ids.has(weightId))throw Error('ID penimbangan ganda.');
   ids.add(weightId);
   const pair=plantId+':'+date;
   if(dates.has(pair))throw Error('Tanaman sudah ditimbang pada tanggal ini. Ubah catatan yang ada.');
   dates.add(pair);

   const {time,grams,part,harvest,topId,sideId}=row;
   if(typeof time!=='string'||(time!==''&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))){
    throw Error('Masukkan jam timbang dalam format 24 jam atau kosongkan.');
   }
   if(!Number.isFinite(grams)||grams<=0||grams>1000000)throw Error('Berat harus lebih dari 0 dan maksimal 1.000.000 gram.');
   if(!['shoot','whole','other'].includes(part))throw Error('Bagian tanaman yang ditimbang tidak dikenal.');
   if(typeof harvest!=='boolean')throw Error('Status panen akhir tidak valid.');
   if(harvest){
    if(finals.has(plantId))throw Error('Satu tanaman hanya dapat memiliki satu panen akhir.');
    finals.set(plantId,date);
   }
   const note=text(row.note===undefined?'':row.note,180);
   if(topId!==null){
    const top=scans.get(topId);
    if(!top||top.plantId!==plantId||top.date!==date||top.view!=='top'){
     throw Error('Pilih foto atas dari tanaman dan tanggal timbang yang sama atau lepas foto dari penimbangan.');
    }
   }
   if(sideId!==null){
    const side=scans.get(sideId);
    if(topId===null||!side||side.plantId!==plantId||side.date!==date||side.view!=='side'||!side.height){
     throw Error('Foto samping memerlukan foto atas dan konfirmasi tinggi pada tanaman dan tanggal timbang yang sama.');
    }
   }
   weights.push({id:weightId,plantId,date,time,grams,part,harvest,note,topId,sideId});
  }
  // The backup might list a final harvest before or after other readings.
  for(const w of weights){
   if(finals.has(w.plantId)&&w.date>finals.get(w.plantId))throw Error('Tanggal timbang tidak boleh melewati panen akhir.');
  }
  return weights;
 }
 function validate(input){
  if(input?.version!==1||!Array.isArray(input.plants)||!Array.isArray(input.care)||!Array.isArray(input.links)){
   throw Error('Format atau versi cadangan Kebun Digital tidak didukung.');
  }
  const data=empty(),plants=new Map(),logs=new Set(),scans=new Map();
  for(const p of input.plants){
   const plant={
    id:id(p?.id),name:text(p.name,60,true),species:text(p.species,80),planted:date(p.planted),
    location:text(p.location,80),medium:text(p.medium,80),
    waterEvery:interval(p.waterEvery),feedEvery:interval(p.feedEvery)
   };
   if(p.target!=null)plant.target=harvestTarget(p.target);
   if(plants.has(plant.id))throw Error('ID tanaman ganda.');
   plants.set(plant.id,plant);
   data.plants.push(plant);
  }
  function reference(row){
   const plant=plants.get(row?.plantId);
   if(!plant)throw Error('Catatan mengacu ke tanaman yang tidak tersedia.');
   return {plantId:plant.id,date:date(row.date,plant.planted)};
  }
  for(const row of input.care){
   const log={id:id(row?.id),...reference(row),type:row.type,note:text(row.note,180)};
   if(!['water','feed'].includes(log.type))throw Error('Jenis perawatan tidak dikenal.');
   if(logs.has(log.id))throw Error('ID catatan perawatan ganda.');
   logs.add(log.id);
   data.care.push(log);
  }
  for(const row of input.links){
   const link={...reference(row),scanId:row.scanId,view:row.view,height:row.height};
   if(!Number.isSafeInteger(link.scanId)||link.scanId<0||link.scanId>8640000000000000)throw Error('ID pemindaian tidak valid.');
   if(!['top','side','other'].includes(link.view)||typeof link.height!=='boolean'||(link.height&&link.view!=='side')){
    throw Error('Periksa sudut foto. Tinggi hanya dapat dicatat dari samping.');
   }
   if(scans.has(link.scanId))throw Error('Satu foto hanya dapat dihubungkan sekali.');
   scans.set(link.scanId,link);
   data.links.push(link);
  }
  if(input.weights!==undefined){
   const weights=normalizeWeights(input.weights,reference,scans);
   if(weights.length)data.weights=weights;
  }
  return data;
 }

 function checkSize(raw){
  if(typeof raw!=='string'||raw.length>maxBytes||new Blob([raw]).size>maxBytes){
   throw Error('Ukuran data Kebun Digital maksimal 4 MiB.');
  }
 }
 function decode(raw){
  checkSize(raw);
  let input;
  try{input=JSON.parse(raw)}catch{throw Error('File JSON tidak dapat dibaca.')}
  return validate(input);
 }
 function encode(data){
  const raw=JSON.stringify(data);
  checkSize(raw);
  return raw;
 }
 function read(){
  let raw=null,issue=null,data=empty();
  try{raw=localStorage.getItem(key)}catch{issue='blocked'}
  if(raw!==null){
   try{data=decode(raw)}catch{issue='damaged'}
  }
  snapshot={raw,issue};
  return {data,issue,raw};
 }
 function write(input){
  const previous=snapshot||read();
  if(previous.issue==='blocked')throw Error(blocked);
  if(previous.issue==='damaged')throw Error('Data kebun tidak dapat dibaca. Data asli tetap disimpan.');
  // Older callers may omit this collection. Only an explicit array can
  // remove existing labels, and all retained links are validated again.
  if(input&&input.weights===undefined&&previous.raw!==null){
   const stored=JSON.parse(previous.raw);
   if(stored.weights?.length)input={...input,weights:stored.weights};
  }
  const data=validate(input),raw=encode(data);
  let current;
  try{current=localStorage.getItem(key)}catch{throw Error(blocked)}
  if(current!==previous.raw)throw Error('Kebun berubah di tab lain. Muat ulang halaman.');
  try{localStorage.setItem(key,raw)}catch(error){
   if(error.name==='QuotaExceededError')throw Error('Penyimpanan browser penuh. Cadangkan data sebelum mengosongkan ruang.');
   throw Error(blocked);
  }
  snapshot={raw,issue:null};
  return data;
 }
 function exportJSON(data){return encode(validate(data))}
 function merge(input,raw){
  const current=validate(input),backup=decode(raw),added={plants:0,care:0,links:0};
  if(current.weights||backup.weights){
   current.weights??=[];
   backup.weights??=[];
   added.weights=0;
  }
  let skipped=0;
  for(const name of Object.keys(added)){
   const field=name==='links'?'scanId':'id';
   const existing=new Set(current[name].map(row=>row[field]));
   for(const row of backup[name]){
    if(existing.has(row[field])){skipped++;continue}
    current[name].push(row);
    added[name]++;
   }
  }
  // A local planting date may differ from the imported plant's date.
  // Recheck relationships and the combined size before offering to save.
  const data=validate(current);
  encode(data);
  return {data,added,skipped};
 }
 return Object.freeze({key,read,write,exportJSON,merge,maxBytes});
})();
