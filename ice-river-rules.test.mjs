import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,stations,haul,process,deliver,buy,machines,capacity,fishAt,inRiver,species,nextPoint,dist,spawn} from './ice-river-rules.mjs';
test('new game has no facilities, gear, catch or cash and cannot buy anything',()=>{
 const s=fresh();assert.deepEqual(s.bought,{rod:false,belt:false,helper:false});assert.equal(s.cash,0);
 for(const id of ['rod','belt','helper'])assert.equal(buy(s,id,0),false);
});
test('raw catch must first be cut and deposited, then sales pay out; upgrades are gated',()=>{
 const s=fresh();
 for(let i=0;i<9;i++)assert.ok(haul(s,{value:6}));
 assert.equal(deliver(s),false);
 for(let i=0;i<9;i++)assert.ok(process(s));assert.ok(deliver(s));assert.equal(s.cash,0);
 for(let t=0;t<4;t+=.2)machines(s,t);
 assert.equal(s.cash,54);assert.equal(s.sold,9);assert.ok(buy(s,'rod',4));assert.equal(s.cash,9);
 assert.equal(buy(s,'rod',4),false);
 s.cash=200;assert.equal(buy(s,'helper',4),false);assert.ok(buy(s,'belt',4));assert.equal(buy(s,'helper',4),false);s.cash=200;assert.ok(buy(s,'helper',4));
});
test('automation creates visible inventory then transports and sells it',()=>{
 const s=fresh();s.cash=400;for(const id of ['rod','belt','helper'])assert.ok(buy(s,id,0));
 const seen=new Set();for(let t=0;t<25;t+=.1)for(const ev of machines(s,t))seen.add(Array.isArray(ev)?ev[0]:ev);
 for(const e of ['rod','belt','send','helper','sale'])assert.ok(seen.has(e));assert.ok(s.sold>0);
});
test('fish stay in the river and all ground areas can be reached on foot',()=>{
 for(const f of species)for(let t=0;t<80;t+=.33)assert.ok(inRiver(fishAt(f,t)));
 for(const at of Object.values(stations)){let p=spawn;for(let i=0;i<300;i++)p=nextPoint(p,at,.02);assert.ok(dist(p,at)<.1);}
 const s=fresh();for(let i=0;i<capacity(s);i++)assert.ok(haul(s,{value:6}));assert.equal(haul(s,{value:8}),false);
});
