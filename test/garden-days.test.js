import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/garden-days.js';
const {shift,between,local,schedule}=globalThis.FloraDays;
const plant={id:'a',planted:'2024-02-27',waterEvery:2,feedEvery:10};

test('plant age follows local calendar days across leap year and time changes',()=>{
 assert.equal(local(new Date(2024,1,29,0,1)),'2024-02-29');
 assert.equal(local(new Date(2024,1,29,23,59)),'2024-02-29');
 assert.equal(between('2024-02-27','2024-03-01'),3);
 assert.equal(shift('2024-12-31',1),'2025-01-01');
 assert.equal(shift('2025-01-01',-1),'2024-12-31');
});
test('reminders start at planting and disabled schedules stay absent',()=>{
 assert.deepEqual(schedule(plant,[],'2024-02-29'),[
  {type:'water',date:'2024-02-29',days:0,every:2},
  {type:'feed',date:'2024-03-08',days:8,every:10}
 ]);
 assert.deepEqual(schedule({...plant,waterEvery:0,feedEvery:0},[]),[]);
});
test('only the latest care of the same plant and type affects each due day',()=>{
 const care=[
  {type:'water',plantId:'b',date:'2024-03-09'},
  {type:'water',plantId:'a',date:'2024-03-06'},
  {type:'water',plantId:'a',date:'2024-03-03'},
  {type:'feed',plantId:'a',date:'2024-03-04'}
 ];
 const result=schedule(plant,care,'2024-03-10');
 assert.equal(result[0].days,-2);
 assert.equal(result[1].days,4);
 assert.equal(schedule(plant,care.filter(c=>c.date!=='2024-03-06'),'2024-03-10')[0].days,-5);
});
