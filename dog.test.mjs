import {test} from 'node:test';
import assert from 'node:assert/strict';
import {levels,ROUND,TICK,extend,length,start,tick,normalize} from './dog-physics.mjs';
const paths=[
 [[84,421],[85,392],[95,365],[113,350],[133,347],[155,350],[174,370],[178,421]],
 [[80,273],[107,271],[143,267],[179,263],[217,266],[260,277],[284,284]],
 [[95,419],[96,380],[99,355],[116,340],[142,337],[165,342],[178,356],[179,377],[187,389],[205,389]],
 [[132,387],[132,364],[144,329],[164,309],[185,311],[208,336],[216,358],[214,387]],
 [[164,251],[206,250],[237,250],[242,260],[243,307],[246,360],[248,411]],
 [[169,246],[178,243],[217,244],[247,245],[249,258],[249,295],[260,366],[260,431]],
 [[116,257],[148,256],[181,256],[211,257],[240,259],[244,284],[249,333],[251,411]],
 [[68,415],[70,350],[73,285],[99,257],[119,255],[177,252],[246,253],[275,270],[281,308],[286,361],[286,415]]
];
export function solution(_l,i){return paths[i];}
export const slitOpen=[[184,259],[210,259],[240,259],[244,284],[249,333],[251,411]];
const make=(pairs,l)=>normalize(pairs,l.dog,l.land);
const rollout=(path,l,seed)=>{
 const g=start(l,path,seed);for(let n=0;n<615&&g.phase==='fly';n++)tick(g);return g;
};
test('eight distinct strokes protect the dog for five seconds with multiple bee seeds',()=>{
 assert.equal(levels.length,8);
 for(const [i,l] of levels.entries())for(const seed of [4351+i*71,509,1791]){
  const p=make(solution(l,i),l),g=rollout(p,l,seed);
  assert.equal(g.phase,'win',l.title);assert.ok(g.time>=ROUND);assert.ok(g.bees.length>=10);assert.equal(g.hit,null);
 }
});
test('a mid-air barrier actually falls instead of freezing where drawn',()=>{
 const l=levels[0],p=make([[51,215],[140,220]],l),g=start(l,p),y=g.shield.y;
 for(let i=0;i<34;i++)tick(g,TICK);
 assert.ok(g.shield.y>y+3);assert.equal(rollout(p,l,123).phase,'fail');
});
test('all four caves let bees through unfinished side entries, and the slit defeats a closed side gate',()=>{
 for(let i=4;i<8;i++){
  const l=levels[i],g=rollout(make(paths[i].slice(0,-2),l),l,4351+i*71);
  assert.equal(g.phase,'fail',l.title);assert.ok(g.hit&&g.time<ROUND);
 }
 assert.equal(rollout(make(slitOpen,levels[6]),levels[6],4777).phase,'fail');
});
test('face and solid interiors block drawing without spending ink or disconnecting the line',()=>{
 const l=levels[0],pts=[];
 assert.equal(extend(pts,...l.dog,l.dog,l.land).bad,true);assert.equal(pts.length,0);
 extend(pts,55,435,l.dog,l.land);assert.equal(pts.length,0);
 extend(pts,55,270,l.dog,l.land);
 extend(pts,185,270,l.dog,l.land);
 assert.ok(Math.abs(length(pts)-130)<.00001);
});
test('a stroke much longer than the old ink ceiling still accepts its final point',()=>{
 const l=levels[0],pts=[],zig=Array.from({length:24},(_,i)=>[i%2===0?36:319,105+i*4]);
 for(const [x,y] of zig)extend(pts,x,y,l.dog,l.land);
 assert.ok(length(pts)>6000);
 assert.deepEqual(pts.at(-1),{x:319,y:197});
});
test('identical late bees press a marginal cave shield aside and enter, while a braced stroke holds',()=>{
 const i=4,l=levels[i],seed=4351+i*71;
 const weak=[[154,239],[206,250],[237,250],[242,260],[243,307],[246,360],[248,401]];
 const motion=(pairs,level)=>{
  const p=make(pairs,level),sim=start(level,p,seed),{x,y}=sim.shield;
  let travel=0,rotation=0;
  while(sim.phase==='fly'){
   tick(sim);travel=Math.max(travel,Math.hypot(sim.shield.x-x,sim.shield.y-y));
   rotation=Math.max(rotation,Math.abs(sim.shield.a));
  }
  return {sim,travel,rotation};
 };
 const gentle=motion(weak,{...l,pressure:0}),strong=motion(weak,l);
 assert.equal(gentle.sim.phase,'win'); assert.equal(strong.sim.phase,'fail');
 assert.ok(strong.sim.hit&&strong.sim.time<ROUND);
 assert.ok(strong.travel>gentle.travel+8);
 assert.ok(strong.rotation>gentle.rotation+.4);
 assert.equal(motion(solution(l,i),l).sim.phase,'win');
 assert.deepEqual(levels.slice(0,4).map(l=>l.pressure),[0,0,0,0]);
 assert.ok(levels.slice(4).every((late,j)=>late.pressure>levels[j+3].pressure));
});
test('late pressure itself cannot move a settled shield without bee contact',()=>{
 const l={...levels[5],count:0},p=make(solution(l,5),l),g=start(l,p,4351);
 while(g.time<1)tick(g);
 const {x,y,a}=g.shield;
 assert.equal(g.shield.rest,true);
 while(g.phase==='fly')tick(g);
 assert.deepEqual([g.shield.x,g.shield.y,g.shield.a],[x,y,a]);
});
