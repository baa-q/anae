import test from 'node:test';import assert from 'node:assert/strict';
import {PerspectiveCamera} from './three.mjs';import {bridgeFov,placeBridgeCamera,engagementDepth} from './bridge-view.mjs';import {formSquad,squadCenter,squadSize,volley,resolveTraffic} from './formation.mjs';import {createDuel} from './bridge-duel.mjs';import {levels,applyGate,chooseGate,weapons,foes,rowSpeed,barrierModels} from './rules.mjs';
const rand=i=>(Math.sin(i*78.23+23.1)*48513.517%1+1)%1,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const AIM=[-3.45,-2.85,-2.25,-1.55,-.85,-.35,.35,.85,1.55,2.25,2.85,3.45];
// Deterministic 45 Hz driving policy on a phone-shaped camera; gameplay
// collision, fire, gate, speed and duel rules come from the production modules.
function run(level,q){
 const width=393,height=852,cam=new PerspectiveCamera(bridgeFov(width,height),width/height,.15,145),dt=1/45;
 const rows=level.rows.map(r=>({...r,done:false,damage:0,killed:new Set,wounds:new Map,trim:0}));
 for(const r of rows){
  if(r.kind==='barrier'||r.kind==='crate'){const m=r.kind==='barrier'?barrierModels[r.model]:{radius:.83,depth:.57};r.targets=[{x:r.x,d:r.d,r,i:-1,radius:m.radius,depth:m.depth}];}
  if(r.kind==='wave'){const f=foes[r.type],c=f.cols,k=r.type==='mech';r.targets=Array.from({length:r.n},(_,i)=>({x:clamp((r.lane||0)+(i%c-(c-1)*.5)*(k?1.15:f.scale*.85)+(rand(i+23)-.5)*.18,-4.12,4.12),d:r.d+1.85+Math.floor(i/c)*(k?1.1:.67)+(rand(i+128)-.5)*.28,i,r,radius:f.scale*.35,depth:f.scale*.32}));}
 }
 let d=0,x=0,t=0,squad=formSquad(level.seed),shots=[],timer=0,gun='basic',pickup=null,ops=[];
 while(d<rows.at(-1).d-11.9&&squadSize(squad)){
  const old=x,prev=d;t+=dt;if(pickup&&t>=pickup.time){gun=pickup.gun;pickup=null;timer=0;}
  const n=squadSize(squad),g=rows.find(r=>r.kind==='gate'&&!r.done),next=g&&g.d-d<(q.lead??7.6);let aim=x,best=-Infinity;
  const active=rows.filter(r=>r.targets&&!r.done&&r.d>=d-5&&r.d<d+13);
  for(const a of AIM){
   const center=squadCenter(squad,a),mine=squad.filter(c=>c.units.length).map(c=>c.offset+center);let score=-Math.abs(a-x)*q.inertia;
   if(next){const op=chooseGate(g,a);score+=Math.log((1+applyGate(n,op))/(1+n))*q.gate;if((q.safe||q.skip?.includes(g.d))&&typeof op==='string'&&op.startsWith('×'))score-=1.45*q.gate;}
   for(const r of active){const dd=r.d-d;if(r.kind==='crate'){if(gun!==r.gun)score+=mine.filter(px=>Math.abs(px-r.x)<.82).length*q.crate*(dd<10&&dd>1?1:.25);continue;}
    for(const e of r.targets){if(r.killed.has(e.i)||e.d<d-5)continue;const hit=mine.filter(px=>Math.abs(px-e.x)<e.radius+.26).length,z=e.d-d;const risk=z<4?1:z<7?.24:.034;score-=hit*q.risk*risk*(r.kind==='barrier'?1:.42);if(z>2&&z<11&&r.kind==='wave')score+=hit*.07;}
   }
   if(score>best){best=score;aim=a;}
  }
  x=clamp(x+(aim-x)*Math.min(1,dt*14),old-dt*9,old+dt*9);d+=dt*rowSpeed(level.speed,t);placeBridgeCamera(cam,x,width,height);const hitDepth=engagementDepth(cam);
  const targets=rows.flatMap(r=>r.done||!r.targets?[]:r.targets.filter(e=>!r.killed.has(e.i)&&e.d>=prev-9&&e.d<=d+hitDepth+2));
  shots=resolveTraffic({shots,targets,squad,x0:squadCenter(squad,old),x1:squadCenter(squad,x),d0:prev,d1:d,dt,hitDepth,alive:e=>!e.r.done&&!e.r.killed.has(e.i),onHit:(s,{r,i})=>{
   if(r.kind!=='wave'){r.damage+=s.power;if(r.damage>=r.n){r.done=true;if(r.gun)pickup={gun:r.gun,time:t+.68};}return;}
   const hp=(r.wounds.get(i)||0)+s.power;if(hp>=foes[r.type].armor){r.killed.add(i);if(++r.trim===r.n)r.done=true;}else r.wounds.set(i,hp);
  },onLoss(){}});
  if(!squadSize(squad))break;
  for(const r of rows){if(r.done||r.kind!=='gate'||r.d>d-1.2)continue;const u=clamp((r.d+1.2-prev)/(d-prev),0,1),op=chooseGate(r,squadCenter(squad,old+(x-old)*u));squad=formSquad(applyGate(squadSize(squad),op));r.done=true;ops.push(op);}
  timer-=dt;if(timer<=0&&squadSize(squad)){timer+=weapons[gun].cadence;shots.push(...volley(squad,squadCenter(squad,x),d,weapons[gun],rowSpeed(level.speed,30),hitDepth+1.5));}
 }
 return {duel:createDuel(squadSize(squad),rows.at(-1).n,gun),ops};
}
const bold={inertia:1.9,gate:120,crate:4.1,risk:2.3,lead:10.8};
test('two distinct gate routes win; relying on additive gates alone loses the finale',()=>{
 const a=run(levels.at(-1),bold),alt=run(levels.at(-1),{...bold,skip:[60]}),b=run(levels.at(-1),{inertia:1,gate:80,crate:6,risk:5,safe:true});
 assert.equal(a.duel.result,'win');assert.equal(alt.duel.result,'win');assert.equal(b.duel.result,'loss');
 assert.notDeepEqual(a.ops,alt.ops);assert.ok(a.duel.startOwn>b.duel.startOwn);assert.ok(a.ops.includes('×2'));
});
