import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stages,move,apply,cells,COLS,ROWS,world} from './park-rules.mjs';
import {solutions} from './park-solutions.mjs';
const counts=[4,9,14,20,26,36,46,56];
const fixture=s=>s.cars.map(c=>({...c}));
function noOverlap(state){
 const set=new Set();
 for(const c of state.filter(c=>!c.out))for(const [x,y] of cells(c)){
  assert.ok(x>=0&&x<COLS&&y>=0&&y<ROWS);
  const key=[c.z,x,y].join();assert.ok(!set.has(key),'overlap at '+key);set.add(key);
 }
}
test('eight fixed stages contain the approved rising totals and valid initial placements',()=>{
 assert.deepEqual(stages.map(s=>s.count),counts);
 assert.deepEqual(stages.map(s=>s.cars.length),counts);
 for(const s of stages){noOverlap(s.cars);assert.equal(new Set(s.cars.map(c=>c.id)).size,s.count);}
});
test('real moves solve all stages and the late levels require shuffling in verified replays',()=>{
 for(const [i,s] of stages.entries()){
  let a=fixture(s),slides=0;
  for(const h of s.homes)for(const [id,wanted] of solutions[i][h.z]){
   const m=move(a,h.z*16+id,wanted);assert.ok(m&&(m.exit||m.steps));if(!m.exit)slides++;
   const prev=a.find(c=>c.id===m.id);assert.ok(m.x===prev.x||m.y===prev.y);
   a=apply(a,m);noOverlap(a);
  }
  assert.equal(a.filter(c=>!c.out).length,0,s.title);
  if(i>=4)assert.ok(slides>=2);
 }
});
test('a front car blocks direct pullout; reverse stops before the curb and never sends the car out',()=>{
 const a=fixture(stages[0]);const blocked=move(a,0,5);
 assert.equal(blocked.exit,false);assert.equal(blocked.blocked,true);assert.equal(blocked.x,2);
 const atCurb=move(a,0,-4);assert.equal(atCurb.steps,0);assert.equal(atCurb.exit,false);
 const open=apply(a,move(a,1,1));assert.equal(move(open,0,1).exit,true);
 assert.equal(move(open,1,1),null);
});
test('every zone connects to the same drive-through from the correct side',()=>{
 for(const s of stages)for(const h of s.homes){
  assert.equal(Math.sign(world(s,h.z,0,2)[0]),h.side);
  assert.ok(Math.abs(world(s,h.z,7,2)[0])<Math.abs(world(s,h.z,0,2)[0]));
 }
});
