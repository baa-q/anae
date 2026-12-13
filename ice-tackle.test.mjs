import test from 'node:test';import assert from 'node:assert/strict';
import {rollerEnds} from './ice-machinery-art.mjs';
import {rodTip,fishMouth,reelProgress} from './ice-tackle.mjs';
test('belt slats follow the other floor axis, even when travel direction reverses',()=>{
 for(const x of [-1,1])for(const slope of [-.56,.56]){
  const [a,b]=rollerEnds({x:17,y:12},{x:17+x,y:12+x*slope});
  assert.ok(Math.abs((b[1]-a[1])/(b[0]-a[0])+slope)<1e-8);
  assert.equal((a[0]+b[0])/2,17);
 }
});
test('mouth follows atlas heading and the reel accelerates without teleporting',()=>{
 assert.ok(fishMouth(2).x>20&&fishMouth(6).x< -20);
 assert.ok(fishMouth(0).y>fishMouth(4).y);
 assert.ok(rodTip('parka',2,11).y<rodTip('parka',2,9).y);
 assert.equal(reelProgress(0),0);assert.equal(reelProgress(1),1);
 assert.ok(reelProgress(.5)<reelProgress(.85));
});
