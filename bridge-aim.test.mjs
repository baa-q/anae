import {test} from 'node:test';
import assert from 'node:assert/strict';
import {straightRound,sweepProjectile,weapons,levels,rowSpeed,SHOT_DISTANCE} from './rules.mjs';
test('every weapon flies straight and still reaches a distant target at maximum scroll',()=>{
 for(const w of Object.values(weapons)) for(const level of levels){
  const shot=straightRound(-2,100,w,level.speed),end=shot.d+shot.range;
  assert.ok(end-(100+rowSpeed(level.speed,30)*shot.range/shot.speed)>=SHOT_DISTANCE-1e-8);
  const offset={x:-.75,d:144,radius:.45},aligned={x:-2,d:166,radius:.45};
  assert.equal(sweepProjectile(shot,3,[offset,aligned]).hit.target,aligned);
  assert.equal(sweepProjectile(shot,3,[offset]).hit,null);
  assert.equal(sweepProjectile(shot,3,[]).x,-2);
 }
});
test('the centered round hits the first aligned target, not an aligned target behind it',()=>{
 const s=straightRound(1.5,0,weapons.basic,7.3),near={x:1.5,d:20,radius:.5},far={x:1.5,d:50,radius:.4};
 assert.equal(sweepProjectile(s,2,[far,near]).hit.target,near);
});
