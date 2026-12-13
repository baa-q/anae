/* Geometry is shared by the renderer and the fixed 120 Hz simulation. */
export const WIDTH=360, HEIGHT=480, STEP=1/120;
const seg=(x1,y1,x2,y2)=>({x1,y1,x2,y2});
const chain=(...points)=>points.slice(1).map((p,i)=>seg(...points[i],...p));
export function railCurve(points){
 const join=p=>p.map(v=>Number(v.toFixed(3))).join(' ');
 const nodes=[points[0]];
 let svg='M'+join(points[0]);
 for(let i=1;i<points.length-1;i++){
  const a=points[i-1],b=points[i],c=points[i+1];
  const toward=(target)=>{
   const len=Math.hypot(target[0]-b[0],target[1]-b[1]),f=Math.min(.44,22/len);
   return b.map((coord,k)=>coord+(target[k]-coord)*f);
  };
  const from=toward(a),to=toward(c);
  nodes.push(from);svg+=' L'+join(from)+' Q'+join(b)+' '+join(to);
  for(let j=1;j<=7;j++){
   const t=j/7,u=1-t;
   nodes.push(b.map((v,k)=>u*u*from[k]+2*u*t*v+t*t*to[k]));
  }
 }
 nodes.push(points.at(-1));svg+=' L'+join(points.at(-1));
 return {svg,segments:chain(...nodes)};
}
const pin=(id,label,kind,x1,y1,x2,y2,groups=null)=>({id,label,kind,...seg(x1,y1,x2,y2),groups});
const pot={x:221,y:382,w:52,h:32,cx:247};
const jarWalls=[seg(219,362,221,417),seg(274,349,274,417),seg(221,418,274,418)];
const cup=(l,r,top,bottom)=>[seg(l,top,l,bottom),seg(r,top,r,bottom)];
const src=(id,kind,count,x,y,cols,spacing=10)=>({id,kind,count,x,y,cols,spacing});
const level=(name,theme,lead,pins,sources,paths,extras={})=>{
 const rails=paths.map(railCurve),staticPaths=rails.flatMap(rail=>rail.segments);
 const deckRail=extras.deckPoints?railCurve(extras.deckPoints):null;
 // Match the real mouth below the chute on the jump stage: the generic upper
 // right jar guide would overlap its chute and trap a coin on an invisible ledge.
 const mouth=extras.rightJarLip?jarWalls.map((edge,i)=>i===1?{...edge,y1:extras.rightJarLip}:edge):jarWalls;
 return {name,theme,lead,pins,sources,paths,rails,goal:pot,jarWalls:mouth,geometry:[...staticPaths,...mouth],
  bridgePivot:deckRail?.segments.find(g=>g.x2>=172),
  coins:sources.reduce((n,p)=>n+(p.kind==='gold'?p.count:0),0),...extras,...(deckRail?{deckRail,deck:deckRail.segments}:{})};
};
export const levels=[
 level('초승달 미끄럼틀','snow','한 개의 핀, 길게 휘어진 통',[
  pin('gold','금화 핀','gold',55,121,119,121,['gold'])],
  [src('gold','gold',12,64,110,6)],
  [
   [[55,56],[55,140],[68,195],[92,243],[126,284],[166,314],[212,337],[243,358]],
   [[119,56],[119,141],[133,181],[153,210],[182,237],[220,251],[261,262],[282,287],[286,321],[274,350]],
   [[55,56],[73,48],[103,48],[119,56]]
  ],{hint:'파란 고리 하나를 뽑고, 금화가 초승달을 굴러 내려오는 걸 보세요.'}),
 level('벽난로의 온도','hearth','물로 불을 식힌 뒤 돌아 내려가요',[
  pin('gold','금화 핀','gold',244,112,304,112,['gold']),
  pin('water','물방울 핀','water',133,113,191,113,['water'])],
  [src('gold','gold',15,251,101,5),src('water','water',12,140,103,5,9)],
  [
   [[244,52],[244,121]], [[304,52],[304,124],[302,142],[264,158],[214,181],[166,201],[121,224]],
   [[191,59],[191,117]], [[133,59],[133,119]], [[244,52],[275,44],[304,52]],
   [[96,200],[96,237],[116,251],[159,277],[196,306],[230,346],[244,361]],
   [[167,251],[214,266],[254,284],[274,309],[274,350]]
  ],{heat:{x:128,y:171,w:66,h:58},hint:'물부터 풀어 불을 끄세요. 오른쪽 금화는 불이 꺼진 뒤에 풀어요.'}),
 level('온실의 접이 다리','garden','접힌 다리가 펴지면 위쪽 길로',[
  pin('gold','금화 핀','gold',55,118,115,118,['gold']),
  pin('route','접이 다리 핀','route',154,96,214,96)],
  [src('gold','gold',18,63,106,5)],
  [
   [[55,46],[55,151],[78,181],[107,199],[133,227],[148,269],[148,306]],
   [[115,46],[115,122],[142,140],[180,150],[217,179],[249,205],[276,254],[284,296],[274,350]],
   [[55,46],[85,37],[115,46]]
  ],{heat:{x:118,y:230,w:69,h:80},deckPoints:[[66,161],[98,174],[135,190],[171,210],[206,236],[237,268],[250,305],[249,357]],hint:'다리 고정핀부터 빼고 다리가 다 펴지면 금화를 보내세요. 접혀 있으면 금화가 아래 불 쪽으로 가요.'}),
 level('저울이 여는 통','workshop','금화의 무게가 걸쇠를 누르기 전에 저울을 움직여요',[
  pin('gold','금화 핀','gold',61,118,127,118,['gold']),
  pin('weight','저울추 핀','weight',226,111,298,111,['weight'])],
  [src('gold','gold',16,69,107,5),src('weight','weight',1,255,93,1)],
  [
   [[61,53],[61,148],[78,173],[93,208],[104,240]],
   [[127,53],[127,130],[145,150],[154,179],[153,224],[146,245]],
   [[98,246],[106,267],[140,289],[174,311],[217,345],[245,366]],
   [[171,254],[222,280],[258,307],[274,350]],
   [[226,55],[226,132],[233,168]], [[298,55],[298,131],[279,170]]
  ],{scale:{x:229,y:172,w:57,h:33},lock:seg(101,242,152,242),gateLoad:{limit:3,draw:.5},hint:'금화가 받침에 먼저 쌓이면 저울추로도 무거운 걸쇠를 못 당겨요. 추를 먼저 보내고 걸쇠가 빠진 다음 금화를 보내세요.'}),
 level('새벽의 쌍둥이 물길','dawn','물이 마르기 전에 왼쪽 금화를 불길 너머로 보내요',[
  pin('gold','왼쪽 금화 핀','gold',41,111,103,111,['gold']),
  pin('right','오른쪽 금화 핀','gold',268,98,324,98,['right']),
  pin('water','물방울 핀','water',137,110,197,110,['water']),
  pin('exit','보물병 출구 핀','exit',220,349,275,349,['gold','right'])],
  [src('gold','gold',12,50,100,5),src('right','gold',12,275,87,5),src('water','water',12,144,100,5,9)],
  [
   [[41,43],[41,130],[56,164],[86,190],[123,209],[153,230],[190,248],[216,282],[219,360]],
   [[103,43],[103,120],[111,143],[131,155]],
   [[137,58],[137,118]], [[197,58],[197,113]],
   [[268,45],[268,115],[249,148],[220,185],[212,209],[220,235],[243,258]],
   [[324,45],[324,112],[306,151],[283,192],[270,226],[273,267],[274,349]]
  ],{heat:{x:129,y:171,w:63,h:67},fireCycle:{max:8,threshold:3,evaporation:.91},hint:'물이 불을 끄면 파란 물기 막대가 줄기 시작해요. 물기가 마르기 전에 왼쪽 금화를 보내세요. 오른쪽 금화는 불길을 지나지 않아요.'}),
 level('낙하 통의 공중 점프','dawn','아래쪽부터 핀을 빼서 금화가 틈을 뛰어넘게 해요',[
  pin('gold','위쪽 금화 핀','gold',65,91,117,91,['gold']),
  pin('middle','중간 걸림 핀','exit',65,128,204,228,['gold']),
  pin('bottom','아래쪽 걸림 핀','exit',65,201,205,304,['gold'])
 ],[src('gold','gold',8,101,79,2,9)],[
  [[65,40],[65,220],[67,226],[84,267],[146,296],[183,310]],
  [[117,40],[117,101]],
  [[65,40],[87,35],[117,40]],
  [[207,340],[244,362]],
  [[300,280],[293,310],[288,336],[267,369]]
 ],{
  jump:true,rightJarLip:365,jumpGap:{x1:183,x2:207,y1:290,y2:340},spill:{x:163,y:223,w:118,h:54},
  hint:'아래쪽 핀부터 길을 비워 보세요. 막힌 핀에 부딪히면 금화가 옆 바구니로 빠질 수 있어요.'
 })
];
function scatter(source){
 const {id,kind,count,x:startX,y:startY,cols,spacing}=source;
 const radius=kind==='gold'?4.2:kind==='weight'?12:3.5;
 return Array.from({length:count},(_,i)=>{
  const x=startX+(i%cols)*spacing+Math.floor(i/cols)%2*.9,y=startY-Math.floor(i/cols)*spacing;
  return {id:id+i,group:id,kind,x,y,prevX:x,prevY:y,r:radius,vx:0,vy:0,angle:0,previousAngle:0,active:true,contact:false,falling:false};
 });
}
export function initialPin(level=levels[0]){
 return {phase:'play',pins:new Set(),bodies:level.sources.flatMap(scatter),elapsed:0,heat:!!level.heat,scaleDown:false,bridgeStart:null,bridgeProgress:0,scaleImpact:null,scaleProgress:0,gateLoad:0,scaleStall:0,wetness:0,relit:false,jumpPeak:0,jumpFlight:0,
  collected:0,losses:0,spentWater:0,quiet:0,message:'',events:[],lastPull:null};
}
export function pullPin(level,state,id){
 const pin=level.pins.find(p=>p.id===id);
 if(!pin||state.phase!=='play'||state.pins.has(id))return false;
 state.pins.add(id);state.lastPull=id;state.quiet=0;
 if(pin.groups)for(const b of state.bodies)if(pin.groups.includes(b.group))b.falling=true;
 if(id==='route')state.bridgeStart=state.elapsed;
 state.message=({gold:'금화가 굴러가기 시작했어요.',water:'물방울이 불을 향해 내려가고 있어요.',route:'고정핀이 빠져 나무 다리가 내려와요.',weight:'추가 저울로 떨어져요.',exit:'보물병 입구가 열렸어요.'})[pin.kind];
 return true;
}
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
function segmentContact(b,s,impact){
 const dx=s.x2-s.x1,dy=s.y2-s.y1,t=clamp(((b.x-s.x1)*dx+(b.y-s.y1)*dy)/(dx*dx+dy*dy),0,1);
 const ax=b.x-(s.x1+t*dx),ay=b.y-(s.y1+t*dy),d2=ax*ax+ay*ay,rr=b.r+1.65;
 if(d2>=rr*rr)return false;
 const d=Math.sqrt(d2),nx=d>1e-7?ax/d:0,ny=d>1e-7?ay/d:-1;
 const push=rr-d+.006;b.x+=nx*push;b.y+=ny*push;
 const vn=b.vx*nx+b.vy*ny;
 if(vn<0){
  if(b.kind==='gold'&&b.falling&&vn<-34&&-vn>impact.speed){
   impact.speed=-vn;impact.x=b.x;impact.y=b.y;
  }
  const rest=vn<-30?(b.kind==='gold'?.32:.15):0;
  b.vx-=(1+rest)*vn*nx;b.vy-=(1+rest)*vn*ny;
  const tv=b.vx*-ny+b.vy*nx;b.vx+=ny*tv*.018;b.vy-=nx*tv*.018;
 }
 if(ny<-.35)b.contact=true;
 return true;
}
function pair(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy,r=a.r+b.r;
 if(d2>=r*r)return;
 const d=Math.sqrt(d2),nx=d>1e-7?dx/d:1,ny=d>1e-7?dy/d:0;
 const push=(r-d+.006)*.5;a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;
 const v=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
 if(v<0){const j=-v*.54;a.vx-=nx*j;a.vy-=ny*j;b.vx+=nx*j;b.vy+=ny*j;}
}
const inBox=(b,r)=>!!r&&b.x>r.x&&b.x<r.x+r.w&&b.y>r.y&&b.y<r.y+r.h;
function dispose(s,b,type){b.active=false;s.events.push({type,x:b.x,y:b.y});}
export function stepPin(level,s){
 if(s.phase!=='play')return;
 s.elapsed+=STEP;
 if(s.bridgeStart!==null&&s.bridgeProgress<1){
  s.bridgeProgress=Math.min(1,(s.elapsed-s.bridgeStart)/.47);
  if(s.bridgeProgress===1){s.events.push({type:'bridge',x:69,y:161});s.message='다리가 받침에 닿아 위쪽 길이 열렸어요.';}
 }
 const cycle=level.fireCycle;
 if(cycle){
  s.wetness=Math.max(0,s.wetness-cycle.evaporation*STEP);
  if(!s.heat&&s.wetness<cycle.threshold){
   s.heat=true;s.relit=true;
   s.events.push({type:'relight',x:level.heat.x+level.heat.w/2,y:level.heat.y+level.heat.h-8});
   s.message='물기가 말라 불이 다시 붙었어요.';
  }
 }
 const active=s.bodies.filter(b=>b.active);
 const impact={type:"coin-impact",speed:0,x:0,y:0};
 const walls=level.geometry,closed=level.pins.filter(p=>!s.pins.has(p.id)&&p.kind!=='route');
 const gateTouches=level.gateLoad&&!s.scaleDown?new Set():null;
 const lock=level.lock&&level.gateLoad&&s.scaleProgress>0?{...level.lock,x2:level.lock.x2-51*s.scaleProgress}:level.lock;
 const bridge=level.deck?level.deck.slice(s.bridgeProgress===1?0:level.deck.indexOf(level.bridgePivot)+1):[];
 for(const b of active){
  b.prevX=b.x;b.prevY=b.y;b.previousAngle=b.angle;b.contact=false;
  b.vy=Math.min(448,b.vy+540*STEP);b.vx*=.999;b.x+=b.vx*STEP;b.y+=b.vy*STEP;
 }
 for(let pass=0;pass<4;pass++)for(let i=0;i<active.length;i++){
  const a=active[i];
  for(let j=i+1;j<active.length;j++)if(a.kind===active[j].kind)pair(a,active[j]);
  for(const wall of walls)segmentContact(a,wall,impact);
  for(const wall of bridge)segmentContact(a,wall,impact);
  if(lock&&!s.scaleDown&&a.kind==='gold'&&segmentContact(a,lock,impact)&&gateTouches&&a.y<lock.y1&&Math.abs(a.vy)<92)gateTouches.add(a.id);
  for(const p of closed)if(!p.groups||p.groups.includes(a.group))segmentContact(a,p,impact);
 }
 if(gateTouches){
  // Count coins resting on or directly supported by the gate. Impacts that bounce clear don't jam it.
  let supported=gateTouches.size;
  if(supported){
   for(const coin of active)if(coin.kind==='gold'&&!gateTouches.has(coin.id)&&coin.x>level.lock.x1&&coin.x<level.lock.x2&&coin.y>level.lock.y1-37&&coin.y<level.lock.y1-5&&Math.abs(coin.vy)<34)supported++;
  }
  s.gateLoad=supported;
 }
 if(s.scaleImpact!==null&&!s.scaleDown){
  const jam=level.gateLoad&&s.gateLoad>=level.gateLoad.limit;
  if(jam){
   s.scaleStall+=STEP;
   if(s.scaleStall>=.24){
    s.events.push({type:'gate-jam',x:130,y:242});s.phase='lost';
    s.message='받침 위에 쌓인 금화가 걸쇠를 눌렀어요. 다시 풀어서 저울추부터 보내세요.';
    return;
   }
  }else{
   s.scaleStall=0;
   s.scaleProgress=Math.min(1,s.scaleProgress+STEP/(level.gateLoad?.draw??.46));
   if(s.scaleProgress>=1){
    s.scaleDown=true;s.gateLoad=0;s.events.push({type:'latch',x:130,y:242});
    s.message='저울이 기울어 잠금쇠가 빠졌어요!';
   }
  }
 }
 if(impact.speed&&s.elapsed-(s.lastCoinImpact??-1)>=.041){s.lastCoinImpact=s.elapsed;s.events.push(impact);}
 for(const b of active){
  b.angle+=b.vx*STEP/(b.r*1.8);
  const gap=level.jumpGap;
  if(gap&&b.kind==='gold'&&b.falling&&b.x>gap.x1&&b.x<gap.x2&&b.y>gap.y1&&b.y<gap.y2&&!b.contact){
   s.jumpPeak=Math.max(s.jumpPeak,b.vx);
   if(!b.jumped&&b.vx>0){b.jumped=true;s.jumpFlight++;}
  }
  if(b.kind==='weight'){
   if(inBox(b,level.scale)){dispose(s,b,'scale');s.scaleImpact=s.elapsed;s.message='추가 저울판을 눌렀어요.';}
   else if(b.y>HEIGHT)dispose(s,b,'water');
  }else if(b.kind==='water'){
   if(inBox(b,level.heat)){
    dispose(s,b,s.heat?'steam':'splash');
    if(cycle){s.spentWater++;s.wetness=Math.min(cycle.max,s.wetness+1.45);}
    else if(s.heat)s.spentWater++;
    if(s.heat&&(cycle?s.wetness>=cycle.threshold:s.spentWater>=3)){
     s.heat=false;s.events.push({type:'quench',x:b.x,y:b.y});
     s.message=cycle?'물이 불을 껐어요. 물기 막대가 마르기 전에 왼쪽 금화를 보내세요.':'물이 불을 껐어요! 이제 금화를 보내도 돼요.';
    }
   
   }else if(b.y>340)dispose(s,b,'water');
  }else if(inBox(b,level.spill)){
   dispose(s,b,'miss');s.losses++;s.phase='lost';s.message='금화가 남은 핀에 부딪혀 옆 바구니로 떨어졌어요.';break;
  }else if(s.heat&&inBox(b,level.heat)){
   dispose(s,b,'ember');s.losses++;s.phase='lost';s.message=cycle&&s.relit?'물기가 말라 다시 붙은 불에 금화가 닿았어요. 물을 보낸 뒤 왼쪽 금화를 더 일찍 보내세요.':'금화가 불에 닿았어요. 안전한 길을 먼저 만들어 보세요.';break;
  }else if(inBox(b,level.goal)){
   dispose(s,b,'coin');s.collected++;
  }else if(b.y>HEIGHT+10||b.x<-18||b.x>WIDTH+18){
   dispose(s,b,'miss');s.losses++;s.phase='lost';s.message=level.jump?'금화가 틈을 건너지 못하고 아래로 빠졌어요. 경사로를 먼저 비워 한 번에 굴려 보세요.':'금화가 병 밖으로 떨어졌어요.';break;
  }
 }
 if(s.phase==='play'&&s.collected===level.coins){s.phase='won';s.message='금화 '+s.collected+'개가 모두 보물병에 도착했어요!';return;}
 const gold=active.filter(b=>b.active&&b.kind==='gold'&&b.falling);
 if(s.phase==='play'&&gold.length&&((level.lock&&!s.scaleDown&&gold.every(b=>b.y>level.lock.y1-57))||gold.every(b=>Math.abs(b.vx)+Math.abs(b.vy)<7))){
  s.quiet+=STEP;
  if(s.quiet>.75&&!level.jump&&closed.some(p=>p.kind==='exit'))s.message='금화가 모였어요. 아래 출구 핀을 열어 보세요.';
  else if(s.quiet>.75&&level.lock&&!s.scaleDown&&s.scaleImpact===null)s.message=level.gateLoad&&s.gateLoad>=level.gateLoad.limit?'금화가 받침을 무겁게 누르고 있어요. 걸쇠가 걸리면 다시 풀 수 있어요.':'금화가 받침에 모였어요. 저울을 눌러 바닥을 열어 보세요.';
 }else s.quiet=0;
}
