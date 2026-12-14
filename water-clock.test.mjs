import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TIME_LIMITS,LOW_TIME,clockLabel,makeClock} from './water-clock.mjs';
import {levels,search,attemptTracker} from './water-rules.mjs';
test('two untimed tutorials, later budgets increase with puzzle length and leave thinking room',()=>{
 assert.deepEqual(TIME_LIMITS.slice(0,2),[0,0]);assert.equal(LOW_TIME,15);
 for(let i=2;i<levels.length;i++){
  assert.ok(TIME_LIMITS[i]>TIME_LIMITS[i-1]);
  assert.ok(TIME_LIMITS[i]>=search(levels[i].tubes).path.length*7);
 }
 const untimed=makeClock(0);untimed.start(0);assert.equal(untimed.running,false);
});
test('clock is dormant before the first legal pour and cannot restart itself',()=>{
 const clock=makeClock(85);
 clock.sync(60000,true);assert.equal(clock.remaining(60000),85000);
 clock.start(60000);clock.start(61000);assert.equal(clock.remaining(61000),84000);
 assert.equal(clock.remaining(144999),1);assert.equal(clock.remaining(145000),0);
});
test('background and dead-end review pauses do not drain time or give elapsed time back',()=>{
 const clock=makeClock(95);
 clock.start(1000);
 clock.sync(2000,false);clock.sync(3000,false);
 assert.equal(clock.remaining(100000),94000);
 clock.sync(100000,true);clock.sync(100000,true);
 assert.equal(clock.remaining(107000),87000);
 clock.stop(107000);clock.sync(110000,true);assert.equal(clock.remaining(300000),87000);
});
test('last accepted move may freeze a millisecond before zero; exhausted clock never revives',()=>{
 const win=makeClock(85);win.start(1000);win.stop(85999);
 assert.equal(win.remaining(87700),1);assert.equal(clockLabel(Math.ceil(win.remaining(87700)/1000)),'0:01');
 const expired=makeClock(85);expired.start(1000);expired.sync(86000,false);expired.sync(86200,true);
 assert.equal(expired.running,false);assert.equal(clockLabel(Math.ceil(expired.remaining(87700)/1000)),'0:00');
});
test('timeouts are classified once and retry starts a fresh analytics attempt',()=>{
 const log=[],m=Object.fromEntries(['enter','attempt','clear','fail','retry'].map(k=>[k,(...a)=>log.push([k,...a])]));
 const a=attemptTracker(m);
 a.move(3);a.fail(3,'timeout');a.fail(3,'timeout');a.reset(3,true);
 a.move(3);a.clear(3);
 assert.deepEqual(log,[['attempt',3],['fail',3,'timeout'],['retry',3],['attempt',3],['clear',3]]);
});
