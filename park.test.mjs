import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stages,move,apply,cells,center,lot,hasGate,sideFor,exitPoint,curbSegments,GATE_HALF,dragLimit} from './park-rules.mjs';
import {solutions} from './park-solutions.mjs';
const counts=[4,9,14,20,26,36,46,56];
const car=(id,x,y,axis,length=2)=>({id,x,y,axis,length});
const sideNames=['left','right','top','bottom'];
function check(s,state){
 const set=new Set();
 for(const c of state.filter(c=>!c.out))for(const [x,y] of cells(c)){
  assert.ok(x>=0&&x<s.w&&y>=0&&y<s.h);
  const key=[x,y].join();assert.ok(!set.has(key),'overlap at '+key);set.add(key);
 }
}
test('eight connected lots preserve the approved totals and have real, limited curb gaps',()=>{
 assert.deepEqual(stages.map(s=>s.count),counts);
 assert.deepEqual(stages.map(s=>s.cars.length),counts);
 for(const s of stages){
  check(s,s.cars);assert.equal(new Set(s.cars.map(c=>c.id)).size,s.count);
  assert.ok(s.cars.every(c=>!('z' in c)&&(hasGate(s,c,-1)||hasGate(s,c,1))));
  const gaps=sideNames.flatMap(d=>s.gates[d]);
  assert.ok(gaps.length>=2&&gaps.length<2*(s.w+s.h));
  const extent=lot(s);
  for(const side of sideNames){
   const vertical=side==='left'||side==='right',gates=s.gates[side];
   assert.deepEqual(gates,[...new Set(gates)].sort((a,b)=>a-b));
   assert.ok(gates.every(i=>Number.isInteger(i)&&i>=0&&i<(vertical?s.h:s.w)));
   const pieces=curbSegments(s,side);
   for(const gate of gates)assert.ok(pieces.every(([a,b])=>gate+GATE_HALF<=a||gate-GATE_HALF>=b));
   const min=vertical?extent.top:extent.left,max=vertical?extent.bottom:extent.right;
   assert.ok(pieces.every(([a,b])=>min<=a&&a<b&&b<=max));
  }
 }
});
test('all 8 official replays leave only via open gaps, in the same lane and heading',()=>{
 for(const [i,s] of stages.entries()){
  let a=s.cars,slide=0;
  for(const [id,d] of solutions[i]){
   const m=move(s,a,id,d);assert.ok(m.exit||m.steps,s.title);
   const prev=a.find(c=>c.id===id);
   assert.equal(prev.axis==='x'?prev.y:prev.x,prev.axis==='x'?m.y:m.x);
   if(m.exit){
    const side=sideFor(prev.axis,m.sign),end=exitPoint(s,prev,m),[x,y]=center(prev);
    assert.ok(hasGate(s,prev,m.sign));
    if(prev.axis==='x'){assert.equal(end[1],y);assert.ok((end[0]-lot(s)[side])*m.sign>prev.length/2);}
    else {assert.equal(end[0],x);assert.ok((end[1]-lot(s)[side])*m.sign>prev.length/2);}
   }else slide++;
   a=apply(a,m);check(s,a);
  }
  assert.ok(a.every(c=>c.out));
  if([2,4,7].includes(i))assert.ok(slide>=1);
 }
});
test('solid curbs and perpendicular traffic stop different sides; true reverse exit is allowed',()=>{
 const s={w:7,h:5,gates:{left:[],right:[2],top:[4],bottom:[]}}, a=[car(0,1,2,'x'),car(1,4,0,'y',3)];
 assert.equal(dragLimit(s,a,a[0],1),1);
 const n=move(s,a,0,99);
 assert.equal(n.steps,1);assert.ok(n.blocked&&!n.curb);assert.equal(n.exit,false);
 const wall=move(s,a,0,-9);assert.ok(wall.curb&&wall.blocked&&!wall.exit);assert.equal(wall.x,0);
 assert.ok(move(s,a,1,-1).exit);
 const ar=apply(a,move(s,a,1,-1));
 assert.ok(move(s,ar,0,1).exit);
 assert.equal(move(s,ar,1,1),null);
 assert.equal(move(s,a,0,Infinity),null);
});
test('some stages cannot be cleared without first moving at least one car aside',()=>{
 for(const i of [2,4,7]){
  const s=stages[i];let a=s.cars;
  for(;;){
   const instant=a.find(c=>!c.out&&[-1,1].some(d=>move(s,a,c.id,d).exit));
   if(!instant)break;
   const d=[-1,1].find(d=>move(s,a,instant.id,d).exit);
   a=apply(a,move(s,a,instant.id,d));
  }
  assert.ok(a.filter(c=>!c.out).length>=4,s.title);
 }
});
