export const W=360,H=520,INK_R=4,BEE_R=5,DOG_R=25,ROUND=5,TICK=1/120;
const C=8,CW=W/C,CH=H/C,NB=CW*CH;
const floor=(x,y,w,h=29,material='grass')=>({x,y,w,h,material});
const rock=(x,y,w,h)=>floor(x,y,w,h,'stone');
const level=(title,hint,dog,hives,land,speed,count,water=null,pressure=0)=>({title,hint,dog,hives,land,speed,count,water,pressure});
// Measured on the practical mobile strokes exercised by dog.test.mjs.
const referenceInk=[237.98438281089875,207.0199729938972,225.75886791905805,242.9664911870717,235.32691843751877,265.51631965108476,276.6992229732363,494.81600123025476];
export const levels=[
 level('처음 한붓','땅에서 시작해서 강아지 머리 위를 덮어 보세요.',[132,382],[[279,128]],[floor(23,425,278)],132,11),
 level('골짜기','골짜기 양쪽 어깨에 선을 걸치면 입구를 한 번에 막아요.',[179,373],[[55,170],[303,177]],[floor(0,277,113,187),floor(247,288,113,176),floor(111,414,138,50)],145,14),
 level('엇갈린 계단','한쪽 발은 낮게, 다른 쪽 발은 높은 턱에 걸쳐 보세요.',[137,378],[[65,162]],[floor(0,464,84,56),floor(82,423,95,97),floor(175,393,84,127),floor(257,358,103,162)],152,15),
 level('물 위 작은 섬','물은 받침이 아니에요. 가운데 섬 위에서 균형을 잡아 보세요.',[174,347],[[299,149]],[floor(21,347,72,144),floor(124,391,101,105),floor(256,374,82,118)],159,16,451),
 level('옆으로 열린 동굴','머리 위는 바위예요. 오른쪽 입구만 막아 보세요.',[137,371],[[308,318]],[rock(18,283,63,131),rock(18,255,214,30),rock(18,415,310,55)],163,17,null,.42),
 level('지붕 끝에 걸기','튀어나온 지붕 끝에 선을 걸고, 반대 끝을 낮은 턱에 놓아 보세요.',[147,362],[[308,288]],[rock(13,272,59,136),rock(13,247,164,38),rock(174,250,67,21),rock(13,409,214,60),rock(225,435,107,34)],169,18,null,.66),
 level('천장의 작은 틈','옆 입구만 막으면 위에서 들어와요. 천장 틈도 한붓으로 덮어 보세요.',[162,370],[[151,147],[307,319]],[rock(16,288,60,128),rock(16,261,124,29),rock(162,263,73,27),rock(16,415,306,54)],174,20,null,.85),
 level('양쪽 벌떼','지붕 위로 한 번에 이어 왼쪽과 오른쪽을 같이 막아 보세요.',[180,374],[[51,309],[309,309]],[rock(105,259,151,35),rock(35,419,291,54)],186,24,null,1)
].map((level,i)=>({...level,ink:referenceInk[i]*1.2}));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const length=(pts)=>pts.slice(1).reduce((t,p,i)=>t+Math.hypot(p.x-pts[i].x,p.y-pts[i].y),0);
// Convex silhouettes enclose the painted outer contour, including its dark rim.
const dogEars=[-1,1].map(s=>[[8,-16],[19,-30],[22,-35],[25,-35],[27,-32],[28,-17],[25,-7]].map(([x,y])=>({x:s*x,y})));
function earContact(x,y,r,out){
 if(Math.abs(x)<8-r||Math.abs(x)>29+r||y< -35-r||y> -7+r)return false;
 const poly=dogEars[x>=0?1:0],sign=x>=0?1:-1;
 let inside=true,best=Infinity,bx=0,by=0,bnx=0,bny=0;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],ex=b.x-a.x,ey=b.y-a.y,px=x-a.x,py=y-a.y;
  if((ex*py-ey*px)*sign<0)inside=false;
  const t=clamp((ex*px+ey*py)/(ex*ex+ey*ey),0,1),dx=px-ex*t,dy=py-ey*t,q=dx*dx+dy*dy;
  if(q<best){best=q;bx=dx;by=dy;bnx=sign*ey;bny=-sign*ex;}
 }
 const d=Math.sqrt(best);
 if(!inside&&d>=r)return false;
 if(out){
  const dir=inside?-1:1, den=Math.hypot(bnx,bny);
  out.nx=d>1e-6?dir*bx/d:bnx/den;out.ny=d>1e-6?dir*by/d:bny/den;
  out.d=r-dir*d;
 }
 return true;
}
export function hitsEar(x,y,dog,r=INK_R){return earContact(x-dog[0],y-dog[1],r);}
export function extend(pts,x,y,dog,land=[],remaining=Infinity){
 if(!Number.isFinite(x)||!Number.isFinite(y))return {bad:false,used:0};
 x=clamp(x,4,W-4);y=clamp(y,4,H-4);
 const last=pts.at(-1),dx=last?x-last.x:0,dy=last?y-last.y:0,dist=Math.hypot(dx,dy);
 if(last&&(dist<2||remaining<=1e-6))return {bad:false,used:0};
 const inside=(px,py)=>land.some(z=>px>z.x+2&&px<z.x+z.w-2&&py>z.y+2&&py<z.y+z.h-2);
 const hitsDog=(px,py)=>Math.hypot(px-dog[0],py-dog[1])<DOG_R+INK_R||hitsEar(px,py,dog,INK_R+.55);
 if(!last){
  if(hitsDog(x,y))return {bad:true,used:0};
  if(inside(x,y))return {bad:false,used:0};
  pts.push({x,y});return {bad:false,used:0};
 }
 const run=Math.min(dist,remaining),n=Math.ceil(run/3.8);
 let used=0;
 for(let i=1;i<=n;i++){
  const travel=i===n?run:run*i/n,t=travel/dist,px=last.x+dx*t,py=last.y+dy*t;
  if(hitsDog(px,py))return {bad:true,used};
  if(inside(px,py))break;
  pts.push({x:px,y:py});used=travel;
 }
 return {bad:false,used};
}
function body(pts){
 const x=pts.reduce((sum,p)=>sum+p.x,0)/pts.length,y=pts.reduce((sum,p)=>sum+p.y,0)/pts.length;
 const pts0=pts.map(p=>({x:p.x-x,y:p.y-y}));
 const inert=Math.max(120,pts0.reduce((sum,p)=>sum+p.x*p.x+p.y*p.y,0)/pts0.length);
 const bins=new Map(),sample=[];
 const id=(x,y)=>x+y*256;
 const seen=new Set();
 for(let i=0;i<pts0.length;i++){
  const p=pts0[i], key=Math.round(p.x*2)+Math.round(p.y*2)*2048;
  if(!seen.has(key)){seen.add(key);sample.push(i);}
  if(i===0)continue;
  const a=pts0[i-1],x0=Math.floor(Math.min(a.x,p.x)/12),x1=Math.floor(Math.max(a.x,p.x)/12);
  const y0=Math.floor(Math.min(a.y,p.y)/12),y1=Math.floor(Math.max(a.y,p.y)/12);
  for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
   const cell=id(xx,yy),items=bins.get(cell);
   if(items)items.push(i);else bins.set(cell,[i]);
  }
 }
 return {x,y,vx:0,vy:0,a:0,va:0,pts:pts0,world:pts.map(p=>({...p})),inert,rest:false,contacts:0,kick:0,bins,sample,c:1,s:0};
}
function updateWorld(b){
 const c=b.c=Math.cos(b.a),s=b.s=Math.sin(b.a);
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
  for(const i of b.sample){
   const p=b.world[i];
   for(const z of sim.solids){
    if(aabb(p.x,p.y,INK_R,z,hit)){
     if(hit.ny<-.4){lx=Math.min(lx,p.x);rx=Math.max(rx,p.x);}
     if(!best||hit.d>best.d)best={...hit,p};
    }
   }
   // The dog is a real obstruction to a falling line, but only a bee can sting.
   const dx=p.x-sim.level.dog[0],dy=p.y-sim.level.dog[1],d=Math.hypot(dx,dy),dep=DOG_R+INK_R-d;
   if(d>.001&&dep>0&&(!best||dep>best.d))best={p,nx:dx/d,ny:dy/d,d:dep};
   if(earContact(dx,dy,INK_R,hit)&&(!best||hit.d>best.d))best={...hit,p};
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
  if((!sim.level.pressure||Math.abs(b.vx)<5)&&++b.contacts>=4){b.rest=true;b.vx=b.vy=b.va=0;}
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
 for(const i of sim.shield.sample){const p=nodes[i];stamp(map,p.x,p.y,INK_R+BEE_R+1);}
 let front=0,back=0;
 const start=index(...sim.level.dog);dist[start]=0;queue[back++]=start;
 const visit=(n,d)=>{if(!map[n]&&dist[n]<0){dist[n]=d;queue[back++]=n;}};
 while(front<back){
  const p=queue[front++],x=p%CW,d=dist[p]+1;
  if(x>0)visit(p-1,d);if(x<CW-1)visit(p+1,d);
  if(p>=CW)visit(p-CW,d);if(p<NB-CW)visit(p+CW,d);
 }
}
// Index each rigid segment once in local space. Even a long scribble remains
// fully drawable: each bee tests only the segments beside it after rotation.
function nearest(x,y,body,r){
 const xw=x-body.x,yw=y-body.y,c=body.c,s=body.s,px=xw*c+yw*s,py=-xw*s+yw*c;
 const x0=Math.floor((px-r)/12),x1=Math.floor((px+r)/12),y0=Math.floor((py-r)/12),y1=Math.floor((py+r)/12);
 let d2=r*r,nx=0,ny=0;
 for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
  const items=body.bins.get(xx+yy*256);
  if(!items)continue;
  for(const i of items){
   const a=body.pts[i-1],b=body.pts[i],dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy;
   const t=den>0?clamp(((px-a.x)*dx+(py-a.y)*dy)/den,0,1):0;
   const ex=px-a.x-t*dx,ey=py-a.y-t*dy,q=ex*ex+ey*ey;
   if(q<d2){d2=q;nx=ex*c-ey*s;ny=ex*s+ey*c;}
  }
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
  const r=BEE_R+INK_R,hit=nearest(e.x,e.y,b,r);
  if(hit.d2<r*r){
   const d=Math.sqrt(hit.d2)||.001;
   const nx=d>.001?hit.nx/d:(Math.sign(oldX-e.x)||1),ny=d>.001?hit.ny/d:0;
   e.x+=nx*(r-d+.04);e.y+=ny*(r-d+.04);
   const k=e.vx*nx+e.vy*ny;
   if(k<0){
    e.vx-=nx*k*1.22;e.vy-=ny*k*1.22;b.kick=Math.max(b.kick,.3);
    if(sim.level.pressure){
     // The contact applies momentum at the struck point. Sum each direction
     // separately so a crowd on one side presses harder than scattered hits.
     const i=((Math.round(Math.atan2(ny,nx)*2/Math.PI)+4)%4);
     const p=sim.press[i],j=Math.min(1.5,-k/105);
     p.x-=nx*j;p.y-=ny*j;
     p.a-=(ny*(e.x-b.x)-nx*(e.y-b.y))*j;
     p.mass+=j;
    }else if(!b.rest){b.vx-=nx*2.2;b.vy-=ny*.8;b.va+=clamp((nx*(e.y-b.y)-ny*(e.x-b.x))*.00004,-.009,.009);}
   }
  }
 }
 if(Math.hypot(e.x-dx,e.y-dy)<DOG_R+BEE_R-2||earContact(e.x-dx,e.y-dy,BEE_R-1)){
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
 const sim={level,shield,seed,solids,time:0,spawned:0,bees:[],phase:'fly',hit:null,landMask,blocked:new Uint8Array(NB),dist:new Int16Array(NB),queue:new Int16Array(NB),nextGrid:0,press:Array.from({length:4},()=>({x:0,y:0,a:0,mass:0}))};
 grid(sim);return sim;
}
function swarmStep(sim,dt){
 const factor=sim.level.pressure;
 if(!factor)return;
 const b=sim.shield,decay=Math.exp(-dt*14);
 let x=0,y=0,a=0,max=0;
 for(const p of sim.press){
  const group=1+Math.min(1.5,p.mass*.14);
  x+=p.x*group;y+=p.y*group;a+=p.a*group;
  max=Math.max(max,p.mass);
  p.mass*=decay;p.x*=decay;p.y*=decay;p.a*=decay;
 }
 if(b.rest&&max*factor<2.8)return;
 if(b.rest){b.rest=false;b.contacts=0;}
 b.vx+=clamp(x*19*factor,-140,140)*dt;
 b.vy+=clamp(y*19*factor,-140,140)*dt;
 b.va+=clamp(a*19*factor/b.inert,-4,4)*dt;
}
export function tick(sim,dt=TICK){
 if(sim.phase!=='fly')return sim.phase;
 sim.time+=dt;rigidStep(sim,dt);
 if(sim.time>=sim.nextGrid){if(!sim.shield.rest||!sim.gridRest)grid(sim);sim.gridRest=sim.shield.rest;sim.nextGrid=sim.time+.093;}
 if(sim.spawned<sim.level.count&&sim.time>=.12+sim.spawned*.105)spawn(sim);
 for(const e of sim.bees){beeStep(sim,e,dt);if(sim.phase==='fail')return sim.phase;}
 swarmStep(sim,dt);
 if(sim.time>=ROUND)sim.phase='win';
 return sim.phase;
}
export function normalize(pointPairs,dog,land=[],budget=Infinity){
 const points=[];let remaining=budget;
 for(const [x,y] of pointPairs)remaining-=extend(points,x,y,dog,land,remaining).used;
 return points;
}
