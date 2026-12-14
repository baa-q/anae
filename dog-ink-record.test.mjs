import test from 'node:test';
import assert from 'node:assert/strict';
import {createInkRecord} from './dog-ink-record.mjs';
test('failed and abandoned attempts count once, even below zero; wins only add leftover',()=>{
 const score=createInkRecord();
 assert.equal(score.settle('fail'),0);
 score.launch(250.1,205);assert.equal(score.settle('fail'),45);
 assert.deepEqual(score.total,{saved:0,failed:45,score:-45,failures:1});
 assert.equal(score.settle('fail'),0);
 score.launch(100,80);assert.equal(score.settle('fail'),20);
 score.launch(400,320);assert.equal(score.settle('win'),320);
 assert.deepEqual(score.total,{saved:320,failed:65,score:255,failures:2});
 assert.equal(score.settle('win'),0);
});
test('empty ink never earns a bonus, and full replay wipes all totals',()=>{
 const score=createInkRecord();
 score.launch(500,0);score.settle('win');
 score.launch(600,-0.0001);score.settle('fail');
 assert.deepEqual(score.total,{saved:0,failed:600,score:-600,failures:1});
 score.reset();assert.deepEqual(score.total,{saved:0,failed:0,score:0,failures:0});
});
