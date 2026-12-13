import {basicIce,upgradeCosts,capacity,iceCatch,iceSell,upgrade,fishTypes,fishPosition,campStations,campStart,stationAt,distance,campPoint,campStep,landingFish,biteTime,workerInterval,zoneVisit} from './ice-rules.mjs?v=6';
const $=id=>document.getElementById(id), svgNS='http://www.w3.org/2000/svg';
const iconData={
 fish:{label:'🎣 얼음 구멍',dx:-72,dy:-23},
 market:{label:'🐟 판매대',dx:2,dy:-1},
 rod:{label:'🧰 장비상점',dx:-2,dy:-1},
 worker:{label:'🧤 동료 모닥불',dx:0,dy:-1},
 packer:{label:'📦 자동 포장대',dx:0,dy:-1}
};
let state=basicIce(),p={...campStart},last=0,t=0,goal=null,route=null,cast=null,casts=0,nextCast=0,lastHelp=0,lastPack=0,face=1,notice='',noticeUntil=0,controlsSignature='';
const visit={};
const keys=new Set();
const joy={id:null,x:0,y:0};
const keyDir={ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]};
const create=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
const rewrite=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
const fishEls=fishTypes.map(f=>{const el=create('use',{href:'#fish-art',style:'color:'+f.color});$('swimmers').append(el);return el;});
const flakes=Array.from({length:26},(_,i)=>{const el=create('circle',{r:1+(i%4)*.27});$('camp-snow').append(el);return el;});
const workers=Array.from({length:3},(_,i)=>{
 const el=create('use',{href:'#angler',style:`--coat:${['#52b8a8','#a4a4dc','#f5bb67'][i]};--hat:${['#397d79','#76569e','#b77553'][i]}`});el.hidden=true;$('worker-sprites').append(el);return el;
});
const labels={},zones={};
for(const [id,data] of Object.entries(iconData)){
 const at=campStations[id],el=document.createElement('button');
 const tile=(dy,from)=>[[-1,0],[0,-.56],[1,0],[0,.56]].map(([px,py])=>[at.x+px*at.r*from,at.y+py*at.r*from+dy].join(',')).join(' ');
 const pad=create('g',{'data-world-id':id});
 pad.append(create('polygon',{points:tile(3.4,1.04),fill:'#577f96','fill-opacity':'.64'}));
 zones[id]=create('polygon',{points:tile(0,1.04),fill:'#dff2f3',stroke:'#80aeb9','stroke-width':1.35,'stroke-linejoin':'round'});
 pad.append(zones[id]);
 pad.append(create('polygon',{points:tile(0,.76),fill:'none',stroke:'#6b9eae','stroke-width':1.4,'stroke-dasharray':'4 3','pointer-events':'none'}));
 $('station-zones').append(pad);
 el.type='button';el.className='station-label';el.dataset.id=id;
 el.style.left=(at.x+data.dx)/640*100+'%';el.style.top=(at.y+data.dy)/530*100+'%';el.textContent=data.label;
 el.addEventListener('click',()=>walkTo(id));$('world-labels').append(el);labels[id]=el;
}
function pop(text,at){
 const el=$('ice-pop');el.classList.remove('active');void el.offsetWidth;
 el.style.left=(Math.max(95,Math.min(545,at.x))/640)*100+'%';
 el.style.top=(Math.max(117,at.y-57)/530)*100+'%';
 rewrite(el,text);el.classList.add('active');
}
function tell(s,hold=1.25){notice=s;noticeUntil=t+hold;}
function walkTo(id){
 const at=campStations[id];if(!at)return;
 route=id;goal={x:at.x,y:at.y};noticeUntil=0;paint();
}
function paint(){
 const s=state,c=upgradeCosts(s),at=stationAt(p),phase=cast?(t<cast.bite?'wait':'bite'):'idle', recent=noticeUntil>t?notice:'';
 const sig=JSON.stringify([s,at,route,phase,recent,visit[at]?.fired]);
 if(sig===controlsSignature)return;
 controlsSignature=sig;
 rewrite($('ice-bag'),s.bag.length+'/'+capacity(s));rewrite($('ice-cash'),s.coins);rewrite($('ice-sold'),s.sold);
 $('carry').setAttribute('opacity',s.bag.length?'1':'0');
 $('market-fish').setAttribute('opacity',s.bag.length||s.sold?'1':'.38');
 $('pack-stall').classList.toggle('unbuilt',!s.packer);
 $('hire-footprint').setAttribute('display',s.workers?'inline':'none');
 $('pack-footprint').setAttribute('display',s.packer?'inline':'none');
 const labelTail={rod:s.rod===3?' 완료':' '+c.rod,worker:s.workers===3?' 완료':' '+c.worker,packer:s.packer?' ✓':' '+c.packer};
 for(const [id,el] of Object.entries(labels)){
  el.classList.toggle('near',at===id);el.classList.toggle('route',route===id);el.classList.toggle('locked',id==='packer'&&!s.workers);
  zones[id].setAttribute('fill',at===id?'#ffe4a4':route===id?'#f8f3cb':'#e6f5f6');
  zones[id].setAttribute('stroke',at===id?'#c0823f':route===id?'#bd9868':'#80aeb9');
  rewrite(el,iconData[id].label+(labelTail[id]||''));
 }
 const again='구역을 벗어났다가 다시 오면 한 번 더 이용할 수 있어요.';
 let prompt='얼음 구멍을 눌러 걷거나 스틱을 움직여요. 도착하면 알아서 낚아요.';
 if(route&&at!==route)prompt=iconData[route].label+'(으)로 걸어가는 중…';
 else if(at==='fish'){
  if(s.bag.length>=capacity(s))prompt='바구니가 꽉 찼어요. 판매대로 걸어가면 자동으로 팔아요.';
  else if(phase==='bite')prompt='입질이다! 자동으로 낚아 올려요…';
  else if(phase==='wait')prompt='찌를 던졌어요. 입질을 기다리고 있어요…';
  else prompt='물고기를 낚고 있어요. 여기에 머물면 계속 잡아요.';
 }else if(at==='market'){
  prompt=s.bag.length?(visit.market?.fired?'더 팔려면 판매대 구역을 나갔다가 다시 오세요.':'방금 도착했어요. 곧 물고기를 자동으로 팔아요.'):'바구니에 물고기를 담아서 오면 팔아요.';
 }else if(at==='rod'){
  prompt=s.rod===3?'낚싯대가 최고 레벨이에요.':s.coins<c.rod?'다음 강화에 '+c.rod+'코인이 필요해요.':visit.rod?.fired?again:'잠깐 서 있으면 '+c.rod+'코인으로 한 번 강화해요.';
 }else if(at==='worker'){
  prompt=s.workers===3?'동료 세 명과 함께 낚시 중이에요.':s.coins<c.worker?'고용에 '+c.worker+'코인이 필요해요.':visit.worker?.fired?again:'잠깐 서 있으면 '+c.worker+'코인으로 동료 한 명을 고용해요.';
 }else if(at==='packer'){
  prompt=s.packer?'포장대가 물고기를 자동으로 팔아요.':!s.workers?'자동 포장대를 열려면 모닥불에서 동료를 먼저 고용해요.':s.coins<c.packer?c.packer+'코인이 필요해요.':visit.packer?.fired?again:'잠깐 서 있으면 '+c.packer+'코인으로 포장대를 열어요.';
 }
 rewrite($('ice-msg'),recent||prompt);
 rewrite($('ice-goal'),s.packer&&s.workers===3&&s.rod===3?'🏆 눈꽃 어시장 완성!':s.packer?'다음 목표: 동료와 낚싯대 최고 레벨':s.workers?'다음 목표: 65코인으로 자동 포장대 열기':'첫 목표: 28코인으로 낚시 동료 고용');
}
function autoPlay(at,moved){
 if(at==='fish'&&(!route||route==='fish')){
  if(cast&&t>=cast.reel){
   const type=fishTypes.find(f=>f.id===cast.fish);
   cast=null;nextCast=t+.55;
   const next=iceCatch(state,type.id);
   if(next!==state){state=next;pop('+1 '+type.name,campStations.fish);tell(type.name+' 한 마리 잡았어요! 판매대로 옮겨 팔 수 있어요.',.62);}
  }
  if(!cast&&t>=nextCast&&state.bag.length<capacity(state)){
   const bite=t+biteTime(state.rod);
   cast={bite,reel:bite+.42,fish:landingFish(++casts,state.rod)};
  }
 }else {cast=null;nextCast=t;}
 for(const id of ['market','rod','worker','packer']){
  const {next,trigger}=zoneVisit(visit[id],distance(p,campStations[id]),campStations[id].r,t,!moved&&at===id&&(!route||route===id),id==='market'?.16:.65);
  visit[id]=next;
  if(!trigger)continue;
  if(id==='market'){
   if(!state.bag.length)continue;
   const n=state.bag.length,old=state.coins;
   state=iceSell(state);pop('+'+(state.coins-old)+' 코인',campStations.market);tell(n+'마리를 자동으로 팔았어요!');continue;
  }
  const upgraded=upgrade(state,id);
  if(upgraded!==state){
   state=upgraded;
   if(id==='worker')lastHelp=t;
   if(id==='packer')lastPack=t;
   const msgs={rod:'낚싯대를 한 번 강화했어요. 다음 강화는 다시 방문하세요!',worker:'동료 한 명이 낚시터로 향했어요!',packer:'포장대가 열렸어요. 이제 자동으로 물고기를 팔아요!'};
   pop(id==='rod'?'낚싯대 강화!':id==='worker'?'동료 합류!':'포장대 가동!',campStations[id]);tell(msgs[id]);
  }
 }
}
window.addEventListener('keydown',event=>{
 const key=event.key.length===1?event.key.toLowerCase():event.key;
 if(event.ctrlKey||event.metaKey||event.altKey)return;
 if(key in keyDir){event.preventDefault();keys.add(key);goal=null;route=null;}
});
window.addEventListener('keyup',event=>{keys.delete(event.key.length===1?event.key.toLowerCase():event.key);});
window.addEventListener('blur',()=>{keys.clear();endJoy();});
const map=$('camp-map');
map.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const box=map.getBoundingClientRect();
 const target={x:(e.clientX-box.left)/box.width*640,y:(e.clientY-box.top)/box.height*530};
 const landmark=e.target.closest?.('[data-world-id]')?.getAttribute('data-world-id');
 const direct=landmark||stationAt(target)|| (target.x>221&&target.x<357&&target.y>190&&target.y<253?'fish':null);
 if(direct)walkTo(direct);
 else {goal=campPoint(target);route=null;noticeUntil=0;paint();}
});
const stick=$('camp-stick'),hat=$('stick-hat');
function setJoy(e){
 const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,t=Math.hypot(dx,dy),s=Math.min(1,(r.width*.28)/Math.max(1,t));
 joy.x=t>4?dx/Math.max(t,r.width*.17):0;joy.y=t>4?dy/Math.max(t,r.width*.17):0;
 hat.style.transform=`translate(${dx*s}px,${dy*s}px)`;
}
function endJoy(){joy.id=null;joy.x=joy.y=0;hat.style.transform='';}
stick.addEventListener('pointerdown',e=>{if(joy.id!==null)return;e.preventDefault();joy.id=e.pointerId;stick.setPointerCapture(e.pointerId);goal=null;route=null;setJoy(e);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)setJoy(e);});
for(const ev of ['pointercancel','pointerup','lostpointercapture'])stick.addEventListener(ev,e=>{if(e.pointerId===joy.id)endJoy();});
function frame(now){
 if(!last)last=now;
 const dt=Math.min(.045,(now-last)/1000);last=now;t+=dt;
 let dx=joy.x,dy=joy.y;for(const key of keys){dx+=keyDir[key][0];dy+=keyDir[key][1];}
 const mag=Math.hypot(dx,dy),before={...p},oldStation=stationAt(p);
 if(mag){const scale=mag>1?1/mag:1;p=campStep(p,{x:p.x+dx*80*scale,y:p.y+dy*80*scale},174*dt*Math.min(1,mag));}
 else if(goal){
  p=campStep(p,goal,174*dt);
  if(distance(p,goal)<2){goal=null;route=null;}
 }
 const moved=distance(before,p)>.12;
 if(Math.abs(p.x-before.x)>.08)face=p.x<before.x?-1:1;
 const nearby=stationAt(p);if(oldStation!==nearby)noticeUntil=0;
 autoPlay(nearby,moved);
 const bob=moved?Math.sin(t*25)*1.9:0;
 $('ice-player').setAttribute('transform',`translate(${p.x.toFixed(1)} ${(p.y+bob).toFixed(1)}) scale(${face} 1)`);
 const marker=$('target-dot');
 marker.setAttribute('opacity',goal?'.8':'0');if(goal){marker.setAttribute('cx',goal.x);marker.setAttribute('cy',goal.y);}
 const canReel=cast&&t>=cast.bite;
 $('fishing-line').setAttribute('opacity',cast?'1':'0');$('bite-ring').setAttribute('opacity',canReel?(.55+.4*Math.sin(t*18)).toFixed(2):'0');
 const bobberY=(232+Math.sin(t*(canReel?24:3))*(canReel?3:1)).toFixed(1);
 $('bobber').setAttribute('cy',bobberY);
 if(cast){
  const gripX=p.x+(p.x<=291?10:-10),gripY=p.y-19,tipX=(gripX*.4+291*.6),tipY=gripY-23;
  $('fishing-rod').setAttribute('d',`M${gripX} ${gripY} Q${(gripX+tipX)/2} ${tipY+5} ${tipX} ${tipY}`);
  $('fishing-thread').setAttribute('d',`M${tipX} ${tipY} L291 ${bobberY}`);
 }
 fishEls.forEach((el,i)=>{
  const f=fishTypes[i],x=248+86*fishPosition(f,t), y=218+i*6+Math.sin(t*2+i)*1.7;
  el.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${Math.cos(t*f.speed+f.phase)<0?-.70:.70} .70)`);
 });
 flakes.forEach((el,i)=>{el.setAttribute('cx',(i*143+t*(4+i%6))%640);el.setAttribute('cy',(i*119+t*(12+i%6))%530);});
 workers.forEach((el,i)=>{
  const visible=i<state.workers;
  el.setAttribute('display',visible?'inline':'none');
  if(visible){
   const blend=(1+Math.sin(t*.6+i*2))/2,x=260-i*12+18*blend,y=282+i*13+Math.sin(t*2+i)*2;
   el.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(.71)`);
  }
 });
 if(state.workers&&t-lastHelp>=workerInterval(state.workers)){
  lastHelp=t;const next=iceCatch(state,['perch','trout','pike'][Math.floor(t)%3]);
  if(next!==state){state=next;if(!cast&&noticeUntil<=t)pop('동료 +1',campStations.fish);}
 }
 if(state.packer&&t-lastPack>=6){
  lastPack=t;if(state.bag.length){const c=state.coins;state=iceSell(state);if(!cast)pop('자동 판매 +'+(state.coins-c),campStations.packer);}
 }
 paint();requestAnimationFrame(frame);
}
paint();requestAnimationFrame(frame);
