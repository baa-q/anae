import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from './three.mjs';
import {bridgeFov,placeBridgeCamera,engagementDepth,ENGAGEMENT_LINE,ROUND_HEIGHT} from './bridge-view.mjs';
import {formSquad,volley,resolveTraffic} from './formation.mjs';
import {weapons,rowSpeed} from './rules.mjs';

test('the engagement line is around mid-screen on mobile, landscape and desktop even while steering',()=>{
 for(const [w,h] of [[320,568],[393,852],[844,390],[1363,936]])for(const x of [-3.45,0,3.45]){
  const c=new PerspectiveCamera(bridgeFov(w,h),w/h,.15,145);
  placeBridgeCamera(c,x,w,h);
  const depth=engagementDepth(c),projected=new Vector3(2,ROUND_HEIGHT,-depth).project(c);
  assert.ok(depth>5&&depth<20);
  assert.ok(Math.abs((1-projected.y)/2-ENGAGEMENT_LINE)<1e-8);
  assert.ok(new Vector3(2,ROUND_HEIGHT,-depth-7).project(c).y>projected.y);
  const wpn=weapons.basic, pace=rowSpeed(9,30);
  assert.ok(volley(formSquad(6),x,0,wpn,pace,depth+1.5)[5].range<32);
 }
});
test('aligned distant targets cannot be hit before entering the engagement band',()=>{
 for(const kind of ['enemy','barrier','crate']){
  const t={x:0,d:20,radius:.5,depth:.5,kind};
  const hits=[];
  const run=(d0,d1,origin)=>resolveTraffic({shots:[{d:origin,speed:20,range:50,x:0,power:1}],targets:[t],squad:[],x0:0,x1:0,d0,d1,dt:1,hitDepth:10,alive:()=>true,onHit:(shot,target,d)=>hits.push(d)});
  run(0,9,5);assert.deepEqual(hits,[]);
  run(9.8,10.2,10);assert.deepEqual(hits,[20]); // ray arrives before target is eligible and hits once it enters
  hits.length=0;
  run(9,10.1,19);assert.deepEqual(hits,[]); // projectile already passed when target becomes eligible
  run(10.2,11,10);assert.deepEqual(hits,[19.5]);
 }
});
