// Display rounded lengths only at the UI boundary. Keep full precision in history.
function physicalValue(value,unit='cm'){
 if(!Number.isFinite(value)||value<=0)return '—';
 if(value<.01)return '< 0,01 '+unit;
 return value.toLocaleString('id-ID',{maximumFractionDigits:value<1?2:1})+' '+unit;
}

function measurementDifference(measurement){
 const {axis,actualCm}=measurement.validation;
 const estimate=axis==='ruler'?measurement.ruler.distanceCm:axis==='length'?measurement.lengthCm:measurement.widthCm;
 const error=Math.abs(estimate-actualCm);
 const ratio=100*error/actualCm;
 const rounded=ratio>0&&ratio<.05?'< 0,05%':percent(ratio);
 return (error?physicalValue(error):'0 cm')+' ('+rounded+')';
}

// A synthetic overhead rosette. The square actually goes through marker detection.
function measurementExample(factor=1){
 const c=document.createElement('canvas');
 c.width=1120;c.height=840;
 const g=c.getContext('2d');
 const bg=g.createRadialGradient(540,390,20,540,390,760);
 bg.addColorStop(0,'#f9f5eb');bg.addColorStop(1,'#d4cdc0');
 g.fillStyle=bg;
 g.fillRect(0,0,c.width,c.height);
 for(let y=0;y<c.height;y+=40)for(let x=0;x<c.width;x+=40){
  g.fillStyle='#79635035';g.fillRect(x,y,2,2);
 }
 for(let i=0;i<19;i++){
  g.save();
  g.translate(650,420);
  g.rotate(i*2.4+.37);
  const r=factor*(390-15*i)*(1+.045*Math.cos(i*3));
  g.scale(r/360,r/360);
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(85,-35,142,-147,258,-113);
  g.bezierCurveTo(330,-91,330,-27,360,-4);
  g.bezierCurveTo(329,43,285,100,213,103);
  g.bezierCurveTo(100,108,84,31,0,0);
  const grad=g.createLinearGradient(0,0,360,0);
  grad.addColorStop(0,'#204922');
  grad.addColorStop(.6,'hsl('+(101-i*.7)+' 51% '+(29+i*1.5)+'%)');
  grad.addColorStop(1,'hsl('+(95-i*.8)+' 56% '+(40+i*1.6)+'%)');
  g.shadowColor='#161d13aa';g.shadowBlur=18;g.shadowOffsetY=11;
  g.fillStyle=grad;g.fill();g.clip();
  g.shadowColor='transparent';
  g.strokeStyle='#e8ffb87a';g.lineCap='round';
  g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(158,-22,359,-4);g.stroke();
  g.lineWidth=2;
  for(let j=40;j<315;j+=32)for(const s of [-1,1]){
   g.beginPath();g.moveTo(j,-9);g.quadraticCurveTo(j+60,s*14,j+120,s*135);g.stroke();
  }
  g.restore();
 }
 g.fillStyle='white';g.fillRect(39,531,260,260);
 const pattern=['000000','010110','001010','000110','000100','000000'];
 g.fillStyle='black';
 pattern.forEach((line,y)=>[...line].forEach((bit,x)=>{
  if(bit==='0')g.fillRect(79+30*x,571+30*y,30,30);
 }));
 return c;
}

function createMeasurement(canvas,redraw,refreshButtons){
 const overlay=$('#measureOverlay'),lengthInput=$('#refCm'),prompt=$('#meterPrompt');
 const panel=$('#measurePanel'),status=$('#calStatus'),help=$('#measurementHelp');
 const comparison=$('#physicalCheck'),axis=$('#checkAxis'),actual=$('#actualCm'),checkResult=$('#checkResult');
 const area=$('#measureArea'),wide=$('#measureWidth'),long=$('#measureLength'),distance=$('#measureDistance');
 const tools=$('.meterTools'),reference=$('#referenceTool'),rulerButton=$('#rulerTool');
 const pressed=(el,value)=>el.setAttribute('aria-pressed',String(value));
 const blank=()=>{area.textContent=wide.textContent=long.textContent=distance.textContent='—'};
 const active=()=>!panel.hidden;
 const pointDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const copy=points=>points.map(({x,y})=>({x,y}));
 let config,summary,mask,marker,frame,method,tool,manual,ruler,values,drag,cursor,started;
 $('#markerPdf').href=asset('Marker-TilikTunas.pdf');

 function reset(){
  config=summary=mask=marker=frame=drag=cursor=null;
  overlay.replaceChildren();
  overlay.setAttribute('hidden','');
  canvas.removeAttribute('tabindex');
  canvas.classList.remove('pointSelection');
  blank();
 }
 function begin(options){
  reset();
  config=options;
  const saved=config.previous;
  axis.value=saved?.validation?.axis||'width';
  actual.value=saved?.validation?String(saved.validation.actualCm).replace('.',','):'';
  comparison.open=false;
  // A history thumbnail uses different coordinates. Retain its real reference
  // length, but re-detect the marker or request new points on this image.
  const scale=saved||config.previewScale;
  method=scale?.method||'aruco';
  values={aruco:'5',manual:''};
  if(scale)values[method]=String(scale.cm).replace('.',',');
  manual=saved?.method==='manual'?copy(saved.points):[];
  ruler=saved?.ruler?copy(saved.ruler.points):[];
  tool='reference';
  started=false;
  setMode(!!options.measure);
 }
 function setMode(show){
  panel.hidden=tools.hidden=!show;
  $('#pixelPanel').hidden=$('.segModes').hidden=$('.segDownloads').hidden=show;
  $('#segTitle').textContent=show?'Ukur tanaman':'Segmentasi tanaman';
  pressed($('#segMeasure'),show);
  pressed($('#segPixels'),!show);
  overlay.toggleAttribute('hidden',!show);
  drag=cursor=null;
  lengthInput.value=values[method];
  if(show)canvas.tabIndex=0;else canvas.removeAttribute('tabindex');
  update();
  redraw();
 }
 function pending(){
  mask=summary=frame=drag=null;
  blank();
  overlay.replaceChildren();
  lengthInput.disabled=reference.disabled=rulerButton.disabled=$('#clearPoints').disabled=true;
  $('#calAuto').disabled=$('#calManual').disabled=true;
  comparison.hidden=true;
  prompt.textContent='Memproses foto…';
  status.textContent='';
  help.textContent='Gunakan acuan yang berada pada bidang yang sama dengan tanaman.';
 }
 function receive(data){
  mask=data.mask;
  summary=data.summary;
  marker=data.marker;
  if(!started&&!config.previous&&!config.previewScale&&marker.status!=='found')method='manual';
  started=true;
  lengthInput.value=values[method];
  lengthInput.disabled=$('#calAuto').disabled=$('#calManual').disabled=false;
  update();
 }
 function setMethod(next){
  if(method===next)return;
  method=next;
  tool='reference';
  drag=cursor=null;
  lengthInput.value=values[method];
  update();
 }

 function update(){
  if(!summary)return;
  const auto=method==='aruco',points=auto?marker.corners||[]:manual;
  const raw=values[method].trim().replace(',','.');
  const cm=/^(?:\d+\.?\d*|\.\d+)$/.test(raw)?Number(raw):NaN;
  pressed($('#calAuto'),auto);pressed($('#calManual'),!auto);
  $('#refLabel').textContent=auto?'Sisi hitam marker':'Panjang acuan';
  const missing={
   missing:'Marker tidak ditemukan.',multiple:'Ada lebih dari satu marker TilikTunas.',
   unsupported:'Deteksi ArUco tidak tersedia.'
  }[marker.status]||'';
  blank();
  frame=null;
  delete summary.measurement;
  let notice='',problem=false;
  const enabled=active()||!!config.previous||config.measured;
  if(enabled){
   const input={method,points:copy(points),cm};
   if(auto&&marker.status!=='found'){
    notice=missing+' Gunakan satu marker TilikTunas atau pilih Dua titik.';
    problem=true;
   }else if(!auto&&points.length<2){
    notice=(missing?missing+' ':'')+'Tandai dua ujung acuan, lalu isi panjang aslinya.';
   }else if(!summary.area){
    notice='Belum ada area hijau. Atur sensitivitas atau gunakan gambar lain.';
   }else{
    try{
     const size=FloraMeasure.analyze(mask,summary.width,summary.height,input);
     frame=size.frame;
     summary.measurement={...input,widthCm:size.widthCm,lengthCm:size.lengthCm,areaCm2:size.areaCm2};
     if(config.previous?.field)summary.measurement.field={...config.previous.field};
     wide.textContent=physicalValue(size.widthCm);
     long.textContent=physicalValue(size.lengthCm);
     area.textContent=physicalValue(size.areaCm2,'cm²');
     notice=auto?'ArUco ID 0 terdeteksi. Pastikan panjang sisi sesuai hasil cetak.':
      'Acuan '+physicalValue(cm)+' sepanjang '+Math.round(pointDistance(...points))+' px. Foto harus tegak lurus.';
     if(ruler.length===2){
      const distanceCm=FloraMeasure.distance(...ruler,input,summary.width,summary.height);
      summary.measurement.ruler={points:copy(ruler),distanceCm};
      distance.textContent=physicalValue(distanceCm);
     }
    }catch(e){notice=e.message;problem=true}
   }
  }
  if(active())config.measured=true;
  updateComparison();
  const valid=!!summary.measurement;
  if(!valid&&tool==='ruler')tool='reference';
  const drawingRuler=tool==='ruler',editable=!auto||drawingRuler;
  const selected=drawingRuler?ruler:manual;
  reference.disabled=auto&&!drawingRuler;
  rulerButton.disabled=!valid;
  $('#clearPoints').disabled=!editable||!selected.length;
  pressed(reference,!drawingRuler);pressed(rulerButton,drawingRuler);
  status.textContent=notice;
  status.classList.toggle('issue',problem);
  prompt.textContent=editable?(selected.length===0?'Pilih titik awal':selected.length===1?'Pilih titik akhir':'Geser titik untuk menyesuaikan'):
   valid?'Skala dari empat sudut marker':'Periksa acuan';
  const edge=summary.touchesEdge?'Seleksi menyentuh tepi foto. ':'';
  help.textContent=(config.simulation?'Simulasi dengan marker 5 cm. ':'')+edge+
   (drawingRuler?'Untuk tinggi pada foto samping, tandai pangkal hingga pucuk. Letakkan acuan pada bidang yang sama.':
    'Foto dari atas dengan acuan setinggi tajuk. Hasil mengikuti area hijau yang terlihat.');
  canvas.classList.toggle('pointSelection',active()&&editable);
  refreshButtons();
  render();
 }

 function updateComparison(){
  const measurement=summary?.measurement;
  comparison.hidden=!measurement;
  if(!measurement)return;
  delete measurement.validation;
  axis.querySelector('[value="ruler"]').disabled=!measurement.ruler;
  const raw=actual.value.trim().replace(',','.');
  const actualCm=Number(raw);
  if(axis.value==='ruler'&&!measurement.ruler){
   checkResult.textContent='Tandai kedua titik penggaris untuk membandingkan jarak.';
  }else if(!raw){
   checkResult.textContent='Masukkan ukuran sebenarnya dalam cm pada arah yang sama.';
  }else if(!/^(?:\d+\.?\d*|\.\d+)$/.test(raw)||actualCm<=0||actualCm>10000){
   checkResult.textContent='Pembanding harus lebih dari 0 dan maksimal 10.000 cm. Nilai ini belum disimpan.';
  }else{
   measurement.validation={axis:axis.value,actualCm};
   checkResult.textContent='Selisih absolut '+measurementDifference(measurement);
  }
 }
 actual.oninput=()=>{updateComparison();refreshButtons()};
 axis.onchange=()=>{actual.value='';updateComparison();refreshButtons()};
 function incomplete(){
  if(!summary)return '';
  if(!summary.measurement){
   return config.previous?'Lengkapi kalibrasi di Ukur dalam cm agar hasil lama tetap tersimpan.':'';
  }
  if(ruler.length&&!summary.measurement.ruler)return 'Lengkapi dua titik penggaris atau hapus keduanya.';
  if(actual.value.trim()&&!summary.measurement.validation)return 'Perbaiki atau kosongkan nilai pembanding pada Ukur dalam cm.';
  return '';
 }
 function render(){
  if(!active()||!summary)return;
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return;
  const convert=p=>({x:p.x*width/summary.width,y:p.y*height/summary.height});
  overlay.setAttribute('viewBox','0 0 '+width+' '+height);
  overlay.replaceChildren();
  const lime='#dcff86',blue='#69e1ff',amber='#ffc05c';
  function svg(type,attributes,text){
   const element=document.createElementNS('http://www.w3.org/2000/svg',type);
   for(const [key,val] of Object.entries(attributes))element.setAttribute(key,val);
   if(text)element.textContent=text;
   overlay.append(element);
  }
  function label(p,text,color){
   const w=Math.max(48,7*text.length+15);
   const x=Math.max(w/2,Math.min(width-w/2,p.x));
   const y=Math.max(11,Math.min(height-11,p.y));
   svg('rect',{x:x-w/2,y:y-11,width:w,height:22,rx:7,fill:'#102e25','fill-opacity':.94});
   svg('text',{x,y:y+4,'text-anchor':'middle',fill:color},text);
  }
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  function path(points,color,closed=false,dashed=false){
   svg(closed?'polygon':'polyline',{points:points.map(p=>p.x+','+p.y).join(' '),fill:'none',stroke:color,
    'stroke-width':dashed?1.5:2.5,'stroke-dasharray':dashed?'6 4':'none'});
  }
  if(frame){
   const f=frame.map(convert);
   path(f,lime,true,true);
   label(mid(f[0],f[1]),wide.textContent,lime);
   label(mid(f[1],f[2]),long.textContent,lime);
  }
  function line(points,color,text,auto=false){
   const screen=points.map(convert);
   if(screen.length>1){
    path(screen,color,auto);
    if(text){
     const p=mid(screen[0],screen[1]);
     label({x:p.x,y:p.y-17},text,color);
    }
   }
   for(const {x,y} of screen)svg('circle',{cx:x,cy:y,r:auto?3:6,fill:color,stroke:'#103b30','stroke-width':2});
  }
  const calibration=summary.measurement;
  line(method==='manual'?manual:marker.corners||[],blue,calibration?physicalValue(calibration.cm):'',method==='aruco');
  if(calibration)line(ruler,amber,calibration.ruler?distance.textContent:'');
  if(cursor){
   const {x,y}=convert(cursor);
   svg('path',{d:'M'+(x-9)+' '+y+'h18 M'+x+' '+(y-9)+'v18',stroke:'white','stroke-width':2});
  }
 }

 function clip(point){
  return {x:Math.max(0,Math.min(summary.width,point.x)),y:Math.max(0,Math.min(summary.height,point.y))};
 }
 function eventPoint(e){
  const box=canvas.getBoundingClientRect();
  return clip({x:(e.clientX-box.left)*summary.width/box.width,y:(e.clientY-box.top)*summary.height/box.height});
 }
 function selection(){return tool==='reference'?manual:ruler}
 function editable(){return active()&&summary&&(tool==='ruler'||method==='manual')}
 function addPoint(p){
  const points=selection();
  if(points.length===2)points.length=0;
  points.push(p);
  update();
 }
 canvas.onpointerdown=e=>{
  if(!editable()||!e.isPrimary||e.button!==0)return;
  cursor=null;
  canvas.setPointerCapture(e.pointerId);
  const p=eventPoint(e),points=selection();
  const radius=12*summary.width/canvas.clientWidth;
  const nearest=points.reduce((best,point,i)=>pointDistance(p,point)<(best<0?radius:pointDistance(p,points[best]))?i:best,-1);
  if(nearest>=0)drag={id:e.pointerId,index:nearest};
  else{
   addPoint(p);
   drag={id:e.pointerId,index:points.length-1,anchor:points.length===1?p:null};
  }
 };
 canvas.onpointermove=e=>{
  if(!editable()||!drag||drag.id!==e.pointerId)return;
  const p=eventPoint(e);
  if(drag.anchor){
   if(pointDistance(p,drag.anchor)<6*summary.width/canvas.clientWidth)return;
   drag.index=1;
   drag.anchor=null;
  }
  selection()[drag.index]=p;
  update();
 };
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.onkeydown=e=>{
  if(!editable())return;
  const movement={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(!Object.hasOwn(movement,e.key)&&e.key!=='Enter')return;
  e.preventDefault();
  cursor??={x:summary.width/2,y:summary.height/2};
  if(e.key==='Enter'){addPoint({...cursor});return}
  const [x,y]=movement[e.key],step=e.shiftKey?10:1;
  cursor=clip({x:cursor.x+x*step,y:cursor.y+y*step});
  render();
 };
 canvas.onblur=()=>{cursor=null;render()};
 $('#calAuto').onclick=()=>setMethod('aruco');
 $('#calManual').onclick=()=>setMethod('manual');
 $('#segMeasure').onclick=()=>setMode(true);
 $('#segPixels').onclick=()=>setMode(false);
 reference.onclick=()=>{tool='reference';cursor=null;update()};
 rulerButton.onclick=()=>{tool='ruler';cursor=null;update()};
 $('#clearPoints').onclick=()=>{
  selection().length=0;
  if(tool==='ruler'&&axis.value==='ruler'){axis.value='width';actual.value=''}
  update();
 };
 lengthInput.oninput=()=>{values[method]=lengthInput.value;update()};
 return {begin,pending,reset,active,receive,render,incomplete};
}
