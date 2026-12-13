import test from 'node:test';
import assert from 'node:assert/strict';
import {levels,barrierHit,barrierModels} from './rules.mjs';
import {formSquad,resolveTraffic,squadSize} from './formation.mjs';
test('all three stages have more waves and optional avoidable barriers from the opening',()=>{
 const waveCounts=[8,10,10], barrierCounts=[7,7,8];
 levels.forEach((level,i)=>{
  const waves=level.rows.filter(x=>x.kind==='wave'), obstacles=level.rows.filter(x=>x.kind==='barrier');
  assert.equal(waves.length,waveCounts[i]);assert.equal(obstacles.length,barrierCounts[i]);
  const distance=[...new Set([...waves,...obstacles].map(x=>x.d))].sort((a,b)=>a-b);
  assert.ok(distance[0]/level.speed<=3.1);
  assert.ok(distance.slice(1).every((d,j)=>(d-distance[j])/level.speed<=2.5));
  assert.equal(level.rows.at(-1).kind,'finish');
  for(const b of obstacles){
   const m=barrierModels[b.model];
   assert.ok(b.n>=9&&m.radius<1.2&&Math.abs(b.x)+m.radius<=4.9);
   assert.ok([1,-1].some(side=>Math.abs(b.x-side*3.30)>m.radius+1));
   assert.ok(!('gun' in b));
  }
 });
});
test('only overlapping columns are lost on barrier collision; unaffected lane can bypass',()=>{
 const row={...levels[0].rows.find(x=>x.kind==='barrier'),damage:0,done:false};
 const target={...barrierModels[row.model],x:row.x,d:row.d,r:row};
 const collide=(center)=>{
  const squad=formSquad(8), losses=[];
  resolveTraffic({shots:[],targets:[target],squad,x0:center,x1:center,d0:row.d,d1:row.d+4,dt:.05,alive:c=>!c.r.done,onHit(){},onLoss:(c,n)=>losses.push([c.id,n])});
  return [squadSize(squad),losses];
 };
 assert.deepEqual(collide(-2),[8,[]]);
 const [soldiers,losses]=collide(1.2);
 assert.ok(soldiers>0&&soldiers<8);
 assert.ok(losses.length>0&&losses.length<4);
 losses.forEach(([id])=>assert.ok(id>=2));
});
test('barrier absorbs shots without a weapon and cannot cause loss once destroyed',()=>{
 const row={...levels[0].rows.find(x=>x.kind==='barrier'),damage:0,done:false};
 const target={...barrierModels[row.model],x:row.x,d:row.d,r:row};
 const squad=formSquad(8), shots=[{x:row.x,d:row.d-2,speed:100,power:4,range:90},{x:row.x,d:row.d-2,speed:100,power:5,range:90}];
 const remaining=resolveTraffic({shots,targets:[target],squad,x0:row.x,x1:row.x,d0:row.d-1,d1:row.d+2,dt:.04,alive:c=>!c.r.done,onHit:s=>barrierHit(row,s.power),onLoss(){assert.fail('barrier was destroyed before collision');}});
 assert.equal(row.damage,row.n);assert.ok(row.done);assert.equal(remaining.length,0);assert.equal(squadSize(squad),8);assert.equal(row.gun,undefined);
});
