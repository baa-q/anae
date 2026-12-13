import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,play,spawn,step,drop,pads,along,blocked,WAVE_COUNT,roadTower} from './archer-rules.mjs';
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
test('the gate can still fail, and restarting clears all six plots',()=>{
 const lose=fresh();play(lose);lose.hero.z=5.4;run(lose,6000);assert.equal(lose.status,'lost');
 const reset=fresh();assert.equal(reset.elapsed,0);assert.equal(reset.life,24);
 assert.deepEqual(pads.map(p=>reset.level[p.id]),[0,0,0,0,0,0]);
});
test('road towers fire only down their own route and a tier upgrade changes the actual hit',()=>{
 const trial=grade=>{
  const s=fresh();play(s);s.hero.z=5.4;s.level.west=grade;
  spawn(s,0);spawn(s,1);
  const west=s.foes[0],north=s.foes[1];
  for(let i=0;i<300&&!s.shots.length;i++)step(s,.012);
  const [shot]=s.shots;
  assert.equal(shot.source,'road');assert.equal(shot.to.id,west.id);
  const tower=roadTower(s,'west');assert.equal(shot.fromX,tower.x);assert.equal(shot.fromZ,tower.z);
  assert.equal(west.hp,2,'damage waits for arrow flight');
  step(s,.012);assert.equal(west.hp,2);
  for(let i=0;i<35&&west.hp===2;i++)step(s,.012);
  assert.equal(north.hp,2);return west.hp;
 };
 assert.equal(roadTower(fresh(),'west'),null);
 assert.equal(trial(1),1);assert.equal(trial(2),0);
});
test('a road pad cannot charge twice while the hero remains on it; leaving re-arms it',()=>{
 const s=fresh();play(s);s.wallet=24;
 const p=pads.find(p=>p.id==='west');Object.assign(s.hero,{x:p.x,z:p.z});
 run(s,55);assert.equal(s.level.west,1);assert.equal(s.wallet,16);
 const tower=roadTower(s,'west');assert.ok(blocked(tower.x,tower.z,s));assert.ok(!blocked(p.x,p.z,s));
 Object.assign(s.hero,{x:p.x-1.3,z:p.z});step(s,.026);
 Object.assign(s.hero,{x:p.x,z:p.z});step(s,.026);
 assert.equal(s.level.west,2);assert.equal(s.wallet,0);
 assert.equal(s.paidAt.west,s.elapsed,'purchase time uses the monotonic clock');
});
test('a fresh no-grants route affords a tower by wave 2, upgrades during the round, and clears all seven around four minutes',()=>{
 const ids=['north','west','east','archers','tower','gate'],s=fresh();play(s);
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 const clear=(a,b)=>{
  const n=Math.max(1,Math.ceil(dist(a,b)/.18));
  for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,s))return false;
  return true;
 };
 const way=[{x:0,z:.06},{x:0,z:.83},{x:-2.1,z:1.5},{x:2.1,z:1.5},
  {x:-2,z:4.96},{x:2,z:4.96},{x:-4.02,z:-.25},{x:4.02,z:-.25},
  ...pads.filter(p=>p.road).flatMap(p=>[[-.75,0],[.75,0],[0,-.75],[0,.75]].map(([x,z])=>({x:p.towerX+x,z:p.towerZ+z})))];
 function next(a,b){
  if(clear(a,b))return b;
  const all=[a,...way,b],look=[0],prev=new Map([[0,-1]]);
  for(const i of look)for(let j=1;j<all.length;j++)if(!prev.has(j)&&clear(all[i],all[j])){
   prev.set(j,i);look.push(j);
  }
  let at=all.length-1;if(!prev.has(at))return a;
  while(prev.get(at)!==0)at=prev.get(at);return all[at];
 }
 const order=ids.map(id=>pads.find(p=>p.id===id));
 let firstRoad=null,firstUpgrade=null;
 for(let i=0;i<12000&&s.status==='playing';i++){
  const {hero,wallet,level}=s;
  let goal=order.slice().sort((a,b)=>level[a.id]-level[b.id]).find(p=>level[p.id]<p.cost.length&&wallet>=p.cost[level[p.id]]&&!s.locks[p.id]);
  if(!goal)goal=s.coins.filter(c=>!blocked(c.x,c.z,s)).sort((a,b)=>dist(a,hero)-dist(b,hero))[0];
  if(!goal){
   const f=s.foes.slice().sort((a,b)=>b.progress-a.progress)[0];
   goal={x:Math.max(-4,Math.min(4,(f?.x??0)*.62)),z:-2.55};
  }
  const target=next(hero,goal);
  step(s,.026,{x:(target.x-hero.x)*3,z:(target.z-hero.z)*3});
  if(firstRoad===null&&ids.slice(0,3).some(id=>s.level[id]>0))firstRoad=s.wave;
  if(firstUpgrade===null&&ids.slice(0,3).some(id=>s.level[id]>1))firstUpgrade=s.wave;
 }
 assert.equal(WAVE_COUNT,7);assert.equal(s.status,'won');assert.equal(s.wave,WAVE_COUNT);
 assert.ok(firstRoad!==null&&firstRoad<=2);assert.ok(firstUpgrade!==null&&firstUpgrade>=3&&firstUpgrade<=5);
 assert.ok(s.elapsed>=230&&s.elapsed<=255, 'elapsed='+s.elapsed.toFixed(3));
 assert.ok(s.total>=100);assert.ok(s.life>0);
});
