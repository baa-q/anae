import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRunRecord,recordText} from './run-record.mjs';
test('full run starts once, includes stage retries and freezes at the accepted final move',()=>{
 let at=1000;const r=createRunRecord(()=>at);
 r.retry();assert.equal(r.result,null);
 r.start();at=35000;r.start();r.retry();
 at=45000;r.finish(44000);at=90000;r.finish();r.retry();
 assert.deepEqual(r.result,{seconds:43,moves:0,retries:1});
 assert.deepEqual(recordText(r.result,'time','v3'),{value:'0분 43초',detail:'8판 완주 · 재도전 1회 · v3'});
});
test('parking counts each real action including moves spent before a retry, ending on the last exit',()=>{
 const p=createRunRecord(()=>1000);p.start();p.move();p.move();p.retry();p.move();p.finish();p.move();
 assert.deepEqual(recordText(p.result,'moves','v4'),{value:'3수',detail:'8판 완주 · 재도전 1회 · v4'});
});
test('replaying resets accumulated time, retries and moves without storage',()=>{
 let at=1000;const r=createRunRecord(()=>at);
 r.start();r.move();r.retry();r.finish(2000);r.reset();assert.equal(r.result,null);
 at=10000;r.start();r.finish(73008);
 assert.deepEqual(recordText(r.result,'time','v11'),{value:'1분 03초',detail:'8판 완주 · 재도전 0회 · v11'});
});
