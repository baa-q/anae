export const FORT={x:0,z:2};
export const LIMIT={x:8.6,z0:-12,z1:6.2};
export const paths=[
 [[-9.6,-7.7],[-6.4,-6.8],[-3.4,-4.8],[-1.4,-2.8],[-.65,-.65],[0,1.4]],
 [[.1,-13.1],[.65,-10.2],[-.55,-7.4],[.5,-4.5],[.4,-2.55],[0,1.4]],
 [[9.5,-6.8],[6.8,-6.6],[4,-5],[2.45,-3.5],[1.25,-1.8],[0,1.4]]
];
export const pads=[
 {id:'archers',label:'궁수',x:-2.9,z:2.6,cost:[6,12,20],icon:'🏹'},
 {id:'tower',label:'초소',x:2.9,z:2.55,cost:[10,17],icon:'🏰'},
 {id:'gate',label:'성문',x:.0,z:4.95,cost:[8,14],icon:'🛡'}
];
const waves=[
 [[0,1],[.95,1],[1.25,0],[2.45,2],[2.9,0],[3.5,1],[4.25,2],[4.7,0],[5.2,2],[5.8,1]],
 [[0,0],[.25,2],[.75,1,1],[1,0],[1.7,2],[2.5,0,1],[2.9,1],[3.25,2],[3.95,2,1],[4.45,0],[4.8,1,1],[5.35,2],[5.75,0],[6.1,1],[6.55,2]],
 [[0,0],[.2,2],[.55,1,1],[.85,0,1],[1.05,2],[1.7,1],[2.3,2,1],[2.8,0],[3.15,1],[3.55,2],[3.8,1,2],[4.42,0,1],[5.05,2],[5.3,1],[5.8,0],[6.2,0],[6.6,2,1],[7,1]]
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clip=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const fields=paths.map(path=>{
 let d=0;return path.map(([x,z],i)=>({x,z,d:i?d+=Math.hypot(x-path[i-1][0],z-path[i-1][1]):0}));
});
export function along(lane,progress){
 const pts=fields[lane],len=pts.at(-1).d;progress=clip(progress,0,len);
 const i=pts.findIndex(p=>p.d>=progress&&p.d>0),a=pts[i-1],b=pts[i],u=(progress-a.d)/(b.d-a.d);
 return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,len,angle:Math.atan2(b.x-a.x,b.z-a.z)};
}
export function fresh(){
 return {status:'ready',wave:0,clock:0,spawnAt:0,hold:1.15,life:24,maxLife:24,wallet:0,
  level:{archers:0,tower:0,gate:0},hero:{x:0,z:.15,angle:Math.PI,cd:0},
  foes:[],coins:[],shots:[],fx:[],paidAt:{},locks:{},sequence:0,allyNext:[],total:0};
}
export function play(s){if(s.status==='ready')s.status='playing';}
export function spawn(s,lane,kind=0){
 const start=along(lane,0),hp=[2,5,13][kind];
 s.foes.push({...start,id:++s.sequence,lane,kind,hp,max:hp,progress:0,hit:0});
}
export function drop(s,x,z,n){
 for(let i=0;i<n;i++){const id=++s.sequence,a=id*2.399;
  s.coins.push({id,x:clip(x+Math.cos(a)*.17*i,-8.5,8.5),z:clip(z+Math.sin(a)*.17*i,-11.9,6),age:0});
 }
}
function cue(s,type,x,z){if(s.fx.length<42)s.fx.push({id:++s.sequence,type,x,z,age:0});}
function shoot(s,x,z,range,power,source){
 let near=null,score=Infinity;
 for(const f of s.foes){
  if(f.hp<=0)continue;
  const d=distance({x,z},f);
  // Enemies start beyond the camera-facing ends. Don't hit them before entry.
  if(f.progress<1.1||f.x<-8.55||f.x>8.55||f.z<-12||d>range)continue;
  const rank=d-f.progress*.055;if(rank<score){near=f;score=rank;}
 }
 if(!near)return false;
 if(s.shots.length<52)s.shots.push({id:++s.sequence,x,z,fromX:x,fromZ:z,to:near,power,source,life:clip(distance({x,z},near)/14,.095,.33),age:0});
 if(source==='hero')s.hero.angle=Math.atan2(near.x-x,near.z-z);
 return true;
}
export function blocked(x,z){
 const side=Math.abs(Math.abs(x)-3.6)<.24&&z>.03&&z<6.24;
 const front=Math.abs(z-.27)<.23&&Math.abs(x)>1.12&&Math.abs(x)<3.83;
 const back=Math.abs(z-6)<.23&&Math.abs(x)<3.83;
 const lodge=Math.abs(x)<.85&&Math.abs(z-3.33)<.71;
 return side||front||back||lodge;
}
export function step(s,dt,input={x:0,z:0}){
 if(s.status!=='playing')return;
 dt=clip(dt,0,.052);s.clock+=dt;
 const h=s.hero,l=Math.hypot(input.x,input.z);
 if(l>.06){
  const mx=input.x/Math.max(1,l),mz=input.z/Math.max(1,l);
  h.angle=Math.atan2(mx,mz);
  const x=clip(h.x+mx*4.6*dt,-LIMIT.x,LIMIT.x),z=clip(h.z+mz*4.6*dt,LIMIT.z0,LIMIT.z1);
  if(!blocked(x,h.z))h.x=x;if(!blocked(h.x,z))h.z=z;
 }
 if(s.hold>0)s.hold=Math.max(0,s.hold-dt);
 else{
  const line=waves[s.wave-1];
  while(line&&s.spawnAt<line.length&&line[s.spawnAt][0]<=s.clock){const [,lane,kind]=line[s.spawnAt++];spawn(s,lane,kind||0);}
 }
 for(const f of s.foes){
  f.hit=Math.max(0,f.hit-dt);if(f.hp<=0)continue;
  f.progress+=[1.86,1.28,.94][f.kind]*dt;
  const pt=along(f.lane,f.progress);Object.assign(f,pt);
  if(f.progress>=pt.len){f.hp=-1;s.life=Math.max(0,s.life-[2,4,9][f.kind]);cue(s,'damage',FORT.x,FORT.z);}
 }
 h.cd-=dt;if(h.cd<=0&&shoot(s,h.x,h.z,4.7,1,'hero'))h.cd=.37;
 const n=s.level.archers+s.level.tower;
 for(let i=0;i<n;i++){
  const a=ally(s,i);s.allyNext[i]=(s.allyNext[i]??i*.12)-dt;
  if(s.allyNext[i]<=0&&shoot(s,a.x,a.z,a.tower?7.1:5.2,a.tower?2:1,a.tower?'tower':'ally'))s.allyNext[i]=a.tower?.62:.55;
 }
 for(const a of s.shots){
  a.age+=dt;if(a.age<a.life)continue;
  const f=a.to;if(f.hp>0){
   f.hp=Math.max(0,f.hp-a.power);f.hit=.17;cue(s,'hit',f.x,f.z);
   if(!f.hp){drop(s,f.x,f.z,[2,4,9][f.kind]);s.total++;}
  }
 }
 s.shots=s.shots.filter(a=>a.age<a.life);
 s.foes=s.foes.filter(f=>f.hp>0);
 for(const c of s.coins){
  c.age+=dt;
  if(distance(h,c)<.88){c.taken=true;s.wallet++;cue(s,'coin',c.x,c.z);}
 }
 s.coins=s.coins.filter(c=>!c.taken);
 for(const p of pads){
  const out=distance(h,p)>1;
  if(out){s.locks[p.id]=false;continue;}
  if(s.locks[p.id])continue;
  const i=s.level[p.id],cost=p.cost[i]; if(cost==null||s.wallet<cost)continue;
  s.wallet-=cost;s.level[p.id]++;s.locks[p.id]=true;s.paidAt[p.id]=s.clock;
  if(p.id==='gate'){s.maxLife+=5;s.life=Math.min(s.maxLife,s.life+10);}
  cue(s,'buy',p.x,p.z);
 }
 for(const e of s.fx)e.age+=dt;
 s.fx=s.fx.filter(e=>e.age<.6);
 if(s.life===0){s.status='lost';return;}
 const current=waves[s.wave-1];
 if(!s.wave){if(!s.hold){s.wave=1;s.clock=0;s.spawnAt=0;}return;}
 if(!s.hold&&s.spawnAt>=current.length&&!s.foes.length){
  if(s.wave===waves.length){s.status='won';return;}
  s.wave++;s.clock=0;s.hold=3.1;s.spawnAt=0;
 }
}
export function ally(s,i){
 if(i<s.level.archers){
  const a=[[-1.7,.1],[1.65,.1],[-1.65,-1.2]][i];
  return {x:a[0],z:a[1],tower:false};
 }
 const a=[[2.1,1.05],[-2.1,1.05]][i-s.level.archers];
 return {x:a[0],z:a[1],tower:true};
}
