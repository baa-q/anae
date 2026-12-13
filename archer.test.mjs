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
 for(const pad of pads.filter(p=>!p.road))assert.equal(blocked(pad.x,pad.z),false);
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
 drop(s,p.x,p.z,8);run(s,18);assert.equal(s.level.archers,1);
 s.wallet=40;run(s,20);assert.equal(s.level.archers,1);assert.equal(s.wallet,40);
 run(s,16,{x:0,z:1});run(s,16,{x:0,z:-1});assert.equal(s.level.archers,2);assert.equal(s.wallet,28);
 const next=fresh();assert.equal(next.wallet,0);assert.equal(next.level.archers,0);assert.equal(next.status,'ready');
});
test('coin magnet shows an airborne pickup before crediting and follows the moving hero',()=>{
 const s=fresh();play(s);drop(s,.9,.15,1);
 run(s,3);const c=s.coins[0];
 assert.ok(c.flying&&c.y>0&&c.x<.9);assert.equal(s.wallet,0);
 run(s,14,{x:-1,z:0});assert.equal(s.wallet,1);assert.equal(s.coins.length,0);
 run(s,14);assert.equal(s.wallet,1);
});
test('merged coin stacks preserve the full wallet amount through delayed collection',()=>{
 const s=fresh();play(s);
 for(let i=0;i<141;i++)drop(s,0,.15,1);
 assert.equal(s.coins.length,120);assert.equal(s.coins.reduce((n,c)=>n+c.value,0),141);
 run(s,2);assert.equal(s.wallet,0);run(s,16);
 assert.equal(s.wallet,141);assert.equal(s.coins.length,0);
});
test('four distinct enemy contacts lose the game even with an intact gate',()=>{
 const s=fresh();play(s);s.hold=100;s.hero.cd=100;
 const touch=f=>{
  f.progress=3;Object.assign(s.hero,along(f.lane,f.progress+.04836));
  step(s,.026);
 };
 for(let hit=1;hit<=4;hit++){
  spawn(s,1);const f=s.foes.at(-1);touch(f);
  assert.equal(s.hero.hp,4-hit);assert.equal(s.life,24);
  if(hit===4)break;
  // Keep the same foe at the same touching position beyond the iframe.
  for(let i=0;i<48;i++)touch(f);
  assert.equal(s.hero.hurt,0);assert.equal(s.hero.hp,4-hit);
  s.foes=[];
 }
 assert.equal(s.hero.hitCount,4);assert.equal(s.status,'lost');assert.equal(s.lossReason,'hero');
 assert.equal(fresh().hero.hp,4);
});
test('invulnerability protects from separate enemies and allows a new hit after leaving overlap',()=>{
 const s=fresh();play(s);s.hold=100;s.hero.cd=100;spawn(s,1);spawn(s,1);
 const foes=s.foes.slice(),touch=f=>{f.progress=3;Object.assign(s.hero,along(f.lane,3.04836));step(s,.026);};
 foes[1].progress=0;touch(foes[0]);assert.equal(s.hero.hp,3);
 touch(foes[1]);assert.equal(s.hero.hp,3);assert.ok(s.hero.hurt>0);
 Object.assign(s.hero,{x:2,z:-8});run(s,50);assert.equal(s.hero.hurt,0);
 touch(foes[1]);assert.equal(s.hero.hp,2);
});
test('the gate can still fail, and restarting clears all six plots',()=>{
 const lose=fresh();play(lose);lose.hero.z=5.4;run(lose,6000);assert.equal(lose.status,'lost');assert.equal(lose.lossReason,'gate');assert.equal(lose.hero.hp,4);
 const reset=fresh();assert.equal(reset.elapsed,0);assert.equal(reset.life,24);
 assert.deepEqual(pads.map(p=>reset.level[p.id]),[0,0,0,0,0,0]);
});
test('road towers fire one real arrow per tier down their own route',()=>{
 const trial=grade=>{
  const s=fresh();play(s);s.hero.z=5.4;s.level.west=grade;
  spawn(s,0);spawn(s,1);
  const west=s.foes[0],north=s.foes[1];
  for(let i=0;i<300&&!s.shots.length;i++)step(s,.012);
  const [shot]=s.shots;
  assert.equal(shot.source,'road');assert.equal(shot.to.id,west.id);
  const tower=roadTower(s,'west');
  assert.equal(s.shots.length,grade);
  assert.deepEqual(s.shots.map(a=>a.burstIndex),Array.from({length:grade},(_,i)=>i));
  assert.ok(s.shots.every(a=>a.to===west&&a.burstCount===grade&&a.towerId==='west'&&a.power===1&&Math.hypot(a.fromX-tower.x,a.fromZ-tower.z)<=.111));
  assert.equal(new Set(s.shots.map(a=>a.fromX+','+a.fromZ)).size,grade);
  assert.equal(west.hp,2,'damage waits for arrow flight');
  step(s,.012);assert.equal(west.hp,2);
  for(let i=0;i<35&&west.hp===2;i++)step(s,.012);
  assert.equal(north.hp,2);return west.hp;
 };
 assert.equal(roadTower(fresh(),'west'),null);
 assert.equal(trial(1),1);assert.equal(trial(2),0);assert.equal(trial(3),0);
});
test('late waves add enemies as well as overlapping lanes, without changing the first three',()=>{
 const stats=[];
 for(let wave=1;wave<=WAVE_COUNT;wave++){
  const s=fresh();play(s);Object.assign(s,{wave,hold:0,life:1e6,maxLife:1e6});
  s.hero.z=5.4;let launches=0,triple=false,lastClock=0,peak=0,seen=new Set();
  while(s.wave===wave&&s.status==='playing'){
   step(s,.026);launches+=s.foes.filter(f=>!seen.has(f.id)).length;
   peak=Math.max(peak,s.foes.length);triple ||= new Set(s.foes.map(f=>f.lane)).size===3;
   for(const f of s.foes)seen.add(f.id);
   if(s.wave===wave)lastClock=s.clock;
  }
  stats.push({launches,triple,lastClock,peak});
 }
 assert.deepEqual(stats.slice(0,3).map(s=>s.launches),[12,15,17]);
 assert.ok(stats.slice(3).every((s,i)=>s.triple&&s.peak>=[11,13,14,18][i]&&s.launches===[32,39,46,61][i]&&s.lastClock<50),JSON.stringify(stats));
});
test('rank-three road volley splits across live targets and cannot double-pay a defeated target',()=>{
 const s=fresh();play(s);s.hero.z=5.4;s.level.west=3;
 for(let i=0;i<3;i++)spawn(s,0);
 for(let i=0;i<300&&!s.shots.length;i++)step(s,.012);
 assert.equal(new Set(s.shots.map(a=>a.to.id)).size,3);
 const a=fresh();play(a);a.hero.z=5.4;a.level.west=3;spawn(a,0);
 for(let i=0;i<300&&!a.shots.length;i++)step(a,.012);
 run(a,15);assert.equal(a.total,1);assert.equal(a.coins.length,2);
});
test('road volley waits for enough space under the shot cap',()=>{
 const s=fresh();play(s);s.hero.z=5.4;s.level.west=3;spawn(s,0);
 const [f]=s.foes;f.progress=4;Object.assign(f,along(0,4));
 s.shots=Array.from({length:50},(_,id)=>({id,to:{hp:0},age:0,life:1}));
 step(s,.026);assert.equal(s.shots.length,50);assert.equal(s.roadNext.west,0);
 s.shots.pop();step(s,.026);assert.equal(s.shots.length,52);assert.equal(s.shots.filter(a=>a.source==='road').length,3);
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
  {x:-2,z:4.96},{x:2,z:4.96},{x:-5.02,z:-.25},{x:5.02,z:-.25},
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
