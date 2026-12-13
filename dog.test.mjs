import {test} from 'node:test';
import assert from 'node:assert/strict';
import {levels,ROUND,TICK,extend,length,start,tick} from './dog-physics.mjs';
const make=(pairs,l)=>{
 const path=[];let ink=l.ink;
 for(const [x,y] of pairs)ink=extend(path,x,y,ink,l.dog,l.land).budget;
 return path;
};
const rollout=(path,l,seed)=>{
 const g=start(l,path,seed);for(let n=0;n<615&&g.phase==='fly';n++)tick(g);return g;
};
const arcs=[[40,0],[40,0],[40,0],[40,-10],[40,0],[40,0],[42,-5],[42,-5]];
export function solution(l,i){
 const [w,shift]=arcs[i],[x,y]=l.dog,kx=x+shift;
 const floorY=(cx)=>l.land.filter(z=>cx>=z.x&&cx<=z.x+z.w&&z.y>y-10).reduce((min,z)=>Math.min(min,z.y-3.8),500);
 const a=floorY(kx-w),b=floorY(kx+w),center=(a+b)/2;
 return Array.from({length:37},(_,j)=>{const t=j*Math.PI/36;return [kx-w*Math.cos(t),center-((center-y+31)*Math.sin(t))+(a-b)/2*Math.cos(t)];});
}
test('eight levels can all hold a physically supported stroke for five seconds with multiple bee seeds',()=>{
 assert.equal(levels.length,8);
 for(const [i,l] of levels.entries())for(const seed of [4351+i*71,509,1791]){
  const p=make(solution(l,i),l);
  assert.ok(length(p)<=l.ink+.000001);
  const g=rollout(p,l,seed);
  assert.equal(g.phase,'win',l.title);assert.ok(g.time>=ROUND);assert.ok(g.bees.length>=10);assert.equal(g.hit,null);
 }
});
test('an actual open gap lets a bee reach the dog and creates a sting contact',()=>{
 const l=levels[0],p=make(solution(l,0).slice(0,25),l);
 const g=rollout(p,l,982);
 assert.equal(g.phase,'fail');assert.ok(g.time<5);assert.ok(g.hit&&Number.isFinite(g.hit.x));
});
test('a line hanging in midair drops rather than becoming an invisible barrier',()=>{
 const l=levels[0],p=make([[51,215],[140,220]],l),g=start(l,p),y=g.shield.y;
 for(let i=0;i<34;i++)tick(g,TICK);
 assert.ok(g.shield.y>y+3);
 assert.equal(rollout(p,l,123).phase,'fail');
});
test('drawing rejects the face and deep solid ground; respects original ink',()=>{
 const l=levels[0],p=[];
 assert.equal(extend(p,...l.dog,55,l.dog,l.land).bad,true);assert.equal(p.length,0);
 assert.equal(extend(p,55,435,55,l.dog,l.land).budget,55);assert.equal(p.length,0);
 assert.equal(extend(p,55,270,55,l.dog,l.land).budget,55);
 assert.equal(extend(p,185,270,55,l.dog,l.land).budget,0);
 assert.ok(Math.abs(length(p)-55)<.00001);
});
