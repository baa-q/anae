import test from 'node:test';
import assert from 'node:assert/strict';
import {levels,initialPin,pullPin,stepPin,STEP} from './pin-rules.mjs';
const script=[
 [['gold',.4]],
 [['water',.4],['gold',2.25]],
 [['route',.4],['gold',.9]],
 [['weight',.4],['gold',1.5]],
 [['right',.4],['water',.9],['gold',2.65],['exit',5.1]],
 [['bottom',.4],['middle',.95],['gold',1.65]],
];
const time=(l,s,n)=>{for(let i=0;i<Math.round(n/STEP)&&s.phase==='play';i++)stepPin(l,s);};
function sim(idx,moves,end=16){
 const l=levels[idx],s=initialPin(l);
 for(let i=0;i<Math.round(end/STEP)&&s.phase==='play';i++){
  for(const [id,t] of moves)if(i===Math.round(t/STEP))assert.ok(pullPin(l,s,id),id);
  stepPin(l,s);
 }
 return s;
}
test('each of six distinct layouts physically delivers every coin with three timings',()=>{
 assert.equal(new Set(levels.map(l=>l.paths[0].length+':'+l.paths[0][0].join(','))).size,6);
 for(const [idx,l] of levels.entries())for(const factor of [1,1.27,1.72]){
  const s=sim(idx,script[idx].map(([id,t])=>[id,t*factor]),22);
  assert.equal(s.phase,'won',l.name+': '+s.message);
  assert.equal(s.events.filter(e=>e.type==='coin').length,l.coins);
  assert.equal(s.losses,0);
 }
});
test('the first pin releases a visible stream rather than instant victory',()=>{
 const l=levels[0],s=initialPin(l);
 pullPin(l,s,'gold'); assert.equal(s.collected,0);
 time(l,s,.45);
 assert.equal(s.collected,0);
 assert.ok(s.bodies.some(b=>Math.abs(b.x-b.prevX)+Math.abs(b.y-b.prevY)>.04));
 time(l,s,5); assert.equal(s.phase,'won');
});
test('uncool fireplace and green-house without the bridge are unsafe',()=>{
 for(const idx of [1,2]){
  const s=sim(idx,[['gold',.35]]);
  assert.equal(s.phase,'lost');
  assert.equal(s.events.filter(e=>e.type==='ember').length,1);
 }
 const deck=sim(2,script[2]); assert.equal(deck.heat,true);
});
test('real coin load jams the workshop latch only after the weight pulls, and retry succeeds',()=>{
 const l=levels[3],s=initialPin(l);
 assert.ok(pullPin(l,s,'gold'));time(l,s,3.8);
 assert.equal(s.collected,0);assert.equal(s.phase,'play');assert.equal(s.scaleDown,false);
 assert.ok(s.gateLoad>=l.gateLoad.limit,'actual coins resting over the latch');
 assert.ok(pullPin(l,s,'weight'));time(l,s,.18);
 assert.equal(s.phase,'play');assert.equal(s.scaleDown,false);
 time(l,s,1.8);
 assert.equal(s.phase,'lost');
 assert.match(s.message,/쌓인 금화가 걸쇠를 눌렀어요/);
 assert.deepEqual(s.events.filter(e=>e.type==='gate-jam').map(e=>e.type),['gate-jam']);
 const retry=sim(3,[['weight',.25],['gold',1.5]]);
 assert.equal(retry.phase,'won');assert.equal(retry.collected,l.coins);
});

test('the right pocket is independent of the fire; the left must be cooled and either route can go first',()=>{
 const right=sim(4,[['right',.5],['exit',.8]],10);
 assert.equal(right.phase,'play');assert.equal(right.heat,true);assert.equal(right.collected,12);
 assert.equal(sim(4,[['gold',.4]]).phase,'lost');
 const earlyLeft=sim(4,[['water',.3],['gold',2.0],['right',3.4],['exit',5.8]]);
 assert.equal(earlyLeft.phase,'won');
});
test('the final exit is a real physical stop and a fresh launch is always stage one state',()=>{
 const moves=script[4].slice(0,-1);
 const closed=sim(4,moves,10);
 assert.equal(closed.phase,'play');assert.equal(closed.collected,0);
 assert.ok(closed.bodies.some(b=>b.active&&b.kind==='gold'&&b.y>315&&b.y<349));
 const l=levels[4];assert.ok(pullPin(l,closed,'exit'));time(l,closed,7);assert.equal(closed.phase,'won');
 const fresh=initialPin();assert.equal(fresh.collected,0);assert.equal(fresh.bodies.length,12);assert.equal(fresh.pins.size,0);
});

test('water triggers steam before the fire goes out and remaining drops visibly splash',()=>{
 const s=sim(1,[['water',.3]],6);
 assert.equal(s.heat,false);
 assert.equal(s.events.filter(e=>e.type==='steam').length,3);
 assert.equal(s.events.filter(e=>e.type==='quench').length,1);
 assert.ok(s.events.some(e=>e.type==='splash'));
});
test('scale impact alone does not open the latch; the loaded beam must finish moving',()=>{
 const l=levels[3],s=initialPin(l);pullPin(l,s,'weight');
 while(s.scaleImpact===null&&s.elapsed<3)stepPin(l,s);
 assert.notEqual(s.scaleImpact,null);assert.equal(s.scaleDown,false);
 time(l,s,.20);assert.ok(s.scaleProgress>.25&&s.scaleProgress<.8);assert.equal(s.scaleDown,false);
 time(l,s,.35);assert.equal(s.scaleDown,true);assert.equal(s.scaleProgress,1);assert.ok(s.events.some(e=>e.type==='latch'));
});


test('free pin order can fail physically, and a clear run carries momentum over the gap',()=>{
 const l=levels[5],s=initialPin(l);
 const bad=initialPin(l);
 assert.ok(pullPin(l,bad,'gold'),'top can always open');
 assert.ok(bad.pins.has('gold'));
 time(l,bad,3);
 assert.equal(bad.phase,'lost');assert.match(bad.message,/바구니/);
 assert.ok(pullPin(l,s,'bottom'));assert.ok(pullPin(l,s,'middle'));assert.ok(pullPin(l,s,'gold'));
 let airborne=0;
 for(let i=0;i<1600&&s.phase==='play';i++){
  stepPin(l,s);
  if(s.bodies.some(b=>b.active&&b.x>187&&b.x<197&&b.y<335&&b.vx>65&&!b.contact))airborne++;
 }
 assert.ok(airborne>0);
 assert.equal(s.phase,'won');assert.equal(s.collected,l.coins);
 assert.equal(sim(5,[['middle',.4],['bottom',.7],['gold',1.2]]).phase,'won');
});
test('a pinned bridge sends coins underneath; removing its pin starts a visible, timed deployment',()=>{
 const l=levels[2],s=initialPin(l);
 assert.equal(s.bridgeProgress,0);assert.ok(l.bridgePivot);
 assert.ok(pullPin(l,s,'route'));
 time(l,s,.18);
 assert.ok(s.bridgeProgress>0&&s.bridgeProgress<1);
 time(l,s,.42);assert.equal(s.bridgeProgress,1);
 assert.equal(sim(2,[['gold',.35]]).phase,'lost');
 assert.equal(sim(2,[['route',.35],['gold',1.1]]).phase,'won');
});

test('moving gold clinks on actual board contact before it reaches the jar',()=>{
 const l=levels[0],s=initialPin(l);
 time(l,s,2);
 assert.ok(!s.events.some(e=>e.type==='coin-impact'),'parked gold is quiet');
 pullPin(l,s,'gold');time(l,s,5);
 const firstClink=s.events.findIndex(e=>e.type==='coin-impact');
 const firstArrival=s.events.findIndex(e=>e.type==='coin');
 assert.ok(firstClink>=0&&firstClink<firstArrival);
 assert.ok(s.events.filter(e=>e.type==='coin-impact').length>1);
 assert.ok(s.events[firstClink].speed>34);
 assert.equal(s.phase,'won');
});

test('cold wash evaporates in the twin-chute stage; the independent pocket stays safe',()=>{
 const l=levels[4],s=initialPin(l);
 assert.ok(pullPin(l,s,'water'));
 time(l,s,1.5);
 assert.equal(s.heat,false);assert.ok(s.wetness>l.fireCycle.threshold);
 const wet=s.wetness;
 time(l,s,1);
 assert.ok(s.wetness<wet,'the remaining moisture is a real decaying state');
 time(l,s,6);
 assert.equal(s.heat,true);assert.equal(s.relit,true);assert.ok(s.events.some(e=>e.type==='relight'));
 assert.equal(s.phase,'play','drying alone does not lose or lock any pin');
 assert.ok(pullPin(l,s,'right'));assert.ok(pullPin(l,s,'exit'));time(l,s,4);
 assert.equal(s.collected,12);assert.equal(s.phase,'play','right side does not cross the relit fire');
 assert.ok(pullPin(l,s,'gold'));time(l,s,4);
 assert.equal(s.phase,'lost');assert.match(s.message,/다시 붙은 불/);
 const retry=sim(4,[['water',.2],['right',.7],['exit',1],['gold',2]]);
 assert.equal(retry.phase,'won');assert.equal(retry.collected,l.coins);
});

test('the wider sixth-stage gap has no artificial launch boost',()=>{
 const l=levels[5],run=sim(5,[['bottom',.13],['middle',.37],['gold',2.9]]);
 assert.ok(l.jumpGap.x2-l.jumpGap.x1>=24);
 assert.equal(run.phase,'won');assert.equal(run.collected,8);assert.ok(run.jumpPeak>65);assert.ok(run.jumpFlight>0);
 for(const t of [1.192,1.48])assert.equal(sim(5,[['bottom',.13],['middle',.37],['gold',t]]).collected,8,'no right-lip jam at release '+t);
 const fresh=initialPin(l);
 assert.equal(fresh.jumpPeak,0);assert.equal(fresh.jumpFlight,0);
 const slow={...l,coins:1,sources:[{id:'gold',kind:'gold',count:1,x:183,y:313,cols:1,spacing:9}]};
 const still=initialPin(slow);
 for(const id of ['bottom','middle','gold'])assert.ok(pullPin(slow,still,id));
 time(slow,still,6);
 assert.equal(still.phase,'lost');assert.match(still.message,/틈/);
});
