import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {setImmediate} from 'node:timers/promises';

const source=['shape','cloud'].map(name=>readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8')).join('\n');

function viewer(){
 const calls=[],labels=[],paints=[];
 const root={
  dataset:{},clientWidth:320,clientHeight:240,
  replaceChildren(canvas){this.canvas=canvas},
  setPointerCapture(){}
 };
 const ctx={
  drawImage(){},putImageData(picture){calls.push('paint');paints.push(picture.data.filter((v,i)=>i%4===3&&v).length)},
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  getImageData(){return {width:3,height:1,data:new Uint8ClampedArray([20,200,5,255,200,40,5,255,1,90,4,127])}}
 };
 let frame,resolveImport;
 const module=new Promise(resolve=>resolveImport=resolve);
 const context={
  document:{createElement:()=>({getContext:()=>ctx})},
  matchMedia:()=>({matches:true}),
  ResizeObserver:class{observe(){} disconnect(){calls.push('disconnect')}},
  requestAnimationFrame(fn){frame=fn;return 1},
  cancelAnimationFrame(){frame=null}
 };
 runInNewContext(source,context);
 context.loadThree=()=>module;
 const image={naturalWidth:3,naturalHeight:1};
 const release=context.mountCloud(root,image,true,label=>labels.push(label));
 function draw(){
  const fn=frame;
  frame=null;
  fn?.(500);
 }
 return {calls,labels,paints,root,draw,release,resolveImport,colors:context.pixels(image,3),highlight:context.pixels(image,3,true)};
}

test('green overlay matches the percentage and excludes transparent pixels',()=>{
 const {colors,highlight,release}=viewer();
 assert.equal(colors.mask,undefined);
 assert.equal(colors.green,highlight.green);
 assert.deepEqual([...highlight.mask.data],[160,255,75,90,6,19,29,185,0,0,0,0]);
 release();
});

// Exercise the renderer lifecycle without a network connection or GPU.
function mockThree(calls,fail=false){
 return {
  Scene:class{add(){}},
  OrthographicCamera:class{position={};updateProjectionMatrix(){}},
  WebGLRenderer:class{
   domElement=new EventTarget();
   setPixelRatio(){}
   setSize(){}
   render(){if(fail)throw Error('GPU lost');calls.push('render')}
   dispose(){calls.push('dispose')}
   forceContextLoss(){calls.push('release')}
  },
  BufferGeometry:class{setAttribute(){} dispose(){calls.push('geometry')}},
  Color:class{setRGB(){}},
  Float32BufferAttribute:class{},
  PointsMaterial:class{dispose(){calls.push('material')}},
  Points:class{rotation={set(){}}}
 };
}

test('Canvas paints before reporting, ignores transparent pixels and redraws on drag',()=>{
 const {colors,calls,labels,paints,root,draw,release}=viewer();
 assert.equal(colors.green,'50.0');
 assert.deepEqual(labels,[]);
 draw();
 assert.equal(root.dataset.renderer,'canvas');
 assert.deepEqual(labels,['Canvas 2D']);
 assert.equal(calls.length,1);
 assert.ok(paints[0]>0);
 draw();
 assert.equal(calls.length,1);
 root.onpointerdown({pointerId:1,clientX:3,clientY:8});
 root.onpointermove({pointerId:1,clientX:70,clientY:9});
 draw();
 assert.equal(calls.length,2);
 assert.deepEqual(labels,['Canvas 2D']);
 release();
 assert.equal(root.dataset.renderer,undefined);
 assert.equal(root.canvas,undefined);
});

test('WebGL reports only after rendering, then recovers on context loss',async()=>{
 const {calls,labels,root,draw,release,resolveImport}=viewer();
 draw();
 resolveImport(mockThree(calls));
 await setImmediate();
 assert.equal(root.dataset.renderer,'canvas');
 draw();
 assert.equal(calls.at(-1),'render');
 assert.equal(root.dataset.renderer,'webgl');
 root.canvas.dispatchEvent(new Event('webglcontextlost'));
 draw();
 assert.equal(root.dataset.renderer,'canvas');
 assert.deepEqual(labels,['Canvas 2D','Three.js · WebGL','Canvas 2D']);
 assert.equal(calls.at(-1),'paint');
 release();
 release();
 for(const call of ['geometry','material','dispose','disconnect']){
  assert.equal(calls.filter(x=>x===call).length,1);
 }
});

test('WebGL paint failure keeps Canvas visible and disposes GPU resources',async()=>{
 const {calls,labels,root,draw,release,resolveImport}=viewer();
 resolveImport(mockThree(calls,true));
 await setImmediate();
 draw();
 assert.deepEqual(labels,['Canvas 2D']);
 assert.equal(root.dataset.renderer,'canvas');
 assert.ok(calls.includes('dispose'));
 assert.equal(calls.at(-1),'paint');
 release();
});

test('leaving a viewer prevents late imports and draws from touching the next view',async()=>{
 const {calls,labels,root,draw,release,resolveImport}=viewer();
 release();
 root.dataset.renderer='next';
 resolveImport(mockThree(calls));
 await setImmediate();
 draw();
 assert.deepEqual(labels,[]);
 assert.deepEqual(calls,['disconnect']);
 assert.equal(root.dataset.renderer,'next');
});
