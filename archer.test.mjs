import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,play,spawn,step,drop,pads,along,blocked} from './archer-rules.mjs';
const run=(s,n,d={x:0,z:0})=>{for(let i=0;i<n;i++)step(s,.026,d);return s;};
test('the three distinct lanes converge at the gate',()=>{
 const starts=[0,1,2].map(i=>along(i,0));assert.equal(new Set(starts.map(p=>p.x)).size,3);
 for(let i=0;i<3;i++){const p=along(i,100);assert.ok(Math.abs(p.x)<.001);assert.ok(Math.abs(p.z-1.4)<.001);}
});
test('player movement is bounded and the fence blocks without closing the front entrance',()=>{
 const s=fresh();play(s);s.hero.x=-2;s.hero.z=.68;run(s,12,{x:0,z:-1});assert.ok(s.hero.z>.49);
 const t=fresh();play(t);t.hero.x=0;t.hero.z=.68;run(t,14,{x:0,z:-1});assert.ok(t.hero.z<0);
 assert.equal(blocked(0,4.95),false);
 const q=fresh();play(q);run(q,190,{x:0,z:-1});assert.equal(q.hero.z,-12);
});
test('hits occur after a visible arrow flight, not on spawn',()=>{
 const s=fresh();play(s);s.hero.z=-10.7;spawn(s,1);
 assert.equal(s.foes[0].hp,2);run(s,16);assert.equal(s.foes[0].hp,2);assert.equal(s.shots.length,0);
 for(let i=0;i<40&&!s.shots.length;i++)step(s,.026);
 assert.ok(s.shots.length);assert.ok(s.foes[0].hp===2);run(s,10);assert.equal(s.foes[0].hp,1);
});
test('coins collect once, pads charge once per approach, and fresh restarts clear upgrades',()=>{
 const s=fresh();play(s);const p=pads[0];s.hero.x=p.x;s.hero.z=p.z;
 drop(s,p.x,p.z,8);run(s,2);assert.equal(s.level.archers,1);
 s.wallet=40;run(s,20);assert.equal(s.level.archers,1);assert.equal(s.wallet,40);
 run(s,16,{x:0,z:1});run(s,16,{x:0,z:-1});assert.equal(s.level.archers,2);assert.equal(s.wallet,28);
 const next=fresh();assert.equal(next.wallet,0);assert.equal(next.level.archers,0);assert.equal(next.status,'ready');
});
test('the gate can fail, and a fully built defense can actually clear all three waves',()=>{
 const lose=fresh();play(lose);lose.hero.z=5.4;run(lose,4300);assert.equal(lose.status,'lost');
 const win=fresh();play(win);win.level={archers:3,tower:2,gate:2};win.life=win.maxLife=34;run(win,4300);assert.equal(win.status,'won');
});
