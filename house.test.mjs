import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOMS,ITEMS,freshHouse,chooseHouse,settleHouse,continueHouse} from './house-rules.mjs';
const act=(s,id)=>settleHouse(chooseHouse(s,id));
test('the visible choices increase from two to three with one explanation per choice',()=>{
 assert.deepEqual(ROOMS.map(r=>r.targets.length),[2,3,3]);
 for(const r of ROOMS){assert.ok(r.targets.includes(r.correct));for(const id of r.targets){assert.ok(ITEMS[id]);if(id!==r.correct)assert.ok(r.misses[id]?.text);}}
});
test('tape is briefly tried but does not repair the window; a retry stays in the same room',()=>{
 const start=freshHouse(),tape=chooseHouse(start,'tape');
 assert.equal(tape.result.fx,'tape');assert.equal(chooseHouse(tape,'window'),tape);
 const fail=settleHouse(tape);assert.equal(fail.phase,'miss');
 const retry=continueHouse(fail);assert.equal(retry.room,0);assert.equal(retry.selected,null);
 assert.equal(continueHouse(act(retry,'window')).room,1);
});
test('decorating a damp wall fails, and the previous answer fails when the roof is leaking',()=>{
 let s=continueHouse(act(freshHouse(),'window'));
 for(const [bad,outcome] of [['paper','mold'],['news','news']]){
  const failed=act(s,bad);assert.equal(failed.result.fx,outcome);s=continueHouse(failed);
 }
 s=continueHouse(act(s,'paint'));assert.equal(s.room,2);
 assert.equal(act(s,'paint').result.fx,'wash');
 assert.equal(act(s,'roof').phase,'clear');
});
test('invalid, repeated and premature inputs cannot advance; completion resets on replay',()=>{
 let s=freshHouse();assert.equal(continueHouse(s),s);assert.equal(chooseHouse(s,'roof'),s);
 for(const answer of ['window','paint','roof'])s=continueHouse(act(s,answer));
 assert.equal(s.phase,'finished');assert.equal(continueHouse(s),s);
 assert.equal(chooseHouse(s,'roof'),s);assert.equal(freshHouse().room,0);assert.equal(freshHouse().wrong,0);
});
