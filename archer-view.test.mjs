import test from 'node:test';
import assert from 'node:assert/strict';
import {angle,frameTarget,frameSize,followFactor} from './archer-view.mjs';
test('the orthographic ground axes have equal and opposite 0.56 slopes',()=>{
 const slope=angle.y/Math.hypot(angle.x,angle.y,angle.z);
 assert.equal(angle.x,angle.z);assert.ok(Math.abs(slope-.56)<1e-10);
});
test('narrow phones keep a generous vertical view while a wide screen zooms in',()=>{
 const phone=frameSize(390,820),desktop=frameSize(1280,840);
 assert.ok(phone.w>=13.5&&phone.h>desktop.h);
 for(const [w,h] of [[320,640],[660,350],[390,844]])assert.ok(Math.abs(frameSize(w,h).w/frameSize(w,h).h-w/h)<1e-5);
});
test('camera follows partial player motion without overshoot or framerate dependence',()=>{
 const origin=frameTarget({x:0,z:0}),left=frameTarget({x:-5,z:-7});
 assert.ok(left.x<origin.x&&left.z<origin.z&&left.x>origin.x-5);
 assert.ok(Math.abs((1-followFactor(.1))**2-(1-followFactor(.2)))<1e-9);
});
