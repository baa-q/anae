import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOMS,ITEMS,freshHouse,chooseHouse,settleHouse,continueHouse,retryHouse,houseScore,ratedRoom} from './house-rules.mjs';

const byStage=[
 ['wind','window','window',{tape:'tape'}],
 ['chair','glue','chair-ok',{wedge:'chair-break'}],
 ['damp','paint','paint',{paper:'mold',news:'news'}],
 ['leak','roof','roof',{paint:'wash',paper:'mold'}],
 ['floor','plank','floor-ok',{rug:'floor-rug',glue:'floor-glue'}],
 ['sink','gasket','sink-ok',{bowl:'sink-bowl',towel:'sink-towel'}],
 ['hearth','vent','hearth-ok',{logs:'hearth-logs',broom:'hearth-broom'}],
 ['curtain','sheer','curtain-ok',{blackout:'curtain-blackout',screen:'curtain-screen'}],
 ['rug','flatmat','rug-ok',{rug:'rug-thick',smallmat:'rug-slip'}],
 ['lamp','deskLamp','lamp-ok',{pendant:'lamp-pendant',candle:'lamp-candle'}]
];
const act=(s,id)=>settleHouse(chooseHouse(s,id));
const startStage=i=>byStage.slice(0,i).reduce((s,[,right])=>continueHouse(act(s,right)),freshHouse());

test('ten scenes keep fixed order, clues, and one result for every visible remedy',()=>{
 assert.deepEqual(ROOMS.map(r=>r.id),byStage.map(([id])=>id));
 assert.deepEqual(ROOMS.map(r=>r.targets.length),[2,2,3,3,3,3,3,3,3,3]);
 for(const [i,[id,right,fx,wrongs]] of byStage.entries()){
  const room=ROOMS[i];
  assert.equal(room.id,id);
  assert.equal(room.correct,right);
  assert.ok(room.prompt && room.clue);
  assert.equal(room.success.fx,fx);
  assert.ok(room.success.text);
  assert.deepEqual(new Set(room.targets),new Set([right,...Object.keys(wrongs)]));
  for(const option of room.targets){
   assert.equal(ITEMS[option].id,option);
   assert.ok(ITEMS[option].label);
  }
  assert.deepEqual(Object.fromEntries(Object.entries(room.misses).map(([k,v])=>[k,v.fx])),wrongs);
  const explanations=[room.success,...Object.values(room.misses)].map(r=>r.text);
  assert.ok(explanations.every(Boolean));
  assert.equal(new Set(explanations).size,room.targets.length);
 }
});

test('every wrong remedy can be retried immediately without advancing; rapid inputs are ignored during feedback',()=>{
 for(const [i,[,right,,wrongs]] of byStage.entries()){
  if(ratedRoom(byStage[i][0]))continue;
  let s=startStage(i);
  for(const [bad,fx] of Object.entries(wrongs)){
   const playing=chooseHouse(s,bad);
   assert.equal(playing.phase,'show');
   assert.equal(playing.result.correct,false);
   assert.equal(playing.result.fx,fx);
   assert.equal(playing.wrong,s.wrong+1);
   assert.equal(chooseHouse(playing,right),playing);
   assert.equal(chooseHouse(playing,bad),playing);
   const settled=settleHouse(playing);
   assert.equal(settled.phase,'miss');
   assert.deepEqual(continueHouse(playing),continueHouse(settled));
   const retried=continueHouse(playing);
   assert.equal(retried.room,i);assert.equal(retried.phase,'choose');
   assert.equal(retried.selected,null);assert.equal(retried.result,null);
   assert.equal(retried.wrong,playing.wrong);
   assert.equal(retried.fixed,s.fixed);
   assert.equal(continueHouse(retried),retried);
   assert.equal(settleHouse(retried),retried);
   s=retried;
  }
 }
});

test('a successful animation must settle before Next; every room advances exactly once and replay is fresh',()=>{
 let s=freshHouse();
 assert.equal(continueHouse(s),s);
 assert.equal(chooseHouse(s,'roof'),s);
 for(const [i,[,right,fx]] of byStage.entries()){
  assert.equal(s.room,i);
  const showing=chooseHouse(s,right);
  assert.equal(showing.phase,'show');assert.equal(showing.result.fx,fx);assert.equal(showing.result.correct,true);
  assert.equal(continueHouse(showing),showing);
  assert.equal(chooseHouse(showing,right),showing);
  const settled=settleHouse(showing);assert.equal(settled.phase,ratedRoom(byStage[i][0])?'rated':'clear');
  assert.deepEqual(showing.fixed,byStage.slice(0,i).map(([id])=>id));
  if(!ratedRoom(byStage[i][0]))assert.deepEqual(settled.fixed,byStage.slice(0,i+1).map(([id])=>id));
  assert.ok(Object.isFrozen(settled.fixed));
  assert.equal(settleHouse(settled),settled);
  s=continueHouse(settled);
  assert.equal(continueHouse(s),s);
  assert.equal(s.wrong,0);
 }
 assert.equal(s.phase,'finished');assert.equal(s.room,9);
 assert.equal(chooseHouse(s,'roof'),s);
 assert.deepEqual(freshHouse(),{room:0,phase:'choose',selected:null,wrong:0,result:null,fixed:[],rated:{}});
 assert.notEqual(freshHouse().fixed,freshHouse().fixed);
});

test('the damp fix fails on a real ceiling leak and roof repair can still win',()=>{
 const s=startStage(ROOMS.findIndex(r=>r.id==='leak'));
 const washed=act(s,'paint');assert.equal(washed.result.fx,'wash');
 const retried=continueHouse(washed);
 const roof=act(retried,'roof');
 assert.equal(roof.phase,'clear');assert.equal(roof.result.fx,'roof');
 const next=continueHouse(roof);
 assert.equal(next.phase,'choose');assert.equal(next.wrong,1);assert.equal(ROOMS[next.room].id,'floor');
 assert.ok(next.fixed.includes('damp')&&next.fixed.includes('leak'));
});

test('all 27 satisfaction combinations finish; accepted choices are scored, never pending previews',()=>{
 const ids=ROOMS.slice(6,9).map(r=>r.targets);
 for(const a of ids[0])for(const b of ids[1])for(const c of ids[2]){
  let s=startStage(6), expected=0;
  for(const choice of [a,b,c]){
   const staged=chooseHouse(s,choice), rated=settleHouse(staged);expected+=staged.result.rating;
   assert.equal(rated.phase,'rated');
   assert.equal(rated.wrong,0);
   assert.equal(rated.rated[ROOMS[s.room].id],undefined);
   const retry=retryHouse(rated);
   assert.equal(retry.phase,'choose');
   assert.equal(retry.room,s.room);
   assert.deepEqual(retry.rated,s.rated);
   assert.deepEqual(retry.fixed,s.fixed);
   s=continueHouse(rated);
   assert.equal(s.rated[ROOMS[rated.room].id],choice);
  }
  s=continueHouse(act(s,'deskLamp'));
  assert.equal(s.phase,'finished');
  assert.equal(houseScore(s).score,Math.round(100*expected/9));
  assert.equal(houseScore(s).entries.length,3);
 }
});
