import test from 'node:test';
import assert from 'node:assert/strict';
import {formSquad,squadCenter,squadSize,volley,resolveTraffic,bodyTime} from './formation.mjs';
import {levels,applyGate,rowSpeed,weapons} from './rules.mjs';

function tick({squad=formSquad(6),shots=[],targets=[],x0=0,x1=0,d0=0,d1=10,dt=1}={}){
 const hits=[],losses=[];
 const rounds=resolveTraffic({squad,shots,targets,x0,x1,d0,d1,dt,
  alive:t=>t.hp>0,onHit:(s,t)=>{t.hp-=s.power;hits.push(t.id);},
  onLoss:(col,n,t)=>losses.push([col.id,n,t.id])});
 return {squad,hits,losses,rounds};
}
const object=(id,x,d,hp=1,radius=.25,depth=.25)=>({id,d,x,hp,radius,depth});
const bullet=(x,d,speed=10,power=1)=>({x,d,speed,power,range:80});
test('six visible soldiers produce six independent straight shots from their positions',()=>{
 const squad=formSquad(6), x=squadCenter(squad,.5),shots=volley(squad,x,0,{...weapons.basic,kind:'basic'},rowSpeed(levels[0].speed,30));
 assert.equal(shots.length,6);
 assert.equal(new Set(shots.map(s=>s.x)).size,3);
 assert.equal(new Set(shots.map(s=>s.d)).size,2);
 const {rounds}=tick({squad,shots,d1:0,dt:.1});
 assert.deepEqual(rounds.map(s=>s.x),shots.map(s=>s.x));
 for(const w of Object.values(weapons)){
  const s=volley(squad,x,0,w,rowSpeed(levels[2].speed,30))[5], rate=rowSpeed(levels[2].speed,30);
  assert.ok(s.d+s.range-rate*s.range/s.speed>=76-1e-8);
 }
});
test('both intact short-width targets remove only touched columns; a missing column stays missing until a gate',()=>{
 const squad=formSquad(6), x=squadCenter(squad,0);
 const first=tick({squad,targets:[object('crate',.63,4,99),object('foe',0,7,2)]});
 assert.deepEqual(first.losses,[[2,2,'crate'],[1,2,'foe']]);
 assert.deepEqual(squad.map(c=>c.units.length),[2,0,0]);
 const later=volley(squad,x,10,{...weapons.basic,kind:'basic'},0);
 assert.equal(later.length,2);
 assert.ok(later.every(s=>s.x===-.63));
 const refilled=formSquad(applyGate(squadSize(squad),10));
 assert.equal(squadSize(refilled),12);
 assert.ok(refilled.every(c=>c.units.length>0));
});
test('avoiding the target entirely costs zero, by the same rules for crates and enemies',()=>{
 const a=tick({targets:[object('crate',3.3,3,50),object('enemy',-3,6,2)]});
 assert.equal(a.losses.length,0);
 assert.equal(squadSize(a.squad),6);
});
test('the last shot only saves a column if it lands before, or at, contact',()=>{
 const make=(d)=>tick({targets:[object('crate',0,5)],shots:[bullet(0,d)]});
 assert.deepEqual(make(1).losses,[]);
 assert.deepEqual(make(-1).losses,[[1,2,'crate']]);
 // Body touches at (5-.25-.30+1.20)/10; shot touches at (5-.25-start)/10.
 assert.deepEqual(make(-.9).losses,[]);
});
test('diagonal movement uses swept contact, not just the frame end or center point',()=>{
 assert.ok(bodyTime(-1.2,1.2,0,8,object('enemy',0,4))>0);
 assert.equal(bodyTime(-1.2,1.2,0,8,object('enemy',0,7)),null);
});
test('simultaneous rounds continue to next live target if one already broke the first',()=>{
 const a=tick({squad:[],targets:[object('front',0,3),object('back',0,7)],shots:[bullet(0,0),bullet(0,0)]});
 assert.deepEqual(a.hits,['front','back']);
});
test('a shot in flight out of the right column stays on that line after the right column is lost',()=>{
 const squad=formSquad(6),shots=volley(squad,0,0,{...weapons.basic,kind:'basic'},0);
 const a=tick({squad,shots,targets:[object('armored',.63,1,99)],d1:15,dt:.1});
 assert.ok(a.losses.some(x=>x[0]===2));
 assert.equal(a.rounds.some(s=>s.x===-.63),true);
 assert.deepEqual(squad.map(c=>c.units.length),[2,2,0]);
});
test('the maximum roster has all shots in play with a bounded depth footprint',()=>{
 const squad=formSquad(999),shots=volley(squad,0,0,weapons.basic,0);
 assert.equal(shots.length,999);
 assert.ok(Math.min(...shots.map(s=>s.d))>-7);
});
