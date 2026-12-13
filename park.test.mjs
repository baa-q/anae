import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stages,move,apply,cells,center,lot,exitPoints,dragLimit} from './park-rules.mjs';
import {solutions} from './park-solutions.mjs';
const counts=[4,9,14,20,26,36,46,56];
const car=(id,x,y,axis,length=2)=>({id,x,y,axis,length});
function check(s,state){
 const set=new Set();
 for(const c of state.filter(c=>!c.out))for(const [x,y] of cells(c)){
  assert.ok(x>=0&&x<s.w&&y>=0&&y<s.h);
  const key=[x,y].join();assert.ok(!set.has(key),'overlap at '+key);set.add(key);
 }
}
test('eight complete lots have the approved rising totals with globally unique stable cars',()=>{
 assert.deepEqual(stages.map(s=>s.count),counts);
 assert.deepEqual(stages.map(s=>s.cars.length),counts);
 for(const s of stages){
  check(s,s.cars);assert.equal(new Set(s.cars.map(c=>c.id)).size,s.count);
  assert.ok(s.cars.every(c=>!('z' in c)));
 }
});
test('all 8 replays drive every car out through the same curb opening',()=>{
 for(const [i,s] of stages.entries()){
  let a=s.cars;
  for(const [id,d] of solutions[i]){
   const m=move(s,a,id,d);assert.ok(m.exit,s.title);
   const prev=a.find(c=>c.id===id);
   assert.equal(prev.axis==='x'?prev.y:prev.x,prev.axis==='x'?m.y:m.x);
   const route=exitPoints(s,prev,m),b=lot(s);
   assert.deepEqual(route.at(-1),[b.exit,b.bottom+1.45]);
   assert.equal(route.at(-2)[0],b.exit);
   const [x,y]=center({...prev,x:m.x,y:m.y});
   assert.ok(route[0][0]===x||route[0][1]===y);
   assert.ok(route.slice(0,-1).every(([x,y])=>x>b.left&&x<b.right&&y>b.top&&y<b.bottom));
   a=apply(a,m);check(s,a);
  }
  assert.ok(a.every(c=>c.out));
 }
});
test('a perpendicular vehicle blocks the neighboring row globally and reversing may exit',()=>{
 const s={w:7,h:5}, a=[car(0,1,2,'x'),car(1,4,0,'y',3)];
 assert.equal(dragLimit(s,a,a[0],1),1);
 const n=move(s,a,0,99);
 assert.equal(n.steps,1);assert.ok(n.blocked);assert.equal(n.exit,false);
 assert.ok(move(s,a,0,-1).exit);
 const ar=apply(a,move(s,a,1,-1));
 assert.ok(move(s,ar,0,1).exit);
 assert.equal(move(s,ar,1,1),null);
 assert.equal(move(s,a,0,Infinity),null);
});
test('late lots start with many cars blocked in both directions',()=>{
 for(const s of stages.slice(4)){
  const blocked=s.cars.filter(c=>!move(s,s.cars,c.id,1).exit&&!move(s,s.cars,c.id,-1).exit);
  assert.ok(blocked.length>=s.count*.50,s.title);
 }
});
