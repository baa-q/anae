import {basicIce,upgradeCosts,capacity,iceCatch,iceSell,upgrade,fishTypes,fishPosition,campStations,campStart,stationAt,distance,campPoint,campStep,landingFish,biteTime,workerInterval} from './ice-rules.mjs?v=5';
const $=id=>document.getElementById(id), svgNS='http://www.w3.org/2000/svg', day='baaq.ice.progress';
const iconData={
 fish:{label:'🎣 얼음 구멍',go:'낚시터로 가기',dx:-72,dy:-23},
 market:{label:'🐟 판매대',go:'판매대로 가기',dx:2,dy:-1},
 rod:{label:'🧰 장비상점',go:'장비상점으로 가기',dx:-2,dy:-1},
 worker:{label:'🧤 동료 모닥불',go:'모닥불로 가기',dx:0,dy:-1},
 packer:{label:'📦 자동 포장대',go:'포장대로 가기',dx:0,dy:-1}
};
function restore(){
 try {const a=JSON.parse(localStorage.getItem(day));
  if(a&&Number.isSafeInteger(a.coins)&&a.coins>=0&&Number.isSafeInteger(a.sold)&&a.sold>=0&&[0,1,2,3].includes(a.rod)&&[0,1,2,3].includes(a.workers)&&Array.isArray(a.bag)&&a.bag.every(x=>[5,7,10].includes(x)))return {...a,packer:!!a.packer};
 }catch{}return basicIce();
}
let state=restore(),p={...campStart},last=0,t=0,goal=null,route=null,cast=null,casts=state.sold+state.bag.length,lastHelp=0,lastPack=0,face=1,gotNotice=false,notice='',controlsSignature='';
const keys=new Set();
const joy={id:null,x:0,y:0};
const keyDir={ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]};
const create=(tag,attrs={})=>{const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
const rewrite=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
const save=()=>{try{localStorage.setItem(day,JSON.stringify(state));}catch{}};
const fishEls=fishTypes.map(f=>{const el=create('use',{href:'#fish-art',style:'color:'+f.color});$('swimmers').append(el);return el;});
const flakes=Array.from({length:26},(_,i)=>{const el=create('circle',{r:1+(i%4)*.27});$('camp-snow').append(el);return el;});
const workers=Array.from({length:3},(_,i)=>{
 const el=create('use',{href:'#angler',style:`--coat:${['#52b8a8','#a4a4dc','#f5bb67'][i]};--hat:${['#397d79','#76569e','#b77553'][i]}`});el.hidden=true;$('worker-sprites').append(el);return el;
});
const labels={};
for(const [id,data] of Object.entries(iconData)){
 const at=campStations[id],el=document.createElement('button');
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
function tell(s){gotNotice=true;notice=s;controlsSignature='';paint();}
function walkTo(id){
 const at=campStations[id];if(!at)return;
 if(stationAt(p)===id){goal=null;route=null;gotNotice=false;paint();return;}
 route=id;goal={x:at.x,y:at.y};gotNotice=false;paint();
}
function suggested(){
 if(state.bag.length>=capacity(state)||(!state.workers&&state.coins<28&&state.bag.reduce((a,b)=>a+b,0)+state.coins>=28))return 'market';
 if(!state.workers&&state.coins>=28)return 'worker';
 if(state.workers&&!state.packer&&state.coins>=65)return 'packer';
 return 'fish';
}
function paint(){
 const s=state,c=upgradeCosts(s), at=stationAt(p),phase=cast?(t<cast.bite?'wait':'bite'):'idle';
 const sig=JSON.stringify([s,at,route,phase,gotNotice,notice]);
 if(sig===controlsSignature)return;
 controlsSignature=sig;
 rewrite($('ice-bag'),s.bag.length+'/'+capacity(s));rewrite($('ice-cash'),s.coins);rewrite($('ice-sold'),s.sold);
 $('carry').setAttribute('opacity',s.bag.length?'1':'0');
 $('market-fish').setAttribute('opacity',s.bag.length||s.sold?'1':'.38');
 $('pack-stall').classList.toggle('unbuilt',!s.packer);
 const value=s.bag.reduce((a,b)=>a+b,0);
 for(const [id,el] of Object.entries(labels)){
  el.classList.toggle('near',at===id);el.classList.toggle('route',route===id);el.classList.toggle('locked',id==='packer'&&!s.workers);
  const tail=id==='worker'&&s.workers?' '+s.workers+'명':id==='rod'&&s.rod?' Lv.'+(s.rod+1):id==='packer'&&s.packer?' ✓':'';
  rewrite(el,iconData[id].label+tail);
 }
 let prompt,button,disabled=false;
 if(at==='fish'){
  if(phase==='wait'){prompt='찌가 떨리면 입질이에요.';button='입질 기다리는 중…';disabled=true;}
  else if(phase==='bite'){prompt='물고기가 물었어요!';button='지금 낚아 올리기';}
  else if(s.bag.length>=capacity(s)){prompt='바구니가 꽉 찼어요. 판매대로 옮겨요.';button='판매대로 가기';}
  else {prompt='이 자리에서 얼음 구멍에 찌를 던져요.';button='찌 던지기';}
 } else if(at==='market'){
  prompt=s.bag.length?'잡아 온 물고기 '+s.bag.length+'마리를 팔 수 있어요.':'팔 물고기가 없어요. 호수에서 잡아 와요.';
  button=s.bag.length?'물고기 팔기 · +'+value:'낚시터로 가기';
 } else if(at==='rod'){
  prompt=s.rod===3?'낚싯대가 최고 레벨이에요.':'낚싯대를 강화하면 바구니가 커지고 입질이 빨라져요.';
  button=s.rod===3?'강화 완료':'강화 · '+c.rod+'코인';disabled=s.rod===3||s.coins<c.rod;
 } else if(at==='worker'){
  prompt=s.workers===3?'동료 세 명과 함께 낚시 중이에요.':'동료는 얼음 구멍에서 물고기를 잡아 바구니에 담아요.';
  button=s.workers===3?'고용 완료':'고용 · '+c.worker+'코인';disabled=s.workers===3||s.coins<c.worker;
 } else if(at==='packer'){
  prompt=s.packer?'동료가 잡은 물고기를 자동으로 포장해서 팔아요.':s.workers?'포장대를 열면 잡은 물고기를 자동으로 팔아요.':'포장대를 쓰려면 모닥불에서 동료부터 고용해요.';
  button=s.packer?'자동 판매 중':s.workers?'자동 포장 · '+c.packer+'코인':'모닥불로 가기';
  disabled=s.packer||!!s.workers&&s.coins<c.packer;
 } else {
  const dest=route||suggested();prompt=route?'눈길을 걷는 중…':'지도에서 가고 싶은 곳을 눌러요.';
  button=iconData[dest].go;disabled=!!route;
 }
 if(gotNotice&&phase==='idle')prompt=notice;
 rewrite($('ice-msg'),prompt);rewrite($('ice-action'),button);$('ice-action').disabled=disabled;$('ice-action').classList.toggle('bite',phase==='bite');
 rewrite($('ice-goal'),s.packer&&s.workers===3&&s.rod===3?'🏆 눈꽃 어시장 완성!':s.packer?'다음 목표: 동료와 낚싯대 최고 레벨':s.workers?'다음 목표: 65코인으로 자동 포장대 열기':'첫 목표: 28코인으로 낚시 동료 고용');
}
function act(){
 const at=stationAt(p);
 if(!at){if(!route)walkTo(suggested());return;}
 if(at==='fish'){
  if(cast){
   if(t<cast.bite)return;
   const type=fishTypes.find(f=>f.id===cast.fish);cast=null;
   const next=iceCatch(state,type.id);
   if(next!==state){state=next;save();pop('+1 '+type.name,campStations.fish);tell(type.name+' 한 마리 잡았어요!');}
   else tell('바구니가 꽉 찼어요. 팔고 다시 낚아봐요.');
   return;
  }
  if(state.bag.length>=capacity(state)){walkTo('market');return;}
  cast={bite:t+biteTime(state.rod),fish:landingFish(++casts,state.rod)};gotNotice=false;paint();return;
 }
 if(at==='market'){
  if(!state.bag.length){walkTo('fish');return;}
  const n=state.bag.length,c=state.coins;
  state=iceSell(state);save();pop('+'+(state.coins-c)+' 코인',campStations.market);tell(n+'마리를 팔았어요!');return;
 }
 if(at==='packer'&&!state.workers){walkTo('worker');return;}
 const next=upgrade(state,at);
 if(next!==state){state=next;save();
  if(at==='worker')lastHelp=t;
  if(at==='packer')lastPack=t;
  const msgs={rod:'새 낚싯대로 더 빠르게, 더 많이 낚아요!',worker:'동료가 낚시터로 향했어요!',packer:'포장대가 열렸어요. 이제 자동으로 물고기를 팔아요!'};
  pop(at==='rod'?'낚싯대 강화!':at==='worker'?'동료 합류!':'포장대 가동!',campStations[at]);tell(msgs[at]);
 }
}
$('ice-action').addEventListener('click',act);
window.addEventListener('keydown',event=>{
 const key=event.key.length===1?event.key.toLowerCase():event.key;
 if(event.ctrlKey||event.metaKey||event.altKey)return;
 if(key in keyDir){event.preventDefault();keys.add(key);goal=null;route=null;}
 if(key===' '&&!event.repeat&&!event.target.closest?.('#ice-action,a')){event.preventDefault();act();}
});
window.addEventListener('keyup',event=>{keys.delete(event.key.length===1?event.key.toLowerCase():event.key);});
window.addEventListener('blur',()=>{keys.clear();endJoy();});
const map=$('camp-map');
map.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 const box=map.getBoundingClientRect();
 const target={x:(e.clientX-box.left)/box.width*640,y:(e.clientY-box.top)/box.height*530};
 const direct=stationAt(target)|| (target.x>221&&target.x<357&&target.y>190&&target.y<253?'fish':null);
 if(direct)walkTo(direct);
 else {goal=campPoint(target);route=null;gotNotice=false;paint();}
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
 if(oldStation!==stationAt(p)){gotNotice=false;if(cast&&stationAt(p)!=='fish')cast=null;}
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
 let changed=false;
 if(state.workers&&t-lastHelp>=workerInterval(state.workers)){
  lastHelp=t;const next=iceCatch(state,['perch','trout','pike'][Math.floor(t)%3]);
  if(next!==state){state=next;changed=true;if(!cast&&!gotNotice)pop('동료 +1',campStations.fish);}
 }
 if(state.packer&&t-lastPack>=6){
  lastPack=t;if(state.bag.length){const c=state.coins;state=iceSell(state);changed=true;if(!cast)pop('자동 판매 +'+(state.coins-c),campStations.packer);}
 }
 if(changed)save();
 paint();requestAnimationFrame(frame);
}
paint();requestAnimationFrame(frame);
