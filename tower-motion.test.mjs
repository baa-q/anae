import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMotion,motionFrame} from './tower-motion.mjs';
test('running swaps foot poses on one ledge without jumping to a different lane',()=>{
 const start={x:29,y:70},end={x:52,y:70},m=makeMotion(start,end);
 assert.equal(m.jump,false);
 assert.equal(motionFrame(m,.15).pose,'run-a'); assert.equal(motionFrame(m,.39).pose,'run-b');
 assert.equal(motionFrame(m,.50).y,start.y);
 assert.deepEqual(motionFrame(m,1),{...end,phase:'end',pose:'idle'});
 assert.equal(makeMotion(end,start,{retreat:true}).direction,-1);
});
test('up-and-down hops crouch and land at the new floor, following a lofted arc',()=>{
 for(const [from,to] of [[{x:29,y:70},{x:53,y:20}],[{x:48,y:20},{x:32,y:65}]]){
  const m=makeMotion(from,to);assert.ok(m.jump);
  assert.equal(motionFrame(m,0).phase,'push');
  assert.equal(motionFrame(m,.485).pose,'jump');
  assert.ok(motionFrame(m,.485).y<(from.y+to.y)/2-7);
  assert.deepEqual(motionFrame(m,.9),{...to,phase:'land',pose:'land'});
 }
});
