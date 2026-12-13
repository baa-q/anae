import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,beginManualCut,machines,pickUpFromCutter,STOCK_MAX} from './ice-river-rules.mjs';
import {CUT_IN,CUT_WORK,CUT_TOTAL,CUT_INLET,CUT_OUTLET,cutterPhase,manualCutPose} from './ice-manual-cutter.mjs';
const bag={x:303,y:522,z:540},tray={x:263,y:515,z:523};
test('a raw fish enters the intake, vanishes during cutting, and a fillet emerges at the outlet',()=>{
 const task={from:bag,born:5};
 const first=manualCutPose(task,5,tray);
 assert.equal(first.kind,'fish');
 assert.equal(first.x,bag.x);
 assert.ok(manualCutPose(task,5+CUT_IN-.001,tray).x>CUT_INLET.x-.01);
 assert.equal(manualCutPose(task,5+CUT_IN+.08,tray),null);
 assert.equal(cutterPhase([task],5+CUT_IN+.08),'working');
 const out=manualCutPose(task,5+CUT_IN+CUT_WORK+.002,tray);
 assert.equal(out.kind,'fillet');
 assert.ok(Math.abs(out.x-CUT_OUTLET.x)<.05);
 assert.ok(Math.abs(out.y-CUT_OUTLET.y)<.1);
 assert.equal(manualCutPose(task,5+CUT_TOTAL+.001,tray),null);
});
test('fillets are neither visible stock nor collectible until landing, preserving quantities and value',()=>{
 const s=fresh();s.raw.push(7,9);
 assert.ok(beginManualCut(s,1,bag));assert.ok(beginManualCut(s,1.23,bag));
 assert.deepEqual(s.raw,[]);
 machines(s,1+CUT_TOTAL-.005);assert.equal(pickUpFromCutter(s),0);
 machines(s,1+CUT_TOTAL+.005);assert.equal(pickUpFromCutter(s),1);assert.deepEqual(s.ready,[7]);
 machines(s,1.23+CUT_TOTAL+.005);assert.equal(pickUpFromCutter(s),1);assert.deepEqual(s.ready,[7,9]);
});
test('the belt and manual inputs share reserved tray slots without overfilling or delaying automated trips',()=>{
 const s=fresh();s.raw.push(6,7);s.cutTray=Array(STOCK_MAX-1).fill(5);s.bought.belt=true;s.dock.push(8,8,8,8);
 assert.ok(beginManualCut(s,1,bag));assert.equal(beginManualCut(s,1,bag),false);
 assert.ok(!machines(s,1).includes('belt'));
 machines(s,1+CUT_TOTAL+.005);assert.equal(s.cutTray.length,STOCK_MAX);
 pickUpFromCutter(s);
 assert.ok(machines(s,3).includes('belt'));
 assert.ok(Math.abs(s.feedTransit.arrive-3.72)<1e-8);
});
