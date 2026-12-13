import test from 'node:test';
import assert from 'node:assert/strict';
import {stages,startStage,available,play,solve} from './tower-rules.mjs';
test('8판: 모든 결정 순서에서 이길 수도, 실제로 질 수도 있고 막힌 생존 상태가 없다',()=>{
 assert.equal(stages.length,8);
 for(const stage of stages){
  const x=solve(stage);
  assert.ok(x.successes.length&&x.losses.length,stage.title);
  for(const [phase,paths] of [['clear',x.successes],['fail',x.losses]]){
   for(const route of paths){
    const final=route.reduce((s,id)=>{
      const n=stage.nodes.find(n=>n.id===id); assert.ok(available(s,n)); return play(stage,s,id);
    },startStage(stage));
    assert.equal(final.phase,phase);
   }
  }
 }
});
test('1판: 8을 바로 선택 가능, 3을 잡아 동점이어도 패배; 보석을 먼저 쓰면 통과',()=>{
 const s=stages[0],start=startStage(s);
 assert.equal(play(s,start,'b').phase,'fail');
 assert.strictEqual(play(s,start,'g'),start);
 const after=play(s,start,'a');
 assert.equal(after.power,8);
 assert.equal(play(s,after,'b').phase,'fail');
 assert.equal(['g','b','c'].reduce((st,id)=>play(s,st,id),after).power,35);
});
test('6판: 더하고 곱해야 이긴다. 슬롯을 반복 눌러도 보상이 중복되지 않는다',()=>{
 const s=stages[5],start=startStage(s);
 const boost=play(s,start,'x');
 assert.strictEqual(play(s,boost,'x'),boost);
 assert.equal(['x','g','a'].reduce((st,id)=>play(s,st,id),start).phase,'fail');
 assert.equal(['g','x','a'].reduce((st,id)=>play(s,st,id),start).phase,'clear');
 assert.deepEqual(startStage(s),start);
});
