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
 function date(value,planted){
  // Compare calendar dates, independent of the browser's UTC offset.
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'1900-01-01'||
     !Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value){
   throw Error('Masukkan tanggal yang valid mulai tahun 1900.');
  }
  if(planted&&value<planted)throw Error('Tanggal perawatan atau foto mendahului tanggal tanam.');
  return value;
 }
 function validate(input){
  if(input?.version!==1||!Array.isArray(input.plants)||!Array.isArray(input.care)||!Array.isArray(input.links)){
   throw Error('Format atau versi cadangan Kebun Digital tidak didukung.');
  }
  const data=empty(),plants=new Map(),logs=new Set(),scans=new Set();
  for(const p of input.plants){
   const plant={
    id:id(p?.id),name:text(p.name,60,true),species:text(p.species,80),planted:date(p.planted),
    location:text(p.location,80),medium:text(p.medium,80),
    waterEvery:interval(p.waterEvery),feedEvery:interval(p.feedEvery)
   };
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
   scans.add(link.scanId);
   data.links.push(link);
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
