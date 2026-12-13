import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,stations,haul,process,pickUpFromCutter,pickUpFromDock,collectCash,deliver,buy,machines,capacity,buildingKeys,BUYERS_MAX,STOCK_MAX,fishAt,inRiver,species,nextPoint,dist,spawn} from './ice-river-rules.mjs';
test('new game has no facilities, gear, catch or cash and cannot buy anything',()=>{
 const s=fresh();assert.ok(buildingKeys.every(k=>!s.bought[k]));assert.equal(s.cash,0);
 for(const id of ['rod','belt','helper'])assert.equal(buy(s,id,0),false);
});
test('raw catch must first be cut and deposited, then sales pay out; upgrades are gated',()=>{
 const s=fresh();
 for(let i=0;i<9;i++)assert.ok(haul(s,{value:6}));
 assert.equal(deliver(s),false);
 for(let i=0;i<9;i++)assert.ok(process(s));assert.equal(s.ready.length,0);assert.equal(s.cutTray.length,9);
 assert.equal(deliver(s),false);assert.equal(pickUpFromCutter(s),9);assert.ok(deliver(s));assert.equal(s.cash,0);
 for(let t=0;t<4;t+=.2)machines(s,t);
 assert.equal(s.cash,0);assert.equal(s.marketCash,54);assert.equal(collectCash(s),54);assert.equal(s.marketCash,0);assert.equal(s.sold,9);assert.ok(buy(s,'rod',4));assert.equal(s.cash,9);
 assert.equal(buy(s,'rod',4),false);
 s.cash=200;assert.ok(buy(s,'helper',4));assert.ok(!s.bought.belt);assert.ok(!buy(s,'helper',4));
});
test('conveyor stops at the cutter: no stock is carried or sold until the player collects and delivers it',()=>{
 const s=fresh();s.cash=400;for(const id of ['rod','belt','helper'])assert.ok(buy(s,id,0));const startingCash=s.cash;
 const seen=new Set();for(let t=0;t<45;t+=.1)for(const ev of machines(s,t))seen.add(Array.isArray(ev)?ev[0]:ev);
 for(const e of ['rod','belt','helper'])assert.ok(seen.has(e));
 assert.equal(seen.has('sale'),false);assert.equal(s.cash,startingCash);assert.equal(s.sold,0);assert.equal(s.ready.length,0);assert.equal(s.counter.length,0);
 assert.equal(s.cutTray.length,24);assert.ok(s.dock.length>0);
 assert.equal(pickUpFromCutter(s),24);assert.equal(s.cutTray.length,0);assert.equal(s.cash,startingCash);
 assert.ok(deliver(s));assert.equal(s.cash,startingCash);
 for(let t=45;t<55;t+=.1)machines(s,t);
 assert.equal(s.sold,24);assert.equal(s.cash,startingCash);assert.ok(collectCash(s)>0);assert.ok(s.cash>startingCash);assert.equal(s.ready.length,0);
});
test('fish stay in the river and all ground areas can be reached on foot',()=>{
 for(const f of species)for(let t=0;t<80;t+=.33)assert.ok(inRiver(fishAt(f,t)));
 for(const at of Object.values(stations)){let p=spawn;for(let i=0;i<300;i++)p=nextPoint(p,at,.02);assert.ok(dist(p,at)<.1);}
 const s=fresh();for(let i=0;i<capacity(s);i++)assert.ok(haul(s,{value:6}));assert.equal(haul(s,{value:8}),false);
});

test('checkout waits for physical arrival, buyers leave and are replaced, stock caps hold',()=>{
 const s=fresh();s.cash=2000;
 for(const k of buildingKeys)assert.ok(buy(s,k,0),k);
 s.cutTray.push(9);const spent=s.cash;
 assert.ok(machines(s,1).includes('sellBelt'));assert.equal(s.cash,spent);
 assert.equal(s.counter.length,0);assert.equal(s.saleTransit.value,9);
 machines(s,1.72);assert.equal(s.cash,spent);
 assert.deepEqual(machines(s,1.77).find(x=>Array.isArray(x)),['sale',9]);
 assert.equal(s.cash,spent);assert.equal(s.marketCash,9);assert.equal(collectCash(s),9);assert.equal(s.buyers,BUYERS_MAX-1);
 assert.ok(machines(s,2.4).includes('arrival'));
 for(let t=3;t<900;t+=.08){
  machines(s,t);if(Math.floor(t)%60===0)collectCash(s);assert.ok(s.cutTray.length<=STOCK_MAX);assert.ok(s.counter.length<=STOCK_MAX);
  assert.ok(s.dock.length<=12&&s.buyers>=0&&s.buyers<=BUYERS_MAX);
 }
 assert.ok(s.sold>400);
});

test('a hired helper does not instantly stock the dock; catch travels before it is landed',()=>{
 const s=fresh();s.bought.belt=true;s.cash=155;
 assert.ok(buy(s,'helper',0));
 assert.equal(machines(s,3.19).includes('helper'),false);
 assert.ok(machines(s,3.2).includes('helper'));
 assert.equal(s.dock.length,0);assert.ok(s.helperHauls.helper);
 assert.equal(machines(s,4.25).includes('land:helper'),false);
 assert.ok(machines(s,4.3).includes('land:helper'));
 assert.equal(s.dock.length,1);assert.equal(s.helperHauls.helper,undefined);
});

test('automatic rod leaves pickup stock even with the cutting belt, a partial backpack can top up',()=>{
 const s=fresh();s.cash=200;assert.ok(buy(s,'rod',0));assert.ok(buy(s,'belt',0));
 for(let t=0;t<28;t+=.1)machines(s,t);
 assert.ok(s.cutTray.length>0);assert.ok(s.dock.length>=2);
 while(s.raw.length<capacity(s)-1)haul(s,{value:6});
 assert.equal(pickUpFromDock(s),1);assert.equal(s.raw.length,capacity(s));assert.equal(pickUpFromDock(s),0);
});
