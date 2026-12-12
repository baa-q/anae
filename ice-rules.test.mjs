import test from 'node:test';
import assert from 'node:assert/strict';
import { campStations,campStart,campPoint,campStep,distance,stationAt,basicIce,iceCatch,iceSell,upgrade,landingFish,biteTime,capacity,workerInterval } from './ice-rules.mjs';
test('every station is walkable from start and any other station',()=>{
 for(const start of [campStart,...Object.values(campStations)])for(const [id,end] of Object.entries(campStations)){
  let at=start;
  for(let n=0;n<180&&distance(at,end)>2;n++)at=campStep(at,end,3.3);
  assert.ok(distance(at,end)<2,`Cannot reach ${id} from ${JSON.stringify(start)}`);
  assert.equal(stationAt(at),id);
 }
});
test('walking respects world bounds and avoids thin ice',()=>{
 assert.deepEqual(campPoint({x:-8,y:800}),{x:28,y:495});
 const shore=campPoint({x:230,y:205});
 assert.ok(shore.y>=267);
 let at={x:230,y:310};
 for(let n=0;n<40;n++)at=campStep(at,{x:230,y:205},3);
 assert.ok(at.y>=265);
});
test('five first catches fund a hire; existing economy then advances to automation',()=>{
 let s=basicIce();
 for(let i=1;i<=5;i++)s=iceCatch(s,landingFish(i,0));
 assert.deepEqual(s.bag,[5,7,5,10,7]);s=iceSell(s);
 assert.equal(s.sold,5);assert.ok(s.coins>=28);
 s=upgrade(s,'worker');assert.equal(s.workers,1);
 for(let i=0;i<6;i++)s=iceCatch(s,'pike');s=iceSell(s);
 assert.ok(s.coins>=65);s=upgrade(s,'packer');assert.equal(s.packer,true);
});
test('limits, upgrade pricing, and rod benefit are retained',()=>{
 let s=basicIce();for(let i=0;i<20;i++)s=iceCatch(s,'perch');
 assert.equal(s.bag.length,capacity(s));assert.equal(s.bag.length,8);
 assert.equal(upgrade({...s,coins:100},'packer').packer,false);
 const enhanced=upgrade({...s,coins:18},'rod');
 assert.equal(enhanced.rod,1);assert.equal(enhanced.coins,0);
 assert.equal(capacity(enhanced),11);assert.ok(biteTime(3)<biteTime(0));
 assert.ok(workerInterval(3)<workerInterval(1));
});

test('purchase zone charges only once per genuine visit, with a stationary dwell',async()=>{
 const {zoneVisit,campStations}=await import('./ice-rules.mjs');
 const r=campStations.rod.r;
 let el;
 const tick=(dist,t,ready=true)=>{const result=zoneVisit(el,dist,r,t,ready,.65);el=result.next;return result.trigger;};
 assert.equal(tick(0,1,false),false);
 assert.equal(tick(0,2),false);
 assert.equal(tick(0,2.66),true);
 assert.equal(tick(0,8),false);
 assert.equal(tick(r+5,9),false);
 assert.equal(tick(0,10),false);
 assert.equal(tick(r+15,11),false);
 assert.equal(tick(0,12),false);
 assert.equal(tick(0,12.7),true);
});
