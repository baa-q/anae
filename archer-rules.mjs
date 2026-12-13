export const FORT={x:0,z:2};
export const LIMIT={x:8.6,z0:-12,z1:7.7};
export const paths=[
 [[-9.6,-7.7],[-6.4,-6.8],[-3.4,-4.8],[-1.4,-2.8],[-.65,-.65],[0,1.4]],
 [[.1,-13.1],[.65,-10.2],[-.55,-7.4],[.5,-4.5],[.4,-2.55],[0,1.4]],
 [[9.5,-6.8],[6.8,-6.6],[4,-5],[2.45,-3.5],[1.25,-1.8],[0,1.4]]
];
export const pads=[
 {id:'archers',label:'궁수',x:-2.55,z:2.37,cost:[6,12,20],icon:'🏹'},
 {id:'tower',label:'초소',x:2.15,z:2.96,cost:[10,17],icon:'🏰'},
 {id:'gate',label:'성문',x:0,z:3.65,cost:[8,14],icon:'🛡'},
 {id:'west',label:'왼쪽 길목',x:-5.1,z:-4.25,towerX:-5.62,towerZ:-3.28,cost:[8,16,27],icon:'🏹',road:true,lane:0},
 {id:'north',label:'가운데 길목',x:-2.05,z:-8.45,towerX:-2.92,towerZ:-8.8,cost:[8,16,27],icon:'🏹',road:true,lane:1},
 {id:'east',label:'오른쪽 길목',x:5.65,z:-3.75,towerX:6.3,towerZ:-2.9,cost:[8,16,27],icon:'🏹',road:true,lane:2}
];
const roadPads=pads.filter(p=>p.road);
const roadIndex=Object.fromEntries(roadPads.map(p=>[p.id,p]));
// Encounters favor a different approach over time; the 1st one is generous about
// position/timing so the player can earn the first 8 coins before wave 3.
// Each digit is a lane; a/b/c = armored on left/center/right; A/B/C = captain.
const waves=[
 ['1 1 1 0 2 1 0 2 1 0 2 1',21.8],
 ['0 02 0 b 2 a 0 21 0 2 c 0 1',26.6],
 ['2 12 c 2 0 b 2 02 a 21 2 c 1 2',28.2],
 ['b 102 02 b12 12 a0 012 c01 b2 10 B02 01 20 12',28.6],
 ['a2 c10 012 a1 102 b02 02 a21 10 A12 20 c10 012 10 012',29.5],
 ['c01 a2 012 b02 210 02 c01 102 012 c02 C01 120 a12 201 012 210',30.2],
 ['a122 b02 c010 012 b01 012 a122 c01 1020 A12 c02 B022 120 C01 a122 b02 c010 012',31.6]
];
export const WAVE_COUNT=waves.length;
const plans=waves.map(([pattern,lastAt])=>{
 const groups=pattern.split(' ');
 return groups.flatMap((group,i)=>[...group].map((char,j)=>{
  const n=Number(char),kind=Number.isInteger(n)?0:char===char.toUpperCase()?2:1;
  const lane=!kind?n:char.toLowerCase().charCodeAt(0)-97;
  return [i===groups.length-1?lastAt+j*.25:i*lastAt/(groups.length-1)+j*.25,lane,kind];
 }));
});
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
 return {status:'ready',wave:0,clock:0,elapsed:0,spawnAt:0,hold:1.15,life:24,maxLife:24,wallet:0,
  level:Object.fromEntries(pads.map(p=>[p.id,0])),lossReason:null,hero:{x:0,z:.15,angle:Math.PI,cd:0,hp:4,maxHp:4,hurt:0,hitCount:0},
  foes:[],coins:[],shots:[],fx:[],paidAt:{},locks:{},sequence:0,allyNext:[],roadNext:{},total:0};
}
export function play(s){if(s.status==='ready')s.status='playing';}
export function spawn(s,lane,kind=0){
 const start=along(lane,0),hp=[2,5,13][kind]+Math.max(0,s.wave-3)*[.5,.75,1.25][kind];
 s.foes.push({...start,id:++s.sequence,lane,kind,hp,max:hp,progress:0,hit:0});
}
export function drop(s,x,z,n){
 for(let i=0;i<n;i++){const id=++s.sequence,a=id*2.399;
  const px=clip(x+Math.cos(a)*.17*i,-8.5,8.5),pz=clip(z+Math.sin(a)*.17*i,-11.9,7.55);
  // Old piles don't expire; if there are already many loose coins, combine with
  // the nearest visible piece so late waves cannot grow the render pool without bound.
  if(s.coins.length>=120){
   const p={x:px,z:pz},stack=s.coins.reduce((best,c)=>distance(c,p)<distance(best,p)?c:best);
   stack.value=(stack.value??1)+1;
  }else s.coins.push({id,x:px,z:pz,age:0,value:1,flying:false,y:0});
 }
}
function cue(s,type,x,z){if(s.fx.length<42)s.fx.push({id:++s.sequence,type,x,z,age:0});}
const SHOT_CAP=52;
function shootRoad(s,tower,range){
 const {x,z,lane,grade,id:towerId}=tower;
 if(s.shots.length+grade>SHOT_CAP)return false;
 const fwd={x,z};
 const candidates=s.foes.filter(f=>f.hp>0&&f.lane===lane&&f.progress>=1.1&&Math.abs(f.x)<=8.55&&f.z>=-12&&distance(fwd,f)<=range);
 candidates.sort((a,b)=>(distance(fwd,a)-a.progress*.055)-(distance(fwd,b)-b.progress*.055));
 if(!candidates.length)return false;
 for(let burstIndex=0;burstIndex<grade;burstIndex++){
  const to=candidates[burstIndex%candidates.length];
  const d=distance(fwd,to)||1;
  const spread=(burstIndex-(grade-1)/2)*.11;
  const fromX=x+(to.z-z)/d*spread,fromZ=z-(to.x-x)/d*spread;
  s.shots.push({id:++s.sequence,x:fromX,z:fromZ,fromX,fromZ,to,power:1,source:'road',towerId,burstIndex,burstCount:grade,spread,life:clip(d/14,.095,.33),age:0});
 }
 return true;
}
function shoot(s,x,z,range,power,source,lane=-1){
 let near=null,score=Infinity;
 for(const f of s.foes){
  if(f.hp<=0||(lane>=0&&f.lane!==lane))continue;
  const d=distance({x,z},f);
  // Enemies start beyond the camera-facing ends. Don't hit them before entry.
  if(f.progress<1.1||f.x<-8.55||f.x>8.55||f.z<-12||d>range)continue;
  const rank=d-f.progress*.055;if(rank<score){near=f;score=rank;}
 }
 if(!near||s.shots.length>=SHOT_CAP)return false;
 s.shots.push({id:++s.sequence,x,z,fromX:x,fromZ:z,to:near,power,source,life:clip(distance({x,z},near)/14,.095,.33),age:0});
 if(source==='hero')s.hero.angle=Math.atan2(near.x-x,near.z-z);
 return true;
}
export function blocked(x,z,s){
 const side=Math.abs(Math.abs(x)-4.6)<.24&&z>.03&&z<7.74;
 const front=Math.abs(z-.27)<.23&&Math.abs(x)>1.12&&Math.abs(x)<4.83;
 const back=Math.abs(z-7.5)<.23&&Math.abs(x)<4.83;
 const lodge=Math.abs(x+.78)<.85&&Math.abs(z-6.19)<.71;
 return side||front||back||lodge||(s&&roadPads.some(p=>(s.level[p.id]??0)>0&&Math.hypot(x-p.towerX,z-p.towerZ)<.48))||false;
}
export function step(s,dt,input={x:0,z:0}){
 if(s.status!=='playing')return;
 dt=clip(dt,0,.052);s.elapsed+=dt;
 const h=s.hero,l=Math.hypot(input.x,input.z);h.hurt=Math.max(0,h.hurt-dt);
 if(l>.06){
  const mx=input.x/Math.max(1,l),mz=input.z/Math.max(1,l);
  h.angle=Math.atan2(mx,mz);
  const x=clip(h.x+mx*4.6*dt,-LIMIT.x,LIMIT.x),z=clip(h.z+mz*4.6*dt,LIMIT.z0,LIMIT.z1);
  if(!blocked(x,h.z,s))h.x=x;if(!blocked(h.x,z,s))h.z=z;
 }
 if(s.hold>0)s.hold=Math.max(0,s.hold-dt);
 else{
  s.clock+=dt;
  const line=plans[s.wave-1];
  while(line&&s.spawnAt<line.length&&line[s.spawnAt][0]<=s.clock){const [,lane,kind]=line[s.spawnAt++];spawn(s,lane,kind||0);}
 }
 let contact=null;
 for(const f of s.foes){
  f.hit=Math.max(0,f.hit-dt);if(f.hp<=0)continue;
  f.progress+=[1.86,1.28,.94][f.kind]*dt;
  const pt=along(f.lane,f.progress);Object.assign(f,pt);
  if(f.progress>=pt.len){f.hp=-1;s.life=Math.max(0,s.life-[2,4,9][f.kind]);cue(s,'damage',FORT.x,FORT.z);continue;}
  const gap=distance(h,f);
  if(gap>.87)f.contact=false;
  else if(gap < [ .43,.51,.64 ][f.kind]&&!f.contact){
   f.contact=true;if(!contact&&h.hurt===0)contact=f;
  }
 }
 if(contact){
  h.hp--;h.hitCount++;h.hurt=1.12;cue(s,'heroHit',h.x,h.z);
  const dx=h.x-contact.x,dz=h.z-contact.z,d=Math.hypot(dx,dz),vx=d>.001?dx/d:Math.cos(contact.angle),vz=d>.001?dz/d:-Math.sin(contact.angle);
  for(let n=0;n<6;n++){
   const x=clip(h.x+vx*.12,-LIMIT.x,LIMIT.x),z=clip(h.z+vz*.12,LIMIT.z0,LIMIT.z1);
   if(!blocked(x,h.z,s))h.x=x;if(!blocked(h.x,z,s))h.z=z;
  }
 }
 if(h.hp<=0||s.life===0){s.lossReason=h.hp<=0?'hero':'gate';s.status='lost';return;}
 h.cd-=dt;if(h.cd<=0&&shoot(s,h.x,h.z,4.7,1,'hero'))h.cd=.37;
 const n=s.level.archers+s.level.tower;
 for(let i=0;i<n;i++){
  const a=ally(s,i);s.allyNext[i]=(s.allyNext[i]??i*.12)-dt;
  if(s.allyNext[i]<=0&&shoot(s,a.x,a.z,a.tower?7.1:5.2,a.tower?2:1,a.tower?'tower':'ally'))s.allyNext[i]=a.tower?.62:.55;
 }
 for(const p of roadPads){
  const a=roadTower(s,p.id);if(!a)continue;
  const i=a.grade-1;
  s.roadNext[p.id]=Math.max(0,(s.roadNext[p.id]??0)-dt);
  if(s.roadNext[p.id]===0&&shootRoad(s,a,[4.4,5.1,5.8][i]))s.roadNext[p.id]=[.82,.66,.47][i];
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
  if(!c.flying){
   if(c.age<.045||distance(h,c)>1.28||blocked((h.x+c.x)*.5,(h.z+c.z)*.5,s))continue;
   c.flying=true;c.air=0;
  }
  c.air+=dt;
  const gap=distance(h,c),speed=5.5+c.air*22,advance=Math.min(1,speed*dt/Math.max(.001,gap));
  c.x+=(h.x-c.x)*advance;c.z+=(h.z-c.z)*advance;
  // It rises immediately, then converges toward the pouch while following the player.
  const u=clip(c.air/.24,0,1);
  c.y=.12*u+.77*Math.sin(Math.PI*u);
  if(c.air>=.19&&distance(h,c)<.13){c.taken=true;s.wallet+=c.value??1;cue(s,'coin',h.x,h.z);}
 }
 s.coins=s.coins.filter(c=>!c.taken);
 for(const p of pads){
  const out=distance(h,p)>1;
  if(out){s.locks[p.id]=false;continue;}
  if(s.locks[p.id])continue;
  const i=s.level[p.id]??0,cost=p.cost[i]; if(cost==null||s.wallet<cost)continue;
  // A tower cannot appear on top of the hero if they enter its pad from behind.
  if(p.road&&!i&&Math.hypot(h.x-p.towerX,h.z-p.towerZ)<.50)continue;
  s.wallet-=cost;s.level[p.id]=i+1;s.locks[p.id]=true;s.paidAt[p.id]=s.elapsed;
  if(p.id==='gate'){s.maxLife+=5;s.life=Math.min(s.maxLife,s.life+10);}
  cue(s,'buy',p.x,p.z);
 }
 for(const e of s.fx)e.age+=dt;
 s.fx=s.fx.filter(e=>e.age<.6);
 const current=plans[s.wave-1];
 if(!s.wave){if(!s.hold){s.wave=1;s.clock=0;s.spawnAt=0;}return;}
 if(!s.hold&&s.spawnAt>=current.length&&!s.foes.length){
  if(s.wave===WAVE_COUNT){s.status='won';return;}
  s.wave++;s.clock=0;s.hold=4.2;s.spawnAt=0;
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
export function roadTower(s,id){
 const p=roadIndex[id],grade=s.level[id]??0;
 return p&&grade?{x:p.towerX,z:p.towerZ,grade,tower:true,lane:p.lane,id}:null;
}
