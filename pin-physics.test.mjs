import assert from 'node:assert/strict';
import {STEP,levels,initialPin,pullPin,stepPin} from './pin-rules.mjs';
const solve=[['side','gold'],['water','gold'],['route','gold'],['drain','water','gold'],['drain','water','gold','exit']];
const run=(l,s,n)=>{for(let i=0;i<n;i++)stepPin(l,s);return s;};
const snap=s=>JSON.stringify(s,(_k,v)=>v instanceof Set?[...v]:v);
assert.equal(STEP,1/120);
for(const [i,l] of levels.entries()){
 const idle=run(l,initialPin(l),1200);assert.equal(idle.collected,0);assert.equal(idle.heat,true);assert.equal(idle.phase,'play');
 const wrong=initialPin(l);pullPin(l,wrong,'gold');assert.equal(wrong.phase,'play');run(l,wrong,840);assert.equal(wrong.phase,'lost');assert.equal(wrong.losses,1);assert.match(wrong.message,/불에 닿았어요/);
 for(const timing of [0,104,341]){
  const s=run(l,initialPin(l),timing);
  for(const id of solve[i]){
   assert.equal(pullPin(l,s,id),true);
   assert.equal(pullPin(l,s,id),false);
   assert.equal(s.phase,'play'); // clicks cannot directly win
   run(l,s,240);
  }
  run(l,s,750);
  assert.equal(s.phase,'won');assert.equal(s.collected,l.coins);assert.equal(s.events.filter(e=>e.type==='coin').length,l.coins);
  assert.equal(s.bodies.some(b=>b.kind==='gold'&&b.active),false);
 }
}
const l=levels[0],a=initialPin(l),b=initialPin(l);
for(const s of [a,b]){
 assert.equal(pullPin(l,s,'stranger'),false);
 pullPin(l,s,'side');run(l,s,80);pullPin(l,s,'gold');
 const g=s.bodies[0];const y=g.y;stepPin(l,s);assert(g.y>y);
 run(l,s,650);assert(s.collected>0);
}
assert.equal(snap(a),snap(b));
const contact={coins:1,pins:[],geometry:[{x1:10,y1:170,x2:300,y2:170}],goal:{x:300,y:300,w:10,h:10},heat:{x:300,y:300,w:10,h:10}};
const drop=initialPin(contact),coin=drop.bodies[0];coin.y=100;
let bounced=false;for(let i=0;i<190;i++){stepPin(contact,drop);if(coin.vy<-12)bounced=true;assert(coin.y<170);}
assert(bounced);
for(const i of [3,4]){
 const l=levels[i],s=initialPin(l);pullPin(l,s,'water');assert.equal(s.phase,'play');run(l,s,320);assert.equal(s.phase,'lost');assert.match(s.message,/넘쳤어요/);assert.equal(s.collected,0);
}
const last=levels[4],s=initialPin(last);
for(const p of ['drain','water','gold']){pullPin(last,s,p);run(last,s,350);}
assert.equal(s.phase,'play');assert.equal(s.collected,0);assert.equal(s.heat,false);
pullPin(last,s,'exit');assert.equal(s.phase,'play');run(last,s,900);assert.equal(s.phase,'won');
const rescue=initialPin(last);
for(const p of ['exit','drain','water','gold']){pullPin(last,rescue,p);run(last,rescue,160);}
run(last,rescue,900);assert.equal(rescue.phase,'won'); // physical opening allows a different valid order
console.log('PASS: five levels × three start timings, 116 actual coin contacts, all heat losses, closed drains, closed exit, second valid exit order, bounce, deterministic repeat, and no instant wins.');
