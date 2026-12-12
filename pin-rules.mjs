/* Geometry is shared by the renderer and the 120 Hz simulation. No click-order win rules. */
export const WIDTH=360, HEIGHT=396, STEP=1/120;
const seg=(x1,y1,x2,y2)=>({x1,y1,x2,y2});
const gate=(id,label,kind,x1,y1,x2,y2)=>({id,label,kind,...seg(x1,y1,x2,y2)});
const upper=gate('gold','금화 핀','gold',44,157,118,157);
const water=gate('water','물방울 핀','water',147,103,203,103);
const side=gate('side','불길을 내보내는 핀','side',220,204,272,204);
const route=gate('route','우회로 도개교 핀','route',255,159,311,159);
const drain=gate('drain','배수관 핀','drain',149,210,199,210);
const exit=gate('exit','보물통 출구 핀','exit',242,321,315,321);
const common=[seg(43,53,43,174),seg(119,53,119,158),seg(43,174,263,306),
 seg(263,306,287,327),seg(315,236,315,377),seg(237,330,237,377),seg(237,377,315,377)];
const goal={x:239,y:348,w:74,h:29};
const waterWalls=[seg(147,48,147,110),seg(203,48,203,110)];
const heat={x:148,y:226,w:58,h:42},bridgeHeat={x:140,y:234,w:60,h:41};
const deck=[seg(43,169,274,267),seg(274,267,302,303)];
const level=(name,coins,pins,hint,options={})=>({name,coins,pins,hint,geometry:pins.includes(water)?[...common,...waterWalls]:common,goal,heat,...options});
export const levels=[
 level('첫 금화',12,[upper,side],'오른쪽 불길 핀으로 불을 옆 통에 빼낸 뒤, 위의 금화 핀을 뽑아 보세요.'),
 level('한 번 식혀요',18,[upper,water],'물방울이 내려와 불이 꺼졌을 때, 금화를 떨어뜨려 보세요.'),
 level('안전한 옆길',22,[upper,route],'우회로 핀을 뽑으면 불길 위에 다리가 펴져요. 그다음 금화를 보내세요.',{heat:bridgeHeat,deck}),
 level('통부터 열어요',28,[upper,water,drain],'배수관을 열어야 물방울이 불까지 내려가요. 식힌 뒤 금화를 보내세요.'),
 level('마지막 금화 꾸러미',36,[upper,water,drain,exit],'배수관을 열고 불을 식혀요. 금화가 출구에 모이면 마지막 핀을 뽑아 보세요.')
];
function scatter(kind,count,startX,startY,cols,spacing,radius){
 return Array.from({length:count},(_,i)=>{
  const x=startX+(i%cols)*spacing+Math.floor(i/cols)%2*1.15,y=startY-Math.floor(i/cols)*spacing;
  return {id:kind+i,kind,x,y,prevX:x,prevY:y,r:radius,vx:0,vy:0,angle:0,previousAngle:0,active:true,contact:false,falling:false};
 });
}
export function initialPin(level=levels[0]){
 return {phase:'play',pins:new Set(),bodies:[...scatter('gold',level.coins,53,150,6,10.6,4.25),
  ...(level.pins.includes(water)?scatter('water',12,157,95,5,8.6,3.5):[])],
  elapsed:0,heat:true,collected:0,losses:0,spentWater:0,ventAt:null,quiet:0,message:'',events:[],lastPull:null};
}
export function pullPin(level,state,id){
 if(state.phase!=='play'||state.pins.has(id)||!level.pins.some(pin=>pin.id===id))return false;
 state.pins.add(id);state.lastPull=id;state.quiet=0;
 if(id==='side')state.ventAt=state.elapsed+.36;
 if(id==='gold'){for(const b of state.bodies)if(b.kind==='gold')b.falling=true;state.message='금화가 떨어져요. 보물통까지 가는 길을 봐요!';}
 if(id==='water'){for(const b of state.bodies)if(b.kind==='water')b.falling=true;state.message='물방울이 내려가고 있어요.';}
 if(id==='side')state.message='불길이 옆 통으로 이동 중이에요.';
 if(id==='route')state.message='불 위로 돌아가는 다리가 펼쳐졌어요.';
 if(id==='drain')state.message='배수관을 열었어요.';
 if(id==='exit')state.message='보물통 입구가 열렸어요.';
 return true;
}
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
function segmentContact(b,s){
 const dx=s.x2-s.x1,dy=s.y2-s.y1,t=clamp(((b.x-s.x1)*dx+(b.y-s.y1)*dy)/(dx*dx+dy*dy),0,1);
 const ax=b.x-(s.x1+t*dx),ay=b.y-(s.y1+t*dy),d2=ax*ax+ay*ay,rr=b.r+1.1;
 if(d2>=rr*rr)return false;
 const d=Math.sqrt(d2),nx=d>1e-7?ax/d:0,ny=d>1e-7?ay/d:-1;
 const push=rr-d+.005;b.x+=nx*push;b.y+=ny*push;
 const vn=b.vx*nx+b.vy*ny;
 if(vn<0){
  const rest=vn<-32?(b.kind==='gold'?.39:.14):0;
  b.vx-=(1+rest)*vn*nx;b.vy-=(1+rest)*vn*ny;
  const tv=b.vx*-ny+b.vy*nx;
  b.vx+=ny*tv*.016;b.vy-=nx*tv*.016;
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
const inBox=(b,r)=>b.x>r.x&&b.x<r.x+r.w&&b.y>r.y&&b.y<r.y+r.h;
function dispose(s,b,type){
 b.active=false;s.events.push({type,x:b.x,y:b.y});
}
export function stepPin(level,s){
 if(s.phase!=='play')return;
 s.elapsed+=STEP;
 if(s.heat&&s.ventAt!==null&&s.elapsed>=s.ventAt){s.heat=false;s.events.push({type:'vent',x:204,y:240});s.message='불길이 빠졌어요. 이제 금화가 지나갈 수 있어요.';}
 const active=s.bodies.filter(b=>b.active),walls=level.geometry;
 const closed=level.pins.filter(p=>!s.pins.has(p.id));
 const bridge=s.pins.has('route')?level.deck||[]:[];
 for(const b of active){
  b.prevX=b.x;b.prevY=b.y;b.previousAngle=b.angle;
  b.contact=false;
  b.vy=Math.min(465,b.vy+570*STEP);
  b.vx*=.999;b.x+=b.vx*STEP;b.y+=b.vy*STEP;
 }
 for(let pass=0;pass<4;pass++){
  for(let i=0;i<active.length;i++){
   const a=active[i];
   for(let j=i+1;j<active.length;j++)if(a.kind===active[j].kind)pair(a,active[j]);
   for(const wall of walls)segmentContact(a,wall);
   for(const wall of bridge)segmentContact(a,wall);
   for(const pin of closed){
    if(pin.kind==='side'||pin.kind==='route')continue; // linked switches, not inside the coin lane
    if(pin.kind==='drain'&&a.kind!=='water')continue;
    if(pin.kind==='water'&&a.kind!=='water')continue;
    if(pin.kind==='gold'&&a.kind!=='gold')continue;
    const on=segmentContact(a,pin);
    if(on&&pin.kind==='drain'&&a.falling&&a.y<pin.y1&&s.pins.has('water'))a.blocked=(a.blocked||0)+1;
   }
  }
 }
 for(const b of active){
  b.angle+=b.vx*STEP/(b.r*1.8);
  if(b.kind==='water'){
   if(b.blocked>0&&!s.pins.has('drain')){
    if(b.blocked>16){dispose(s,b,'spill');s.spentWater++;if(s.spentWater>=4){s.phase='lost';s.message='물이 닫힌 배수관 위에 고여 넘쳤어요. 배수관부터 열어 보세요.';}}
   }else if(s.heat&&inBox(b,level.heat)){
    dispose(s,b,'steam');s.spentWater++;
    if(s.spentWater>=3){s.heat=false;s.message='물이 불을 껐어요!';}
   }else if(b.y>292)dispose(s,b,'water');
  }else if(s.heat&&inBox(b,level.heat)){
   dispose(s,b,'ember');s.losses++;s.phase='lost';s.message='금화가 불에 닿았어요. 불을 식히거나 옆길을 열어 보세요.';
  }else if(inBox(b,level.goal)){
   dispose(s,b,'coin');s.collected++;
  }else if(b.y>HEIGHT+30||b.x<-30||b.x>WIDTH+30){
   dispose(s,b,'miss');s.losses++;s.phase='lost';s.message='금화가 통 밖으로 떨어졌어요.';
  }
 }
 if(s.phase==='play'&&s.collected===level.coins){s.phase='won';s.message='금화 '+s.collected+'개가 모두 보물통에 도착했어요!';return;}
 const gold=active.filter(b=>b.active&&b.kind==='gold'&&b.falling);
 if(s.phase==='play'&&gold.length&&gold.every(b=>Math.abs(b.vx)+Math.abs(b.vy)<9)){
  s.quiet+=STEP;
  if(s.quiet>.9&&!s.pins.has('exit')&&level.pins.includes(exit))s.message='금화가 아래 받침에 모였어요. 출구 핀을 열어 주세요.';
  else if(s.quiet>2&&!closed.some(p=>p.kind==='exit')){s.phase='lost';s.message='금화가 길에 멈췄어요. 다른 핀부터 열어 보세요.';}
 }else s.quiet=0;
}
