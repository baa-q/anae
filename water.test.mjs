import {test} from 'node:test';
import assert from 'node:assert/strict';
import {amount,attemptTracker,full,levels,poured,search,solved} from './water-rules.mjs';
test('Pour matching contiguous top water, never mixing or overflowing',()=>{
 const b=['ABBB','BB','C',''];
 assert.equal(amount(b,0,1),2);
 assert.deepEqual(poured(b,0,1),['AB','BBBB','C','']);
 assert.deepEqual(poured(b,0,3),['A','BB','C','BBB']);
 for(const [from,to] of [[0,2],[0,0],[3,2],[0,4],[-1,1]])assert.equal(poured(b,from,to),null);
 assert.deepEqual(b,['ABBB','BB','C','']);
});
test('All eight shipped puzzles conserve four units per color and have verified legal solutions',()=>{
 for(const {tubes} of levels){
  const colors=[...new Set(tubes.join(''))];
  assert.ok(colors.every(c=>[...tubes.join('')].filter(x=>c===x).length===4));
  assert.equal(solved(tubes),false);
  const {path,complete}=search(tubes);assert.ok(complete&&path?.length);
  const after=path.reduce((b,[a,z])=>{const n=poured(b,a,z);assert.ok(n);return n;},tubes);
  assert.ok(solved(after));
 }
 assert.equal(full('BBBB'),true);assert.equal(full('BBB'),false);
});
test('First two levels forgive any first pour into empty space; late levels include genuine legal traps',()=>{
 const firstMoves=b=>b.flatMap((s,i)=>s?[search(poured(b,i,b.indexOf('')))]:[]);
 for(const {tubes} of levels.slice(0,2)){
  assert.equal(tubes.filter(s=>!s).length,2);
  assert.ok(firstMoves(tubes).every(x=>x.complete&&x.path));
 }
 for(const {tubes} of levels.slice(2))assert.equal(tubes.filter(s=>!s).length,1);
 for(const {tubes} of levels.slice(-3)){
  const results=firstMoves(tubes);assert.ok(results.some(x=>x.complete&&!x.path));
  assert.ok(results.some(x=>x.complete&&x.path));
 }
 const lengths=levels.slice(2).map(x=>search(x.tubes).path.length);
 assert.deepEqual(lengths,[6,11,12,14,15,17]);
});
test('Only first legal pour counts as an attempt and a dead-end is counted once until reset',()=>{
 const log=[],m=Object.fromEntries(['enter','attempt','clear','fail','retry'].map(k=>[k,i=>log.push([k,i])]));
 const a=attemptTracker(m);
 a.enter(1);a.fail(1);a.move(1);a.move(1);a.fail(1);a.fail(1);a.reset(1,true);a.move(1);a.clear(1);a.reset(2);a.enter(2);a.move(2);
 assert.deepEqual(log,[['enter',1],['attempt',1],['fail',1],['retry',1],['attempt',1],['clear',1],['enter',2],['attempt',2]]);
});
