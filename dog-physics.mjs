export const W=360,H=520,INK_R=4,BEE_R=5,DOG_R=25,ROUND=5,TICK=1/120;
const C=8,CW=W/C,CH=H/C,NB=CW*CH;
const floor=(x,y,w,h=29)=>({x,y,w,h});
const level=(title,hint,dog,hives,land,ink,speed,count)=>({title,hint,dog,hives,land,ink,speed,count});
export const levels=[
 level('처음 한붓','땅에서 시작해서 강아지 머리 위를 덮어 보세요.',[132,382],[[279,128]],[floor(23,425,278)],305,132,11),
 level('떨어지는 지붕','손을 떼면 선이 떨어져요. 양쪽 끝을 땅에 걸쳐 보세요.',[216,365],[[73,153]],[floor(122,408,210),floor(18,347,68,19)],263,142,13),
 level('짧은 발판','발판 밖으로 나간 선은 아래로 떨어질 수 있어요.',[116,334],[[285,121]],[floor(53,377,128),floor(220,416,111)],227,151,14),
 level('기울어진 자리','한쪽은 높은 발판에, 다른 쪽은 낮은 발판에 걸어도 돼요.',[210,374],[[102,132]],[floor(119,418,185),floor(240,382,98,36)],224,158,16),
 level('옆구리 조심','정면만 막으면 벌이 옆으로 돌아와요.',[137,363],[[56,218]],[floor(71,406,156),floor(251,379,87)],215,168,16),
 level('벌집 두 개','양쪽에서 와요. 선 양끝의 틈을 살펴보세요.',[183,365],[[53,141],[301,141]],[floor(103,410,163),floor(8,331,52),floor(297,331,55)],200,170,20),
 level('잉크 한 모금','잉크가 짧아요. 지형을 방어선의 일부로 써 보세요.',[222,352],[[63,163],[300,161]],[floor(151,397,171),floor(255,363,76,34),floor(31,339,80)],185,183,21),
 level('마지막 벌떼','벌떼가 빨라요. 낮고 단단하게 빈틈을 막아 보세요.',[177,340],[[56,151],[304,143]],[floor(89,389,174),floor(210,356,52,33),floor(32,424,60),floor(245,424,77),floor(19,288,59,16),floor(284,280,51,16)],179,191,24)
];
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const length=(pts)=>pts.slice(1).reduce((t,p,i)=>t+Math.hypot(p.x-pts[i].x,p.y-pts[i].y),0);
export function extend(pts,x,y,budget,dog,land=[]){
 if(!Number.isFinite(x)||!Number.isFinite(y))return {budget,bad:false};
 x=clamp(x,4,W-4);y=clamp(y,4,H-4);
 const last=pts.at(-1),dx=last?x-last.x:0,dy=last?y-last.y:0,dist=Math.hypot(dx,dy);
 if(last&&dist<2.0)return {budget,bad:false};
 const inside=(px,py)=>land.some(z=>px>z.x+2&&px<z.x+z.w-2&&py>z.y+2&&py<z.y+z.h-2);
 let bad=false;
 if(!last){
  if(Math.hypot(x-dog[0],y-dog[1])<DOG_R+INK_R)return {budget,bad:true};
  if(inside(x,y))return {budget,bad:false};
  pts.push({x,y});return {budget,bad};
 }
 const run=Math.min(dist,budget),n=Math.ceil(run/3.8);
 for(let i=1;i<=n;i++){
  const t=run*i/(n*dist),px=last.x+dx*t,py=last.y+dy*t;
  if(Math.hypot(px-dog[0],py-dog[1])<DOG_R+INK_R){bad=true;break;}
  if(inside(px,py))break;
  pts.push({x:px,y:py});
  if(i===n)return {budget:budget-run,bad};
 }
 return {budget:Math.max(0,budget-(pts.at(-1)===last?0:Math.hypot(pts.at(-1).x-last.x,pts.at(-1).y-last.y))),bad};
}
function body(pts){
 const x=pts.reduce((sum,p)=>sum+p.x,0)/pts.length,y=pts.reduce((sum,p)=>sum+p.y,0)/pts.length;
 const pts0=pts.map(p=>({x:p.x-x,y:p.y-y}));
 const inert=Math.max(120,pts0.reduce((sum,p)=>sum+p.x*p.x+p.y*p.y,0)/pts0.length);
 return {x,y,vx:0,vy:0,a:0,va:0,pts:pts0,world:pts.map(p=>({...p})),inert,rest:false,contacts:0,kick:0};
}
function updateWorld(b){
 const c=Math.cos(b.a),s=Math.sin(b.a);
 for(let i=0;i<b.pts.length;i++){
  const {x,y}=b.pts[i];b.world[i].x=b.x+x*c-y*s;b.world[i].y=b.y+x*s+y*c;
 }
}
function aabb(x,y,r,z,out){
 if(x<z.x-r||x>z.x+z.w+r||y<z.y-r||y>z.y+z.h+r)return false;
 const px=clamp(x,z.x,z.x+z.w),py=clamp(y,z.y,z.y+z.h),dx=x-px,dy=y-py,d2=dx*dx+dy*dy;
 if(d2>=r*r)return false;
 if(d2>1e-7){const d=Math.sqrt(d2);out.nx=dx/d;out.ny=dy/d;out.d=r-d;return true;}
 const l=x-z.x,rr=z.x+z.w-x,u=y-z.y,down=z.y+z.h-y,m=Math.min(l,rr,u,down);
 out.nx=m===l?-1:m===rr?1:0;out.ny=m===u?-1:m===down?1:0;out.d=r+m;return true;
}
const sides=[floor(-18,54,18,H),floor(W,54,18,H)];
function landShape(z){return [...z.land,...sides];}
function rigidStep(sim,dt){
 const b=sim.shield;
 b.kick*=.95;
 if(b.rest)return;
 b.vy=Math.min(285,b.vy+360*dt);b.vx*=.998;b.va*=.995;
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.va*dt;updateWorld(b);
 let lx=Infinity,rx=-Infinity;
 for(let iter=0;iter<4;iter++){
  let best=null;
  const hit={};
  for(const p of b.world){
   for(const z of sim.solids){
    if(aabb(p.x,p.y,INK_R,z,hit)){
     if(hit.ny<-.4){lx=Math.min(lx,p.x);rx=Math.max(rx,p.x);}
     if(!best||hit.d>best.d)best={...hit,p};
    }
   }
   // The dog is a real obstruction to a falling line, but only a bee can sting.
   const dx=p.x-sim.level.dog[0],dy=p.y-sim.level.dog[1],d=Math.hypot(dx,dy),dep=DOG_R+INK_R-d;
   if(d>.001&&dep>0&&(!best||dep>best.d))best={p,nx:dx/d,ny:dy/d,d:dep};
  }
  if(!best)break;
  const {p,nx,ny,d}=best,px=p.x-b.x,py=p.y-b.y,arm=px*ny-py*nx;
  const denom=1+arm*arm/b.inert;
  b.x+=nx*d/denom;b.y+=ny*d/denom;b.a+=arm*d/(b.inert*denom);
  const vn=b.vx*nx+b.vy*ny+b.va*arm;
  if(vn<0){const j=-vn/denom;b.vx+=j*nx;b.vy+=j*ny;b.va+=j*arm/b.inert;}
  if(ny<-.45){b.vx*=.85;b.va*=.91;}
  updateWorld(b);
 }
 if(rx-lx>14&&b.x>=lx-22&&b.x<=rx+22&&Math.abs(b.vy)<49&&Math.abs(b.va)<.65){
  if(++b.contacts>=4){b.rest=true;b.vx=b.vy=b.va=0;}
 }else b.contacts=Math.max(0,b.contacts-1);
}
function stamp(boxed,x,y,r){
 const a=clamp(Math.floor((x-r)/C),0,CW-1),b=clamp(Math.floor((x+r)/C),0,CW-1),c=clamp(Math.floor((y-r)/C),0,CH-1),d=clamp(Math.floor((y+r)/C),0,CH-1);
 for(let iy=c;iy<=d;iy++)for(let ix=a;ix<=b;ix++){if((x-(ix+.5)*C)**2+(y-(iy+.5)*C)**2<=r*r)boxed[iy*CW+ix]=1;}
}
function index(x,y){return clamp(Math.floor(y/C),0,CH-1)*CW+clamp(Math.floor(x/C),0,CW-1);}
function grid(sim){
 const map=sim.blocked,dist=sim.dist,queue=sim.queue;
 map.set(sim.landMask);dist.fill(-1);
 const nodes=sim.shield.world;
 for(const p of nodes)stamp(map,p.x,p.y,INK_R+BEE_R+1);
 let front=0,back=0;
 const start=index(...sim.level.dog);dist[start]=0;queue[back++]=start;
 const visit=(n,d)=>{if(!map[n]&&dist[n]<0){dist[n]=d;queue[back++]=n;}};
 while(front<back){
  const p=queue[front++],x=p%CW,d=dist[p]+1;
  if(x>0)visit(p-1,d);if(x<CW-1)visit(p+1,d);
  if(p>=CW)visit(p-CW,d);if(p<NB-CW)visit(p+CW,d);
 }
}
function nearest(x,y,points){
 let d2=Infinity,nx=0,ny=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;
  const t=den>0?clamp(((x-a.x)*dx+(y-a.y)*dy)/den,0,1):0;
  const ex=x-a.x-t*dx,ey=y-a.y-t*dy,q=ex*ex+ey*ey;
  if(q<d2){d2=q;nx=ex;ny=ey;}
 }
 return {d2,nx,ny};
}
function beeStep(sim,e,dt){
 const [dx,dy]=sim.level.dog,b=sim.shield,p=index(e.x,e.y),dist=sim.dist[p];
 let ax=dx-e.x,ay=dy-e.y;
 if(dist>0){
  let min=dist,best=p;
  for(const n of [p%CW>0?p-1:p,p%CW<CW-1?p+1:p,p>=CW?p-CW:p,p<NB-CW?p+CW:p]){
   if(sim.dist[n]>=0&&sim.dist[n]<min){min=sim.dist[n];best=n;}
  }
  if(best!==p){ax=(best%CW+.5)*C-e.x;ay=(Math.floor(best/CW)+.5)*C-e.y;}
 }
 const den=Math.hypot(ax,ay)||1,sp=sim.level.speed*(.86+.2*e.s);
 const wobble=sim.time*16+e.phase,sd=dist<0?29:18;
 const vx=ax/den*sp-ay/den*Math.sin(wobble)*sd,vy=ay/den*sp+ax/den*Math.sin(wobble)*sd;
 e.vx+=(vx-e.vx)*Math.min(1,dt*20);e.vy+=(vy-e.vy)*Math.min(1,dt*20);
 const oldX=e.x,oldY=e.y;
 e.x=clamp(e.x+e.vx*dt,BEE_R,W-BEE_R);e.y=clamp(e.y+e.vy*dt,59,H-BEE_R);
 const contact={};
 for(const z of sim.solids)if(aabb(e.x,e.y,BEE_R,z,contact)){
  e.x+=contact.d*contact.nx;e.y+=contact.d*contact.ny;
  const v=e.vx*contact.nx+e.vy*contact.ny;if(v<0){e.vx-=v*contact.nx;e.vy-=v*contact.ny;}
 }
 if(b.y<H+210){
  const hit=nearest(e.x,e.y,b.world),r=BEE_R+INK_R;
  if(hit.d2<r*r){
   const d=Math.sqrt(hit.d2)||.001;
   const nx=d>.001?hit.nx/d:(Math.sign(oldX-e.x)||1),ny=d>.001?hit.ny/d:0;
   e.x+=nx*(r-d+.04);e.y+=ny*(r-d+.04);
   const k=e.vx*nx+e.vy*ny;
   if(k<0){
    e.vx-=nx*k*1.22;e.vy-=ny*k*1.22;b.kick=Math.max(b.kick,.3);
    if(!b.rest){b.vx-=nx*2.2;b.vy-=ny*.8;b.va+=clamp((nx*(e.y-b.y)-ny*(e.x-b.x))*.00004,-.009,.009);}
   }
  }
 }
 if(Math.hypot(e.x-dx,e.y-dy)<DOG_R+BEE_R-2){
  sim.hit={x:e.x,y:e.y,dx:Math.sign(e.x-dx)||1};sim.phase='fail';
 }
}
function rand(sim){sim.seed=(Math.imul(sim.seed,1664525)+1013904223)>>>0;return sim.seed/4294967296;}
function spawn(sim){
 const i=sim.spawned++, h=sim.level.hives[i%sim.level.hives.length];
 const s=rand(sim),x=h[0]+(rand(sim)-.5)*9,y=h[1]+12+(rand(sim)-.5)*5;
 sim.bees.push({x,y,vx:(s-.5)*65,vy:28,phase:i*1.91,s});
}
export function start(level,points,seed=4351){
 const shield=body(points),solids=landShape(level),landMask=new Uint8Array(NB),tmp={};
 for(let y=0;y<CH;y++)for(let x=0;x<CW;x++)if(solids.some(z=>aabb((x+.5)*C,(y+.5)*C,BEE_R+1,z,tmp)))landMask[y*CW+x]=1;
 const sim={level,shield,seed,solids,time:0,spawned:0,bees:[],phase:'fly',hit:null,landMask,blocked:new Uint8Array(NB),dist:new Int16Array(NB),queue:new Int16Array(NB),nextGrid:0};
 grid(sim);return sim;
}
export function tick(sim,dt=TICK){
 if(sim.phase!=='fly')return sim.phase;
 sim.time+=dt;rigidStep(sim,dt);
 if(sim.time>=sim.nextGrid){if(!sim.shield.rest||!sim.gridRest)grid(sim);sim.gridRest=sim.shield.rest;sim.nextGrid=sim.time+.093;}
 if(sim.spawned<sim.level.count&&sim.time>=.12+sim.spawned*.105)spawn(sim);
 for(const e of sim.bees){beeStep(sim,e,dt);if(sim.phase==='fail')return sim.phase;}
 if(sim.time>=ROUND)sim.phase='win';
 return sim.phase;
}
export function normalize(pointPairs,dog,ink=Infinity){
 const points=[];let budget=ink;
 for(const [x,y] of pointPairs)budget=extend(points,x,y,budget,dog).budget;
 return points;
}
