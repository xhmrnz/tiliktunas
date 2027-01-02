import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const context={};
runInNewContext(readFileSync(new URL('../public/shape.js',import.meta.url),'utf8')+'\nglobalThis.shape=shapePoints;',context);
const SIZE=200,leaf=[40,150,50],pot=[230,225,215];

// A white pot with three leaves on stems, drawn without a background.
function drawing(paint){
 const data=new Uint8ClampedArray(SIZE*SIZE*4);
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const color=paint(x,y);
  if(color)data.set([...color,255],(y*SIZE+x)*4);
 }
 return {width:SIZE,height:SIZE,data};
}
const inside=(x,y,cx,cy,r)=>(x-cx)**2+(y-cy)**2<r*r;
const plant=drawing((x,y)=>{
 if(inside(x,y,100,45,30)||inside(x,y,45,85,22)||inside(x,y,155,85,22))return leaf;
 if(y>=140&&y<190&&Math.abs(x-100)<=30)return pot;
 if(y<140&&y>=45&&Math.abs(x-100)<=2)return leaf;
 if(y<140&&y>=100&&Math.abs(Math.abs(x-100)-(140-y)*1.3)<=2)return leaf;
});
const range=(points,axis)=>{
 const values=points.map(p=>p[axis]);
 return Math.max(...values)-Math.min(...values);
};

test('a cutout plant has volume, a round pot and leaves on every side',()=>{
 const {round,points}=context.shape(plant);
 assert.equal(round,true);
 assert.ok(points.every(p=>p.every(Number.isFinite)));
 // Seen from the side the plant stays nearly as wide as from the front.
 assert.ok(range(points,2)>range(points,0)*.7,'Tampak samping tidak boleh pipih');
 const white=points.filter(p=>p[3]>p[4]*.95&&p[4]>150);
 assert.ok(Math.abs(range(white,0)-range(white,2))<.02,'Pot harus bulat');
 assert.ok(Math.abs(range(white,0)-61/SIZE)<.02,'Lebar pot mengikuti gambar');
 const green=points.filter(p=>p[4]>p[3]*1.06);
 for(const side of [p=>p[2]>.1,p=>p[2]<-.1,p=>p[0]>.1,p=>p[0]<-.1])assert.ok(green.filter(side).length>300);
});

test('the front of a cutout still matches the picture',()=>{
 const {points}=context.shape(plant);
 const front=new Set(points.map(([x,y])=>Math.round(x*SIZE+100)+','+Math.round(y*SIZE)));
 const middle=(15+189)/2;
 let hit=0,total=0;
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++)if(inside(x,y,45,85,20)||inside(x,y,100,45,28)){
  total++;
  for(const dx of [-1,0,1])if(front.has((x+dx)+','+Math.round(middle-y))){hit++;break}
 }
 assert.ok(hit/total>.97,hit+' dari '+total);
});

test('a cutout without a pot and a full photo are both supported',()=>{
 const bush=context.shape(drawing((x,y)=>inside(x,y,100,100,60)&&leaf));
 assert.equal(bush.round,true);
 assert.ok(range(bush.points,2)>.2);
 const photo=context.shape(drawing((x,y)=>inside(x,y,100,100,60)?leaf:[90,60,40]));
 assert.equal(photo.round,false);
 assert.equal(photo.points.length,SIZE*SIZE);
 assert.ok(range(photo.points,2)<.3);
 assert.deepEqual([...context.shape(drawing(()=>null)).points],[]);
});
