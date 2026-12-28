// Read-only viewer. Moving through the timeline never writes to the garden.
globalThis.FloraTimeline=(()=>{
 const {groups,filter,compare,dimensions}=FloraSequence;
 const views={top:'Atas',side:'Samping',other:'Lainnya',all:'Semua sudut'};
 const fmt=new Intl.DateTimeFormat('id-ID',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
 const date=f=>fmt.format(new Date(f.link.date+'T00:00:00Z'));
 const decimal=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2});
 const number=n=>n&&Math.abs(n)<.005?'≈ 0':decimal.format(n);
 const signed=n=>(n>=.005?'+':'')+number(n);
 const art={
  play:'<path d="M6 4v16l14-8Z" fill="currentColor"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  compare:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M12 4v16"/>',
  previous:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',
  export:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  wipe:'<path d="M12 3v18M8 12H2l3-3m-3 3 3 3m11-3h6l-3-3m3 3-3 3"/>'
 };
 const icon=key=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+art[key]+'</svg>';
 const control=(id,text,key)=>'<button type="button" id="'+id+'">'+icon(key)+text+'</button>';
 function actions(frames){
  if(frames.length<2)return '';
  const canPair=groups(frames).some(g=>g.days>1);
  return '<div class="timeActions">'+control('openTimeline','Timelapse','play')+
   (canPair?control('openComparison','Bandingkan foto','compare'):'')+'</div>';
 }
 const markup=
  '<div class="timeToolbar"><div class="timeTabs">'+control('timeMovie','Timelapse','play')+
   control('timeCompare','Bandingkan','compare')+'</div>'+
   '<label>Sudut foto<select id="timeView"></select></label></div>'+
  '<section id="timeCinema">'+
   '<div class="timeMedia"><div class="timeImage"><img id="timePhoto" alt=""><span id="timeBadge"></span></div>'+
   '<div class="timeTransport"><button id="timePlay" type="button" aria-pressed="false" aria-label="Putar">'+icon('play')+'</button>'+
    '<input id="timeIndex" type="range" min="0" value="0" aria-label="Pilih foto">'+
    '<span id="timePosition"></span><button id="timePrev" type="button" aria-label="Foto sebelumnya">'+icon('previous')+'</button>'+
    '<button id="timeNext" type="button" aria-label="Foto berikutnya">'+icon('next')+'</button></div></div>'+
   '<div class="timeSettings"><div class="timeReading"><small id="timeAngle"></small><h3 id="timeDate"></h3>'+
    '<div id="timeValues"></div></div>'+
    '<div class="timeOptions"><label>Kecepatan<select id="timeSpeed"><option value="0.5">2 detik / foto</option>'+
    '<option value="1" selected>1 detik / foto</option><option value="2">0,5 detik / foto</option><option value="4">0,25 detik / foto</option></select></label>'+
    '<label><input type="checkbox" id="timeLoop">Ulangi pemutaran</label>'+
    control('timeExport','Unduh WebM','export')+
    '<small id="timeExportNote"></small></div></div>'+
   '<div id="timeFilm" aria-label="Urutan pengamatan"></div></section>'+
  '<section id="timePair" hidden>'+
   '<div class="timeChoices"><label>Foto awal<select id="timeFrom"></select></label>'+
   '<label>Foto akhir<select id="timeTo"></select></label>'+
    control('timeWipe','Geser batas','wipe')+'</div>'+
   '<div class="timeImages"><div><img id="timeBefore" alt=""><span></span></div><div><img id="timeAfter" alt=""><span></span></div>'+
    '<div id="timeDivider" hidden>'+icon('wipe')+'</div>'+
    '<input id="timeSplit" type="range" min="0" max="100" value="50" aria-label="Persentase tampilan foto awal" hidden></div>'+
   '<div id="timeDiff" aria-live="polite"></div></section>'+
  '<p id="timeStatus" role="status" hidden></p>';
 function open(frames,name,demo=false,startCompare=false){
  if(frames.length<2)return;
  const byView=groups(frames);
  modal('<div id="timeline"><h2>'+esc(name)+(demo?' <small>Simulasi</small>':'')+'</h2>'+markup+'</div>');
  const root=$('#timeline'),view=$('#timeView'),movie=$('#timeMovie'),pair=$('#timeCompare');
  const index=$('#timeIndex'),play=$('#timePlay'),speed=$('#timeSpeed'),loop=$('#timeLoop');
  const photo=$('#timePhoto'),film=$('#timeFilm'),previous=$('#timePrev'),next=$('#timeNext');
  const from=$('#timeFrom'),to=$('#timeTo'),wipe=$('#timeWipe'),split=$('#timeSplit');
  const status=$('#timeStatus'),exporter=$('#timeExport'),exportNote=$('#timeExportNote');
  const canExport=FloraVideo.supported();
  const lifetime=new AbortController();
  const signal=lifetime.signal;
  let selected=[],at=0,comparing=false,playing=false,timeout,job;
  const active=()=>!signal.aborted&&dialog.open&&root.isConnected;
  const pressed=(node,value)=>node.setAttribute('aria-pressed',String(value));
  function say(text){
   status.hidden=!text;
   status.textContent=text;
  }
  function pause(){
   clearTimeout(timeout);
   playing=false;
   pressed(play,false);
   play.setAttribute('aria-label','Putar');
   play.innerHTML=icon('play');
  }
  function stop(){
   pause();
   job?.abort();
  }
  function dispose(){
   stop();
   lifetime.abort();
   root.remove();
  }
  dialog.addEventListener('close',dispose,{once:true,signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},{signal});
  window.addEventListener('pagehide',stop,{signal});
  function progress(){
   // A fixed hold time per still lets the user inspect every photo, regardless of
   // how many days elapsed in the garden. Day gaps are reflected in the readings.
   clearTimeout(timeout);
   if(!playing)return;
   timeout=setTimeout(()=>{
    if(!active()||document.hidden||!playing)return pause();
    if(at===selected.length-1&&!loop.checked)return pause();
    show((at+1)%selected.length);
    progress();
   },1000/Number(speed.value));
  }
  function show(i){
   at=Math.min(selected.length-1,Math.max(0,i));
   const f=selected[at];
   index.value=at;
   index.setAttribute('aria-valuetext',date(f)+' · foto '+(at+1)+' dari '+selected.length);
   previous.disabled=!!job||at===0;
   next.disabled=!!job||at===selected.length-1;
   $('#timePosition').textContent=(at+1)+' / '+selected.length;
   photo.alt='Pengamatan '+date(f)+', sudut '+views[f.link.view].toLowerCase();
   photo.src=f.entry.pic;
   $('#timeBadge').textContent=date(f);
   $('#timeDate').textContent=date(f);
   const elapsed=FloraDays.between(selected[0].link.date,f.link.date);
   $('#timeAngle').textContent=views[f.link.view]+' · '+(elapsed?elapsed+' hari dari foto awal':'Tanggal awal');
   const values=dimensions(f);
   $('#timeValues').innerHTML=values.length?values.map(([k,v,u])=>row(k,number(v)+' '+u)).join(''):
    '<p>Tidak ada ukuran untuk sudut ini.</p>';
   const current=film.children[at];
   film.querySelector('[aria-current]')?.removeAttribute('aria-current');
   current.setAttribute('aria-current','true');
   revealFrame();
  }
  function revealFrame(){
   const current=film.children[at];
   if(!current||!film.clientWidth)return;
   const left=current.offsetLeft-film.scrollLeft;
   if(left<0||left+current.offsetWidth>film.clientWidth)film.scrollLeft=current.offsetLeft-(film.clientWidth-current.offsetWidth)/2;
  }
  const resize=new ResizeObserver(revealFrame);
  resize.observe(film);
  signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
  function seek(i){pause();say('');show(i)}
  play.onclick=()=>{
   if(playing)return pause();
   say('');
   if(at===selected.length-1)show(0);
   playing=true;
   pressed(play,true);
   play.setAttribute('aria-label','Jeda');
   play.innerHTML=icon('pause');
   progress();
  };
  photo.onerror=()=>{pause();say('Pratinjau foto tidak dapat dibaca. Periksa foto di Riwayat.')};
  previous.onclick=()=>seek(at-1);
  next.onclick=()=>seek(at+1);
  index.oninput=()=>seek(index.valueAsNumber);
  speed.onchange=()=>{progress();exportLabel()};
  film.onclick=e=>{
   const b=e.target.closest('button');
   if(b&&!job)seek(Number(b.dataset.index));
  };
  function populate(){
   selected=filter(frames,view.value);
   const multi=selected.length>1;
   index.max=selected.length-1;
   play.disabled=index.disabled=loop.disabled=speed.disabled=!multi;
   const possible=canCompare();
   pair.disabled=!possible;
   film.innerHTML=selected.map((frame,i)=>'<button type="button" data-index="'+i+'" aria-label="Foto '+(i+1)+', '+date(frame)+'">'+
    '<img alt="" loading="lazy" src="'+esc(frame.entry.pic)+'"><small>'+esc(date(frame).split(' ').slice(0,2).join(' '))+'</small></button>').join('');
   show(0);
   exportLabel();
   if(!possible)say('Bandingkan foto dari dua tanggal berbeda dengan sudut yang sama.');
  }
  function exportLabel(){
   const disabled=!canExport||selected.length<2;
   exporter.disabled=disabled;
   exportNote.textContent=!canExport?'Browser ini belum mendukung ekspor WebM.':
    disabled?'Pilih sedikitnya dua foto.':
    'Satu putaran · '+number(selected.length/Number(speed.value))+' detik · Dibuat di perangkat ini.';
  }
  async function download(){
   if(job){job.abort();return}
   pause();
   const controller=job=new AbortController();
   const lock=[play,previous,next,loop,speed,index,view,movie,pair,...film.children];
   for(const el of lock)el.disabled=true;
   exporter.textContent='Batalkan ekspor';
   say('');
   const exporting=i=>{exportNote.textContent='Membuat video '+i+' / '+selected.length+'. Biarkan tab ini aktif.'};
   exporting(0);
   try{
    const blob=await FloraVideo.record(selected,{fps:Number(speed.value),signal:controller.signal,demo,onProgress:exporting});
    if(!active()||controller.signal.aborted)return;
    const a=document.createElement('a');
    const url=a.href=URL.createObjectURL(blob);
    a.download='tiliktunas-timelapse-'+(demo?'simulasi-':'')+selected[0].link.date+'-'+selected.at(-1).link.date+'.webm';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    say('Video siap. Periksa unduhan browser.');
   }catch(e){
    if(active())say(e.name==='AbortError'?'Ekspor dibatalkan.':e.message||'Video tidak dapat dibuat.');
   }finally{
    job=null;
    if(active()){
     for(const el of lock)el.disabled=false;
     pair.disabled=!canCompare();
     exporter.innerHTML=icon('export')+'Unduh WebM';
     exportLabel();
     show(at);
    }
   }
  }
  exporter.onclick=download;
  function canCompare(){
   return byView.some(g=>g.days>1&&(g.view===view.value||view.value==='all'));
  }
  const images=$('.timeImages'),divider=$('#timeDivider');
  function position(){
   images.style.setProperty('--split',split.value+'%');
   split.setAttribute('aria-valuetext','Foto awal '+split.value+' persen');
  }
  function setWipe(enabled){
   images.classList.toggle('timeWiping',enabled);
   divider.hidden=split.hidden=!enabled;
   pressed(wipe,enabled);
   wipe.innerHTML=icon(enabled?'compare':'wipe')+(enabled?'Berdampingan':'Geser batas');
   split.value=50;
   position();
  }
  split.oninput=position;
  wipe.onclick=()=>setWipe(split.hidden);
  const current=el=>selected.find(f=>String(f.link.scanId)===el.value);
  function showPair(){
   const a=current(from),b=current(to);
   const diff=compare(a,b);
   if(!diff)return;
   for(const [id,f,label] of [['#timeBefore',a,'Awal'],['#timeAfter',b,'Akhir']]){
    const image=$(id);
    image.src=f.entry.pic;
    image.alt=label+' · '+date(f);
    image.nextElementSibling.textContent=label+' · '+date(f);
    image.onerror=()=>say('Foto tidak dapat dibaca. Periksa kembali Riwayat.');
   }
   const notes={
    edge:'Area hijau menyentuh tepi foto. Periksa apakah seluruh tanaman terlihat.',
    method:'Metode kalibrasi berbeda. Gunakan metode yang sama untuk menghitung perubahan.',
    unmeasured:view.value==='side'?'Konfirmasi penggaris sebagai tinggi pada kedua foto samping untuk membandingkan angkanya.':
     view.value==='other'?'Sudut lainnya hanya mendukung perbandingan visual.':'Kedua foto perlu ukuran dalam cm untuk menghitung perubahan.'
   };
   const table=diff.metrics.map(m=>{
    const unit=' '+m.unit;
    const values=number(m.start)+unit+' → '+number(m.end)+unit;
    const change=m.change===null?'':signed(m.change)+unit+(m.percent===null?'':' ('+signed(m.percent)+'%)');
    return '<div><span>'+m.name+'</span><b>'+esc(values)+'</b>'+(change?'<strong>'+esc(change)+'</strong>'+
     '<small>'+esc(signed(m.daily)+unit)+' per hari</small>':'')+'</div>';
   }).join('');
   $('#timeDiff').innerHTML='<h3>Selang '+diff.days+' hari</h3>'+
    (table?'<div class="timeMetrics">'+table+'</div>':'')+
    '<p>'+esc(notes[diff.issue]||'Perubahan dihitung dari kedua foto pilihan. Periksa arah acuan dan jarak kamera saat membandingkan tampilan.')+'</p>';
  }
  function choices(input,items){
   input.replaceChildren(...items.map(f=>{
    const label=date(f)+(f.sameDate?' · '+f.sameDate:'');
    return new Option(label,String(f.link.scanId));
   }));
  }
  function destinations(){
   const start=current(from).link.date;
   const previous=to.value;
   choices(to,selected.filter(f=>f.link.date>start));
   to.value=Array.from(to.options).some(o=>o.value===previous)?previous:to.options[to.length-1].value;
   showPair();
  }
  from.onchange=destinations;
  to.onchange=showPair;
  function compareMode(){
   if(!canCompare()||job)return;
   pause();
   comparing=true;
   if(view.value==='all')view.value=byView[0].view;
   const counts=new Map(),seen=new Map();
   const sameView=filter(frames,view.value);
   for(const {link} of sameView)counts.set(link.date,(counts.get(link.date)||0)+1);
   selected=sameView.map(f=>{
    const key=f.link.date;
    if(counts.get(key)===1)return f;
    seen.set(key,(seen.get(key)||0)+1);
    return {...f,sameDate:seen.get(key)};
   });
   for(const o of view.options)o.disabled=!byView.some(g=>g.view===o.value&&g.days>1);
   $('#timeCinema').hidden=true;
   $('#timePair').hidden=false;
   pressed(movie,false);
   pressed(pair,true);
   say('');
   setWipe(false);
   choices(from,selected.filter(f=>f.link.date<selected.at(-1).link.date));
   to.replaceChildren();
   destinations();
  }
  function movieMode(){
   pause();
   comparing=false;
   for(const o of view.options)o.disabled=false;
   $('#timePair').hidden=true;
   $('#timeCinema').hidden=false;
   pressed(movie,true);
   pressed(pair,false);
   say('');
   populate();
  }
  movie.onclick=()=>{if(comparing)movieMode()};
  pair.onclick=()=>{if(!comparing)compareMode()};
  view.onchange=()=>comparing?compareMode():movieMode();
  view.replaceChildren(new Option('Semua sudut','all'),...byView.map(g=>new Option(views[g.view]+' · '+g.count+' foto',g.view)));
  view.value=byView[0].days>1||byView.length===1?byView[0].view:'all';
  if(startCompare&&canCompare())compareMode();
  else movieMode();
 }
 return Object.freeze({actions,open});
})();
