import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/garden-days.js';
import '../public/sequence.js';
const {order,filter,groups,dimensions,compare}=globalThis.FloraSequence;
function frame(scanId,date,view='top',width=10,method='aruco'){
 return {link:{plantId:'a',scanId,date,view,height:false},
  entry:{pic:'fixture',type:'Lokal',segment:{touchesEdge:false,measurement:{
   method,widthCm:width,lengthCm:8,areaCm2:width*8,ruler:{distanceCm:width}}}}};
}
test('timeline uses observation dates then scan IDs, never mixes plants or missing and sample photos',()=>{
 const a=frame(45,'2025-01-02'),b=frame(5,'2025-01-03'),c=frame(50,'2025-01-02');
 const d=frame(60,'2025-01-04');d.link.plantId='b';
 const e=frame(15,'2025-01-01');e.entry.type='Contoh';
 const input=[b,c,d,a,e,{link:b.link}];
 assert.deepEqual(order(input,'a'),[a,c,b]);
 assert.equal(input[0],b);
});
test('view groups prioritize different dates, preserving repeated observations in playback',()=>{
 const input=[frame(1,'2025-01-03','side'),frame(2,'2025-01-03','side'),frame(3,'2025-01-03','side'),
  frame(4,'2025-01-03'),frame(5,'2025-01-04')];
 assert.deepEqual(groups(input),[{view:'top',count:2,days:2},{view:'side',count:3,days:1}]);
 assert.equal(filter(input,'all').length,5);
 assert.equal(filter(input,'side').length,3);
 assert.equal(compare(input[0],input[1]),null);
 assert.equal(compare(input[0],input[4]),null);
});
test('a pair uses the two selected photos, actual calendar days and the earlier measurement as baseline',()=>{
 const a=frame(1,'2024-02-28'),b=frame(2,'2024-03-01','top',7);
 const result=compare(a,b);
 assert.equal(result.days,2);
 assert.equal(result.issue,null);
 assert.deepEqual(result.metrics[0],{name:'Lebar',start:10,end:7,unit:'cm',change:-3,daily:-1.5,percent:-30});
 assert.equal(result.metrics[1].percent,0);
 assert.equal(result.metrics[2].unit,'cm²');
 assert.equal(result.metrics[2].change,-24);
 assert.equal(compare(b,a),null);
 b.link.plantId='other';
 assert.equal(compare(a,b),null);
});
test('restrict numerical comparisons to compatible methods, complete boundaries and confirmed heights',()=>{
 const a=frame(1,'2025-01-01','side'),b=frame(2,'2025-01-06','side',15);
 a.link.height=true;
 assert.equal(compare(a,b).issue,'unmeasured');
 b.link.height=true;
 assert.equal(compare(a,b).metrics[0].daily,1);
 b.entry.segment.measurement.method='manual';
 assert.equal(compare(a,b).issue,'method');
 assert.equal(compare(a,b).metrics[0].change,null);
 b.entry.segment.touchesEdge=true;
 assert.equal(compare(a,b).issue,'edge');
 assert.equal(compare(a,b).metrics[0].percent,null);
 assert.deepEqual(dimensions(frame(3,'2025-01-06','other')),[]);
 delete b.entry.segment;
 assert.equal(compare(a,b).metrics.length,0);
});
