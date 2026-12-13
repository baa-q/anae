// World coordinates: d increases along the road. Units in a column share x.
export const UNIT_RADIUS=.26, UNIT_DEPTH=.30;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const EPS=1e-8;
export function formSquad(count){
 const cols=Math.min(count,8,Math.max(2,Math.ceil(Math.sqrt(count)*1.12)));
 const step=cols>5?.56:.63;
 const rearStep=Math.min(.48,5.75/Math.max(1,Math.ceil(count/Math.max(1,cols))-1));
 return Array.from({length:cols},(_,id)=>({
  id,offset:(id-(cols-1)/2)*step,
  units:Array.from({length:Math.floor((count-1-id)/cols)+1},(_,rank)=>({rank,z:1.2+rank*rearStep}))
 }));
}
export function squadCenter(squad, x){
 const max=squad.length?Math.max(Math.abs(squad[0].offset),Math.abs(squad.at(-1).offset)):0;
 return clamp(x,-4.12+max,4.12-max);
}
export const squadSize=squad=>squad.reduce((sum,c)=>sum+c.units.length,0);
export function volley(squad,center,progress,weapon,pace,distance=76){
 return squad.flatMap(c=>c.units.map(u=>{
  const startZ=u.z-.22;
  return {x:center+c.offset,d:progress-startZ,speed:weapon.speed,
   range:(distance+startZ)/(1-pace/weapon.speed),power:weapon.power,kind:weapon.kind};
 }));
}
export function clipInterval(from,to,lo,hi){
 const delta=to-from;
 if(Math.abs(delta)<EPS)return from>=lo&&from<=hi?[0,1]:null;
 const a=(lo-from)/delta,b=(hi-from)/delta,enter=Math.max(0,Math.min(a,b)),exit=Math.min(1,Math.max(a,b));
 return enter<=exit+EPS?[enter,exit]:null;
}
export function bodyTime(x0,x1,d0,d1,target){
 const xi=clipInterval(x0,x1,target.x-target.radius-UNIT_RADIUS,target.x+target.radius+UNIT_RADIUS);
 const di=clipInterval(d0,d1,target.d-target.depth-UNIT_DEPTH,target.d+target.depth+UNIT_DEPTH);
 if(!xi||!di)return null;
 const t=Math.max(xi[0],di[0]);
 return t<=Math.min(xi[1],di[1])+EPS?t:null;
}
// Each hit lane indexes spatial candidates once. Render caps do not affect it.
function hitIndex(targets){
 const index=new Map(), key=x=>Math.floor(x*4);
 for(const target of targets){
  for(let k=key(target.x-target.radius);k<=key(target.x+target.radius);k++){
   if(!index.has(k))index.set(k,[]);
   index.get(k).push(target);
  }
 }
 for(const list of index.values())list.sort((a,b)=>a.d-a.depth-b.d+b.depth);
 return x=>index.get(key(x))??[];
}
const order=(a,b)=>a.t-b.t||a.kind-b.kind;
export function resolveTraffic({shots,targets,squad,x0,x1,d0,d1,dt,hitDepth=Infinity,alive,onHit,onLoss}){
 const index=hitIndex(targets);
 const events=[];
 const travels=[];
 function nextHit(shot,candidates,time=0){
  const origin=shot.d,step=shot.speed*dt;
  if(step<=0)return null;
  const start=origin+step*time,end=origin+Math.min(shot.range,step);
  if(start>end+EPS)return null;
  // Broad-phase skips targets well behind a round; maximum current depth is .58.
  let lo=0,hi=candidates.length;
  while(lo<hi){const mid=(lo+hi)>>1,c=candidates[mid];if(c.d-c.depth<start-2)lo=mid+1;else hi=mid;}
  for(let i=lo;i<candidates.length;i++){
   const c=candidates[i],front=c.d-c.depth;
   if(front>end+EPS)break;
   if(c.d+c.depth<start-EPS||Math.abs(c.x-shot.x)>c.radius+EPS||!alive(c))continue;
   // A target entering the engagement band partway through this tick is
   // hittable only from that instant, and only if the round has not passed it.
   let d=Math.max(start,front);
   if(c.d>d0+hitDepth+EPS){
    const progress=d1-d0;
    if(progress<=EPS||c.d>d1+hitDepth+EPS)continue;
    d=Math.max(d,origin+step*(c.d-hitDepth-d0)/progress);
   }
   if(d>end+EPS||d>c.d+c.depth+EPS)continue;
   return {t:(d-origin)/step,d,kind:0,shot,c,candidates};
  }
  return null;
 }
 for(const shot of shots){
  const event=nextHit(shot,index(shot.x));
  if(event)events.push(event);
  travels.push([shot,Math.min(shot.range,shot.speed*dt)]);
 }
 if(squad.length){
  const nearby=targets.filter(c=>c.d+c.depth+UNIT_DEPTH>=d0-7.2&&c.d-c.depth-UNIT_DEPTH<=d1-1.2);
  for(const col of squad){
   if(!col.units.length)continue;
   const a=x0+col.offset,b=x1+col.offset;
   for(const c of nearby){
    if(c.x+c.radius+UNIT_RADIUS<Math.min(a,b)||c.x-c.radius-UNIT_RADIUS>Math.max(a,b))continue;
    let earliest=null;
    for(const u of col.units){
     const t=bodyTime(a,b,d0-u.z,d1-u.z,c);
     if(t!==null&&(earliest===null||t<earliest))earliest=t;
    }
    if(earliest!==null)events.push({t:earliest,kind:1,col,c});
   }
  }
 }
 events.sort(order);
 for(let j=0;j<events.length;j++){
  const e=events[j];
  if(e.kind===0){
   if(alive(e.c)){
    e.shot.spent=true;
    onHit(e.shot,e.c,e.d);
   }else{
    // An earlier shot may have already broken this target; continue through it.
    const next=nextHit(e.shot,e.candidates,e.t);
    if(next){let a=j+1,b=events.length;while(a<b){const m=(a+b)>>1;if(order(events[m],next)<=0)a=m+1;else b=m;}events.splice(a,0,next);}
   }
  }else if(e.col.units.length&&alive(e.c)){
   const count=e.col.units.length;
   e.col.units.length=0;
   onLoss(e.col,count,e.c,e.t);
  }
 }
 for(const [shot,distance] of travels){if(!shot.spent){shot.d+=distance;shot.range-=distance;}}
 return shots.filter(s=>!s.spent&&s.range>1e-6);
}
