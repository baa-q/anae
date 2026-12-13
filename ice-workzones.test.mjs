import test from 'node:test';import assert from 'node:assert/strict';
import {nearWork,workAt,workZones} from './ice-workzones.mjs';
import {stations,dist,spawn} from './ice-river-rules.mjs';
test('the formerly dead ends and back edges of both counters work',()=>{
 for(const [id,coords] of Object.entries({sell:[[89,444],[216,385],[247,405]],cut:[[230,479],[266,445],[374,520]]})){
  for(const [x,y] of coords){
   const p={x,y};
   assert.ok(dist(p,stations[id])>stations[id].r,'example outside the old circle');
   assert.ok(nearWork(p,id),id+' reaches the visible edge');
  }
  for(const [x,y] of workZones[id].points)assert.ok(nearWork({x,y},id));
  assert.ok(nearWork(stations[id],id),'direct movement target still works');
 }
});
test('spawn, the river and build plates do not trigger either workstation',()=>{
 for(const p of [spawn,stations.fish,stations.rod,stations.belt,stations.helper,{x:25,y:610},{x:620,y:500}]){
  assert.equal(nearWork(p,'sell'),false);assert.equal(nearWork(p,'cut'),false);
 }
 assert.equal(nearWork(stations.cut,'sell'),false);
 assert.equal(nearWork(stations.sell,'cut'),false);
});
test('touching grace margins choose one station only and prefer closer furniture',()=>{
 const seam={x:234,y:444};
 assert.ok(nearWork(seam,'sell')&&nearWork(seam,'cut'));
 assert.equal(workAt(seam),'sell');
 assert.equal(workAt({x:223,y:432}),'sell');
 assert.equal(workAt(spawn),null);
});
