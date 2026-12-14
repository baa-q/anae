import test from 'node:test';
import assert from 'node:assert/strict';
import {timerState} from './arcade-timer.mjs';
test('countdown threshold and percentage do not depend on label rounding',()=>{
 assert.deepEqual(timerState(0,0),{ratio:0,visible:false,urgency:'final'});
 assert.deepEqual(timerState(100,85,{started:false}),{ratio:1,visible:true,urgency:'calm'});
 assert.equal(timerState(15,85).urgency,'calm');
 assert.equal(timerState(14.99,85).urgency,'warn');
 assert.equal(timerState(5.01,85).urgency,'warn');
 assert.equal(timerState(5,85).urgency,'final');
});
test('survival bar fills up and does not warn',()=>{
 assert.deepEqual(timerState(2.5,5,{elapsed:true}),{ratio:.5,visible:true,urgency:'calm'});
 assert.deepEqual(timerState(6,5,{elapsed:true}),{ratio:1,visible:true,urgency:'calm'});
});
