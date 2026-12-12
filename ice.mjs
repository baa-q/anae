import {basicIce,upgradeCosts,capacity,iceCatch,iceSell,upgrade,fishTypes,fishPosition,targetFish} from './ice-rules.mjs?v=3';
const $=x=>document.getElementById(x);
function restore(){try{
 const a=JSON.parse(localStorage.getItem('baaq.ice.progress'));
 if(a&&Number.isSafeInteger(a.coins)&&a.coins>=0&&Number.isSafeInteger(a.sold)&&a.sold>=0&&[0,1,2,3].includes(a.rod)&&[0,1,2,3].includes(a.workers)&&Array.isArray(a.bag)&&a.bag.every(x=>[5,7,10].includes(x))){return {...a,packer:!!a.packer};}
 }catch{}return basicIce();}
let state=restore(),start=null,t=0,lastCatch=-10,lastHelp=0,lastPack=0;
const fishEls=fishTypes.map((f,i)=>{const temp=document.createElement('template');
 temp.innerHTML='<svg class="swimmer" viewBox="0 0 36 18" style="top:'+ (51+i*8)+'%;color:'+f.color+'" aria-hidden="true"><path d="M11 9C18 -2 31 1 35 9c-4 8-17 11-24 0L1 2v14z" fill="currentColor"/><path d="M20 11q5 3 8 0" fill="none" stroke="#173a59" opacity=".53"/><circle cx="29" cy="7" r="1.5" fill="#17324e"/></svg>';
 const el=temp.content.firstChild;$('ice-fish').append(el);return el;});
const write=()=>{try{localStorage.setItem('baaq.ice.progress',JSON.stringify(state));}catch{}};
const message=m=>{$('ice-msg').textContent=m;};
function paint(){
 const {bag,coins,sold,rod,workers,packer}=state, cost=upgradeCosts(state);
 $('ice-bag').textContent=bag.length+'/'+capacity(state);$('ice-cash').textContent=coins;$('ice-sold').textContent=sold;
 $('ice-sell').disabled=!bag.length;
 $('ice-sell').textContent=bag.length?'팔기 +'+bag.reduce((a,b)=>a+b,0):'물고기 팔기';
 $('ice-marker').style.width=(2*(.078+rod*.035)*.74*100)+'%';
 for(const [id,done,needed,label] of [['rod',rod===3,false,'Lv. '+(rod+1)],['worker',workers===3,false,workers+'명'],['packer',packer,!workers,'자동 판매']]){
  const el=$('ice-'+id);el.disabled=done||needed||coins<cost[id];el.querySelector('small').textContent=done?(id==='packer'?'운영 중':'최대 '+label):needed?'동료부터 고용':label+' · '+cost[id]+'코인';
 }
 $('ice-goal').textContent=packer&&workers===3&&rod===3?'🏆 겨울 어시장 완성! 계속 낚시하며 판매 기록을 늘려보세요.':packer?'🏪 자동 판매 중 · 동료와 낚싯대를 모두 키워보세요.':workers?'🏪 다음 목표: 판매대를 열어 동료가 잡은 물고기를 자동 판매하세요.':'🏕️ 첫 목표: 28코인을 모아 낚시 동료를 고용하세요.';
}
function pop(s){const el=$('ice-pop');el.classList.remove('active');void el.offsetWidth;el.textContent=s;el.classList.add('active');}
function doCatch(){
 if(t-lastCatch<.31)return;
 lastCatch=t;
 if(state.bag.length>=capacity(state)){message('바구니가 꽉 찼어요. 먼저 팔아주세요.');return;}
 const fish=targetFish(t,state.rod);
 if(!fish){message('앗, 놓쳤어요. 가운데 칸이 밝아질 때 눌러봐요!');pop('첨벙!');return;}
 state=iceCatch(state,fish.id);write();paint();pop('+1 '+fish.name);message(fish.name+' 한 마리 잡았어요!');
}
$('ice-hook').onclick=doCatch;
$('ice-sell').onclick=()=>{const size=state.bag.length;if(!size)return;const before=state.coins;state=iceSell(state);write();paint();pop('+'+(state.coins-before)+' 코인');message('물고기 '+size+'마리를 팔았어요!');};
for(const [name,label] of [['rod','낚싯대를 강화했어요. 낚기 쉬워져요!'],['worker','동료를 고용했어요. 가만히 있어도 낚아요!'],['packer','판매대가 열렸어요. 물고기를 자동으로 팔아요!']]){
 $('ice-'+name).onclick=()=>{const next=upgrade(state,name);if(next!==state){state=next;lastHelp=t;lastPack=t;write();paint();message(label);}};
}
function frame(now){
 if(start===null)start=now;
 t=(now-start)/1000;
 for(let i=0;i<fishTypes.length;i++){
  const f=fishTypes[i],el=fishEls[i];el.style.left=fishPosition(f,t)*100+'%';
  el.style.transform='translateX(-50%) scaleX('+(Math.cos(t*f.speed+f.phase)<0?-1:1)+')';
 }
 $('ice-marker').classList.toggle('ready',!!targetFish(t,state.rod));
 if(state.workers&&t-lastHelp>=Math.max(2,6-state.workers)){
  lastHelp=t;const next=iceCatch(state,['perch','trout','pike'][Math.floor(t)%3]);if(next!==state){state=next;write();paint();pop('동료 +1');}
 }
 if(state.packer&&t-lastPack>=6){
  lastPack=t;
  if(state.bag.length){const old=state.coins;state=iceSell(state);write();paint();pop('판매대 +'+(state.coins-old));}
 }
 requestAnimationFrame(frame);
}
paint();requestAnimationFrame(frame);
