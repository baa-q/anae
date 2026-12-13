import test from 'node:test';
import assert from 'node:assert/strict';
import {sheets,direction8,walkFrame,swimFrame} from './ice-model-sprites.mjs';
test('all eight headings and idle direction stable',()=>{
 const dirs=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]];
 assert.deepEqual(dirs.map(a=>direction8(...a)),Array.from({length:8},(_,i)=>i));
 assert.equal(direction8(.001,0,4),4);
});
test('animation stays within each sheet and respects reduced motion',()=>{
 for(let d=0;d<1000;d++){
  assert.ok(walkFrame(d)>0&&walkFrame(d)<sheets.parka.rows);
  assert.ok(swimFrame(d*.1,5)<sheets.fish.rows);
 }
 assert.equal(walkFrame(56,true),0);assert.equal(swimFrame(1,1,true),0);
});
