import test from 'node:test';
import assert from 'node:assert/strict';
import {cargoStyle,cargoSlot,handAnchors,makeCargoMotion} from './ice-cargo-motion.mjs';
import {fencePosts,postMasks,counterSurface,counterFrontAt,behind,occluders} from './ice-depth.mjs';
import {createIceWalkway} from './ice-walkway.mjs';
test('all 28 fish occupy distinct fixed slots on floor or back without rescaling',()=>{
 const bag=handAnchors({x:100,y:100},0).bag,dock={x:481,y:470};
 const relative=a=>Array.from({length:28},(_,i)=>{const q=cargoSlot('fish',a,i);return [q.x-a.x,q.y-a.y].map(x=>x.toFixed(4));});
 assert.deepEqual(relative(bag),relative(dock));
 assert.equal(new Set(relative(bag).map(String)).size,28);
 assert.equal(cargoStyle.fish.rows,7);
});
test('each carried fish leaves once, arcs and has no duplicate waiting at its destination',()=>{
 const transit=makeCargoMotion(12),from={x:40,y:90},goal={x:80,y:80};
 for(let i=0;i<7;i++)assert.ok(transit.add('fish',from,goal,0,i,{key:'bag',slot:i}));
 let shown=[];
 transit.render(.18,()=>({x:96,y:80}),(...a)=>shown.push(a));
 assert.equal(shown.length,7);assert.ok(shown[0][1]>40&&shown[0][2]<80);
 assert.equal(Array.from({length:7},(_,i)=>transit.hidden('bag',i,.18)).filter(Boolean).length,7);
 assert.ok(!transit.hidden('bag',6,.7));
 shown=[];transit.render(.7,()=>goal,(...a)=>shown.push(a));assert.equal(shown.length,0);
});
test('the same fence post blocks movement and hides the character behind it, not in front',()=>{
 const p=fencePosts.find(p=>p.x>248&&p.y>555),masks=[];
 const nav=createIceWalkway();
 assert.ok(nav.blocked(p));assert.ok(nav.blocked({x:p.x,y:p.y-8}));
 postMasks(p.x,p.y-12,p.x-16,p.x+16,p.y-40,p.y+3,(x,y)=>masks.push({x,y}));
 assert.deepEqual(masks.find(q=>q.x===p.x),p);
 masks.length=0;postMasks(p.x,p.y+7,p.x-16,p.x+16,p.y-40,p.y+3,(x,y)=>masks.push({x,y}));
 assert.ok(!masks.some(q=>q.x===p.x));
});

test('counter stock follows the isometric top and is not hidden by the market itself',()=>{
 const table=occluders[1];
 for(const i of [0,8,16]){
  const p=cargoSlot('fillet',counterSurface,i);
  assert.ok(Math.abs((p.y-counterSurface.y)-(p.x-counterSurface.x)*counterSurface.slope)<.001);
  assert.ok(behind(p,table),'projected surface lies behind the floor-edge mask');
  assert.ok(!behind({x:p.x,y:counterFrontAt(p.x)+2},table),'goods sit on the counter, not inside it');
 }
 assert.ok(behind({x:161,y:435},table),'actors behind the same counter are still masked');
});
