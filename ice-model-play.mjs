import {createRunRecord,showRunRecord,bindRunHud} from './run-record.mjs?v=2';
import {makeTimerBar} from './arcade-timer.mjs?v=1';
import {gameMetrics} from './arcade-analytics.mjs?v=1';
const metrics=gameMetrics('ice');
import {BULK_ORDER,startBulkOrder,tickBulkOrder,handOffBulkOrder,stashMarketStock,openOrderStock,restoreMarketStock} from './ice-bulk-order.mjs?v=30';
import {manualCutPose,cutterPhase} from './ice-manual-cutter.mjs?v=29';
import {cargoStyle,cargoSlot,handAnchors,actorScale,makeCargoMotion} from './ice-cargo-motion.mjs?v=30';
import {createIceWalkway} from './ice-walkway.mjs?v=28';
import {padIcon} from './ice-pad-art.mjs?v=26';
import {occluders,pathPoints,exitStep,counterSurface,counterFrontAt} from './ice-depth.mjs?v=29';
import {fishMouth,rodTip,castRow,reelProgress} from './ice-tackle.mjs?v=20';
import {makeIceCanvas} from './ice-model-canvas.mjs?v=29';
import {makeBelt,makeRod,ROD_GEOMETRY} from './ice-machinery-art.mjs?v=20';
import {cameraTarget,smoothCamera,pointOnMap} from './ice-follow-camera.mjs?v=28';
import {workAt,workZones} from './ice-workzones.mjs?v=20';
import {balance,openForPayment,cashStackSize,contribute} from './ice-model-wallet.mjs?v=20';
import {direction8,walkFrame,swimFrame} from './ice-model-sprites.mjs?v=20';
import {riverSvg,rawDockArt} from './ice-river-art.mjs?v=29';
import {SIZE,stations,buildingKeys,helperPosts,BUYERS_MAX,STOCK_MAX,spawn,species,fresh,clamp,dist,inRiver,fishAt,nextPoint,snap,capacity,haul,beginManualCut,pickUpFromCutter,pickUpFromDock,collectCash,spots,deliver,machines} from './ice-river-rules.mjs?v=30';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
const el=(name,attrs={},parent)=>{const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n;};
const attr=(n,k,v)=>{v=String(v);if(n.getAttribute(k)!==v)n.setAttribute(k,v);};
const write=(n,s)=>{s=String(s);if(n.textContent!==s)n.textContent=s;};
const pos=(n,x,y,s=1,face=1)=>attr(n,'transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s*face} ${s})`);
const use=(id,parent,attrs={})=>el('use',{href:'#'+id,...attrs},parent);
const show=(n,on)=>attr(n,'display',on?'inline':'none');
const map=$('river-map'),stage=$('ice-stage'),view=$('ice-camera'),panel=$('river-actions'),actors=$('river-actors'),fxLayer=$('river-fx');
const staticArt=$('river-art');
const svg=riverSvg();
staticArt.innerHTML=svg.slice(svg.indexOf('<defs>'),svg.indexOf('</defs>')+7);
// Paint only the visible stock, coins and waiting customer sprites. Hit areas stay independent.
for(const [id,file,x,y,w,h] of [
 ['river-prey','ice-cargo-fish-24.webp',-31,-21,62,39],
 ['river-note','ice-cargo-cash-24.webp',-15,-12,30,24],
 ['river-steak','ice-cargo-fillet-24.webp',-16,-12,32,24],
 ['river-buyer','ice-cargo-buyer-24.webp',-33,-57,66,66]
]){
 let g=$(id);if(!g)g=el('g',{id},staticArt.querySelector('defs'));else g.replaceChildren();
 el('image',{href:'./'+file,x,y,width:w,height:h,preserveAspectRatio:'none'},g);
}
const backdrop=el('image',{width:640,height:800,href:'./ice-map-29.webp','data-static-map':''},staticArt);
backdrop.addEventListener('error',()=>{staticArt.innerHTML=svg;},{once:true});
const hot=el('g',{fill:'transparent','pointer-events':'all'},$('river-spots'));
for(const [id,shape] of Object.entries({cashOut:'87,427 105,418 126,431 125,447 106,459 86,448',cutOut:'244,510 262,501 281,512 282,528 263,538 245,529',hire:'203,288 227,249 294,271 296,334 254,355 202,330',market:'107,435 200,383 232,401 232,415 141,467 107,448',cut:'239,475 263,462 357,514 357,524 332,538 239,485'})){
 el('polygon',{points:shape,'data-world-id':id},hot);
}
const s=fresh(),fish=species.map((f,i)=>({...f,i,hits:f.hp,back:0,...fishAt(f,0)}));
let p={...spawn},goal=null,keyDir={},face=1,t=0,last=null,moving=false,nextCast=0,nextCut=0,target=null,build=null,notice='',until=0,cast=null,lastDisplay='';
let nav=createIceWalkway(s.bought),route=[],planned=null;
const rebuildWalkway=()=>{nav=createIceWalkway(s.bought);p=nav.escape(p);planned=null;};
let gesture=null,heading=0,stride=0,rodFire=-3,lastCutAt=-100;
const marked=(id)=>dist(p,stations[id])<=stations[id].r;
const eventBatch=[], ropes=[];let mounted=null;
const HUD={cash:$('ice-cash'),bag:$('ice-bag'),ready:$('ice-ready'),goal:$('river-goal'),notice:$('river-notice')};
const mobile=matchMedia('(pointer:coarse)').matches||window.innerWidth<650;
const DRAW_RATE=mobile?25:40;
const painter=makeIceCanvas($('ice-actor-canvas'),mobile);
const onScreen=(x,y,pad=80)=>{
 if(!camera||!sceneRect)return true;
 const u=sceneRect.x+camera.x+x*sceneRect.w*camera.zoom/SIZE.w;
 const v=sceneRect.y+camera.y+y*sceneRect.h*camera.zoom/SIZE.h;
 return u>-pad&&v>-pad&&u<viewport.w+pad&&v<viewport.h+pad;
};
const stick=$('river-stick'),knob=stick.querySelector('i');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let camera=null,sceneRect=null,viewport=null,lastCamera='';
function measureCamera(){
 const sc=stage.getBoundingClientRect(),vp=$('ice').getBoundingClientRect();
 if(!sc.width||!sc.height||!vp.width||!vp.height)return;
 sceneRect={x:sc.left-vp.left,y:sc.top-vp.top,w:sc.width,h:sc.height};
 viewport={w:vp.width,h:vp.height};camera=null;
}
function followCamera(dt){
 if(!sceneRect||!viewport)return;
 const goal=cameraTarget(p,sceneRect,viewport);
 camera=reduce?goal:smoothCamera(camera,goal,dt);
 const css=`translate(${camera.x.toFixed(2)}px,${camera.y.toFixed(2)}px) scale(${camera.zoom})`;
 if(lastCamera!==css){view.style.transform=css;lastCamera=css;}
}
new ResizeObserver(()=>{measureCamera();followCamera(0);}).observe($('ice'));
measureCamera();followCamera(0);
const always=(f)=>f.i!==5||s.bought.rod;
const fishClip=el('clipPath',{id:'river-fish-clip',clipPathUnits:'userSpaceOnUse'},staticArt.querySelector('defs'));
el('path',{d:'M0 0H640V800H0Z'+pathPoints(occluders[0].poly),'clip-rule':'evenodd'},fishClip);
const fishMarks=el('g',{'clip-path':'url(#river-fish-clip)'},actors);
const schools=fish.map(f=>{
 const g=el('g',{'data-fish':f.i},fishMarks);
 const ring=el('ellipse',{cx:0,cy:1,rx:40,ry:21,fill:'none',stroke:'#d5ffff','stroke-width':2,opacity:.58},g);
 const sprite=use('river-prey',g,{x:0,y:0});

 const bar=el('g',{},g);
 el('rect',{x:-24,y:-49,width:48,height:6,rx:3,fill:'#173c54',stroke:'#effaff','stroke-width':1},bar);
 const life=el('rect',{x:-23,y:-48,width:46,height:4,rx:2,fill:'#80f361'},bar);
 return {g,ring,sprite,bar,life};
});
const stationG={};
const glyph={
 fish:'M-13 3 Q-12-10 0-9 L11 0 M7 1 L11 0 10-4 M3 6q5 4 9 0',
 cut:'M-13 6 L2-9 9-2 -6 7Z M8-3 14-7',
 sell:'M-12-5h24v10h-24z M-7-5v10 M4-2q5-2 4 2t-4 2',
 rod:'M-10 6h20 M-5 6v-8l16-10 m0 0 2 3v8 m0 0 q-4 5-7 0',
 belt:'M-12-6h24v12h-24z M-7-6v12 M0-6v12 M7-6v12',
 sellBelt:'M-14-3h23v9h-23z M-9-3v9 M-2-3v9 M4-3v9 M6-10h8 M10-13l4 3-4 3',
 helper:'M-12 8q1-10 10-10t12 10 M-7-6a5 5 0 1 0 0-10 5 5 0 0 0 0 10 M4-7a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
};
for(const [id,at] of Object.entries(stations)){
 const g=el('g',{'data-plot':id},$('river-spots'));
 pos(g,at.x,at.y);
 if(at.requires)show(g,false);
 // Artwork already identifies the working areas; no floating station labels.
 // The purchase stamp lives in the same isometric plane as the floor square.
 let tile=null,price=null,bar=null;
 if(at.cost){
  const plate=el('g',{'data-floor-pad':'true',transform:'matrix(.87 .49 -.87 .49 0 0)'},g);
  el('rect',{x:-27,y:-22,width:54,height:54,rx:4,fill:'#a17b67',opacity:'.55'},plate);
  tile=el('rect',{x:-27,y:-27,width:54,height:54,rx:5.7,fill:'#394d53',stroke:'#d4c19a','stroke-width':2.2},plate);
  el('rect',{x:-23,y:-23,width:46,height:46,rx:3,fill:'none',stroke:'#adc8b5','stroke-width':'.8',opacity:'.5'},plate);
  const icon=padIcon(id);
  if(icon)el('image',{href:icon,x:-22,y:-33,width:44,height:43,'pointer-events':'none','data-pad-art':id},plate);
  const note=use('river-note',plate);
  pos(note,-13,14,.62);
  price=el('text',{x:7,y:14,'text-anchor':'middle','dominant-baseline':'central',fill:'#fff9e5','font-size':16,'font-weight':900,stroke:'#332d2a','stroke-width':1.4,'paint-order':'stroke'},plate);
  bar=el('path',{d:'M-20 22H20',fill:'none',stroke:'#90f268','stroke-width':2.4,'stroke-linecap':'round','pathLength':100,'stroke-dasharray':'0 100'},plate);
 }else if(id==='fish'){
  el('path',{d:glyph.fish,transform:'translate(0 3) scale(1.22)',stroke:'#e0f9ff',fill:'none',opacity:'.86','stroke-width':2.7,'stroke-linecap':'round','stroke-linejoin':'round'},g);
 }
 const b=document.createElement('button');b.dataset.station=id;b.className='river-button model-pad';
 b.style.left=at.x/SIZE.w*100+'%';b.style.top=at.y/SIZE.h*100+'%';
 panel.append(b);stationG[id]={g,tile,bar,b,price};
 b.addEventListener('click',()=>{goal={x:at.x,y:at.y};});
}
const workHalos=Object.fromEntries(Object.entries(workZones).map(([id,{points}])=>{
 const polygon=el('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#ffe396','stroke-width':3.5,'stroke-linejoin':'round',opacity:0,'data-work-active':id,'pointer-events':'none'},$('river-spots'));
 return [id,polygon];
}));
const feed=makeBelt(actors,'M480 476 L495 484 Q505 490 495 496 L403 548 Q398 552 389 547 L345 522','#7bcac7');
const checkout=makeBelt(actors,'M251 469 L184 431.5','#e5bb73');
const conveyors=[feed,checkout];
for(const belt of conveyors){
 belt.group.dataset.belt=belt===feed?'cutting':'sales';
 belt.item=use(belt===feed?'river-prey':'river-steak',belt.group);belt.last=-100;show(belt.group,false);
 belt.points=Array.from({length:51},(_,i)=>belt.track.getPointAtLength(belt.length*i/50));
}
const auto=makeRod(actors);auto.group.dataset.rod='mounted';pos(auto.group,453,453,1.03);show(auto.group,false);
const helpers=Object.entries(helperPosts).map(([id,h])=>{
 const g=el('g',{'data-helper':id},actors);show(g,false);
 const fallback=use('river-helper',g);
 const dockMark=el('g',{'data-helper-post':id},$('river-spots'));pos(dockMark,h.x,h.y);show(dockMark,false);
 el('path',{d:'M-24 2L1-12 25 2 0 16Z',fill:'#7498a6',opacity:.30},dockMark);
 el('path',{d:'M-21-2L1-14 23-2 0 11Z',fill:'#cee0df',stroke:'#668a99','stroke-width':1.5},dockMark);
 el('path',{d:'M-18-4L4 8M-11-8L11 4M-4-12L18 0',stroke:'#8aadae','stroke-width':1.15},dockMark);
 return {g,fallback,dockMark,id,h,fishing:null};
});
const helperById=Object.fromEntries(helpers.map(h=>[h.id,h]));
const buyersLayer=el('g',{'id':'camp-buyers'},actors);
const waiting=Array.from({length:BUYERS_MAX},(_,i)=>{
 const g=use('river-buyer',buyersLayer,{'data-waiting-buyer':i});
 const row=Math.floor(i/4),col=i%4;
 const x=129+col*18-row*14,y=415-col*10-row*8;
 pos(g,x,y,.68,1);return {g,x,y};
});
const exits=Array.from({length:7},(_,i)=>{
 const g=el('g',{'data-departing-buyer':i},buyersLayer);show(g,false);
 use('river-buyer',g);const pack=use('river-steak',g);pos(pack,-10,-22,.6);
 return {g,born:-100,lane:0};
});
function depart(){
 let slot=exits.find(o=>t-o.born>1.45)||exits.reduce((a,b)=>a.born<b.born?a:b);
 slot.born=t;slot.lane=s.sold%3;
}
function paintBuyers(){
 for(let i=0;i<waiting.length;i++){
  const w=waiting[i],visible=i<s.buyers&&onScreen(w.x,w.y,65);
  show(w.g,visible&&!painter.extra('buyer',w.x-22.5,w.y-42,45,45,w.x,w.y));
 }
 const visible=onScreen(126,433,150);
 for(const o of exits){
  const progress=(t-o.born)/1.45;
  const on=visible&&progress>=0&&progress<1;
  show(o.g,on);if(!on)continue;
  const {x,y,dx,dy}=exitStep(progress,o.lane),alpha=Math.min(1,(1-progress)*4);
  if(painter.add('parka',x,y,actorScale,direction8(dx,dy),walkFrame(progress*145,reduce))){
   painter.extra('fillet',x+1,y-16,12,9,x,y+.2,alpha);show(o.g,false);
  }else{pos(o.g,x,y,.53,-1);attr(o.g,'opacity',alpha.toFixed(2));}
 }
}
const counterPile=el('g',{},actors);
const tillPile=el('g',{'id':'market-cash'},actors);

const dockStand=el('g',{'data-world-id':'rodOut','data-raw-plinth':'','aria-hidden':'true'},actors);
dockStand.innerHTML=rawDockArt;show(dockStand,false);
const dockPile=el('g',{},actors);
const cutTrayArt=el('g',{'id':'cut-tray','aria-hidden':'true'},actors);
const cutter=el('g',{'data-cutter-phase':'idle'},actors);
el('path',{d:'M252 478l9-5 18 10v7l-9 5-18-10Z',fill:'#355963',stroke:'#a4c9c9','stroke-width':.85},cutter);
el('path',{d:'M252 478l9-5 18 10-9 5Z',fill:'#88b8b8',stroke:'#d9eeee','stroke-width':.75},cutter);
el('path',{d:'M255 479l6-3 14 8-6 3Z',fill:'#233d46'},cutter);
el('path',{d:'M254 484l15 8 8-4',fill:'none',stroke:'#638d96','stroke-width':1},cutter);
const cutLamp=el('path',{d:'M272 499l19 11v5l-19-11Z',fill:'#b7ffae',opacity:'.12'},cutter);
const cutWork=el('path',{d:'M276 482l11 6m-7-8 11 6m-7-8 11 6',fill:'none',
 stroke:'#edffee','stroke-width':1.4,'stroke-linecap':'round',opacity:'0'},cutter);
const loaded=el('g',{},actors);
const avatar=el('g',{id:'ice-player'},actors);
const avatarArt=use('river-fisher',avatar);
const back=el('g',{'id':'carried-fish'},actors);
const cashPile=el('g',{'id':'carried-cash'},actors);
const finishDialog=$('ice-complete'),orderBanner=$('ice-bulk-banner'),reopenOrder=$('ice-bulk-open');
const orderCrate=el('g',{'data-world-id':'market','data-order-crate':''},actors);show(orderCrate,false);pos(orderCrate,190,426);
el('path',{d:'M-17 0 0-10 16-1v12L0 21-17 11Z',fill:'#c6874e',stroke:'#73533e','stroke-width':1.05},orderCrate);
el('path',{d:'M0 9 16-1v12L0 21Z',fill:'#9e643a'},orderCrate);
el('path',{d:'M-17 0 0-10 16-1 0 9Z',fill:'#f0cd8a',stroke:'#805738','stroke-width':.9},orderCrate);
el('path',{d:'M-9-4 8 4 M-14-1 3 7 M-4-7 13 1',stroke:'#af754a','stroke-width':.8,opacity:.7},orderCrate);
el('path',{d:'M-6 6v11l5 3V9Zm12-2v13l5-3V1Z',fill:'#b7eee9',stroke:'#62988d','stroke-width':.55},orderCrate);
el('path',{d:'M0-19v12 M-4-17l8 8 M4-17l-8 8',stroke:'#d0fff4','stroke-width':1.7,'stroke-linecap':'round'},orderCrate);
let completionAt=Infinity,completed=false,bulk=null,stash=null,bulkResultAt=Infinity,marketStarted=false,bulkAttempts=0;
const runRecord=createRunRecord(),syncRun=bindRunHud(runRecord,$('run-clock'));
function trackMarket(){if(!marketStarted){marketStarted=true;runRecord.start();syncRun();metrics.attempt(1);}}
const cargo=makeCargoMotion();
const bases={
 dock:()=>({...spots.raw,z:spots.raw.y+8}),tray:()=>({...spots.packed,z:spots.packed.y+7}),
 counter:()=>counterSurface,till:()=>({...spots.cash,z:spots.cash.y+12}),
 bag:()=>handAnchors(p,heading).bag,ready:()=>handAnchors(p,heading).ready,wallet:()=>handAnchors(p,heading).wallet
};
const atCargo=(kind,key,i)=>{
 const base=bases[key](),point=cargoSlot(kind,base,i);
 if(key==='counter')return {...point,bx:point.x,z:counterFrontAt(point.x)+2};
 return {...point,bx:base.bx??base.x,z:base.z};
};
function ship(kind,from,fromCount,to,toCount,n){
 if(reduce||n<=0)return;
 const movingTo=typeof to==='string';
 for(let i=0;i<n;i++){
  const di=toCount+i,si=fromCount-n+i;
  const source=typeof from==='string'?atCargo(kind,from,si):from;
  cargo.add(kind,source,movingTo?atCargo(kind,to,di):to,t,i,{
   key:movingTo?to:null,slot:di,wait:i*Math.min(.048,.44/Math.max(1,n-1)),life:kind==='cash'?.31:.29
  });
 }
}
function stopInput(){
 goal=planned=null;route.length=0;keyDir={};moving=false;
 if(gesture)stop({pointerId:gesture.id},true);
}
function clearOrderAnimations(){
 stopInput();cargo.reset();cast=mounted=null;rodFire=t-3;nextCast=nextCut=t;lastCutAt=t-1;
 for(const f of fish){f.hook=null;f.back=0;f.hits=f.hp;}
 for(const helper of helpers)helper.fishing=null;
 for(const belt of conveyors)belt.last=-100;
 for(const f of fxPool)f.born=-100;
 notice='';until=0;
}
const bulkTimeBar=makeTimerBar();
function paintOrderPanel(){
 const active=bulk!==null;
 orderBanner.hidden=!active;
 reopenOrder.hidden=!completed||active||finishDialog.open;
 show(orderCrate,active);
 if(!active){bulkTimeBar(0,0);return;}
 bulkTimeBar(bulk.remaining,BULK_ORDER.seconds);
 const sec=Math.ceil(bulk.remaining);
 write($('ice-bulk-count'),bulk.delivered+' / '+BULK_ORDER.target);
 write($('ice-bulk-clock'),Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'));
 attr(orderBanner,'data-urgent',sec<=10);
 if($('ice-bulk-progress').value!==bulk.delivered)$('ice-bulk-progress').value=bulk.delivered;
}
function showOrderDialog(kind){
 if(finishDialog.open)return;
 stopInput();
 const achieved=bulk?.delivered??0,goalQty=BULK_ORDER.target;
 const ui={
  intro:['🎣','어시장 완성!',`마지막 도전! ${BULK_ORDER.seconds}초 안에 손질 생선 ${goalQty}개를 판매대의 특급 상자로 옮기세요. 자동 낚시와 손질은 그대로 작동하지만 납품은 직접 해야 해요. 원래 어시장 재고는 따로 보관해요.`,'특급 주문 시작'],
  won:['🏆','특급 주문 성공!',`손질 생선 ${goalQty}개를 모두 납품했어요. 남은 시간은 ${Math.ceil(bulk?.remaining??0)}초예요.`,'주문 다시 도전'],
  lost:['⏱','특급 주문 시간 초과',`손질 생선 ${goalQty}개 중 ${achieved}개를 납품했어요. ${goalQty-achieved}개가 더 필요했어요. 다음에는 파란 상자에 쌓인 생선을 한꺼번에 옮겨 보세요.`,'주문 다시 도전'],
 }[kind];
 write($('ice-order-deco'),ui[0]);write($('ice-complete-title'),ui[1]);write($('ice-order-copy'),ui[2]);
 write($('ice-order-go'),ui[3]);write($('ice-market-return'),kind==='intro'?'어시장에서 더 낚시하기':'어시장으로 돌아가기');
 if(kind==='intro')showRunRecord($('run-record'),{kind:'time',record:runRecord,summary:'어시장 업그레이드 완료'});
 else $('run-record').hidden=true;
 finishDialog.showModal();paintOrderPanel();
}
function enterBulkOrder(){
 if(!completed)return;
 if(bulkAttempts++)metrics.retry(2);metrics.attempt(2);
 if(!stash)stash={stock:stashMarketStock(s,t),p:{...p}};
 if(finishDialog.open)finishDialog.close();
 clearOrderAnimations();openOrderStock(s,t);
 p=nav.escape({...spawn});measureCamera();followCamera(0);
 bulk=startBulkOrder();bulkResultAt=Infinity;paintOrderPanel();
 lastDisplay='';render();
}
function returnToMarket(){
 if(finishDialog.open)finishDialog.close();
 if(stash){
  clearOrderAnimations();restoreMarketStock(s,stash.stock,t);p=nav.escape(stash.p);
  measureCamera();followCamera(0);stash=null;
 }
 bulk=null;bulkResultAt=Infinity;paintOrderPanel();
 lastDisplay='';render();
}
$('ice-order-go').addEventListener('click',enterBulkOrder);
$('ice-market-return').addEventListener('click',returnToMarket);
reopenOrder.addEventListener('click',()=>showOrderDialog('intro'));
finishDialog.addEventListener('cancel',e=>{e.preventDefault();returnToMarket();});
function fulfillOrder(){
 const held=s.ready.length,batch=handOffBulkOrder(bulk,s.ready,t);
 if(!batch)return;
 for(let i=0;!reduce&&i<batch;i++){
  const from=atCargo('fillet','ready',held-batch+i);
  const end={x:188+(i%3)*2,y:420+(i%2)*2,z:469,bx:188};
  cargo.add('fillet',from,end,t,i,{wait:i*.021,life:.27});
 }
 say(`특급 상자가 ${batch}개를 받았어요!`,.78);
 if(bulk.phase==='won'){metrics.clear(2);bulkResultAt=t+.48;stopInput();}
}
const cargoArtId={fish:'river-prey',fillet:'river-steak',cash:'river-note'};
function cargoSprite(kind,x,y,bx,z,scale=1,alpha=1){
 const {w,h}=cargoStyle[kind],sw=w*scale,sh=h*scale;
 return onScreen(x,y,64)?painter.extra(kind,x-sw/2,y-sh/2,sw,sh,bx,z,alpha):true;
}
function drawManualCutter(){
 const phase=cutterPhase(s.manualCuts,t);
 attr(cutter,'data-cutter-phase',phase);
 const working=phase==='working';
 attr(cutLamp,'opacity',working?'.92':phase==='idle'?'.12':'.51');
 attr(cutWork,'opacity',working?'.8':'0');
 if(!reduce&&working)attr(cutWork,'transform',`translate(${(Math.sin(t*46)*1.05).toFixed(2)} 0)`);
 if(reduce)return;
 let slot=s.cutTray.length;
 for(const job of s.manualCuts){
  const q=manualCutPose(job,t,atCargo('fillet','tray',slot));
  if(!q)continue;
  if(q.kind==='fillet')slot++;
  cargoSprite(q.kind,q.x,q.y,q.bx,q.z,q.scale,q.alpha);
 }
}

function say(s,howLong=1.4){notice=s;until=t+howLong;}
const fxPool=Array.from({length:18},()=>{
 const g=el('g',{'data-fx-slot':''},fxLayer);show(g,false);
 const item=use('river-note',g);
 const label=el('text',{y:-17,'text-anchor':'middle','font-size':18,'font-weight':900,stroke:'#243645','stroke-width':3,'paint-order':'stroke'},g);
 const ripple=el('ellipse',{rx:10,ry:6,fill:'none',stroke:'#c3f8ff','stroke-width':2.4},g);
 return {g,item,label,ripple,born:-100,life:0,kind:'none'};
});
function effect(kind,x,y,life){
 if(!onScreen(x,y,105))return null;
 const o=fxPool.find(f=>t-f.born>=f.life)||fxPool.reduce((a,b)=>a.born<b.born?a:b);
 o.x=x;o.y=y;o.life=life;o.born=t;o.kind=kind;o.from=o.to=null;
 show(o.item,kind==='item');show(o.label,kind==='label');show(o.ripple,kind==='splash'||kind==='payment');
 attr(o.ripple,'stroke',kind==='payment'?'#fee292':'#c3f8ff');
 return o;
}
function addFx(x,y,text,color='#fbffca',sprite=null,from=null,to=null){
 const o=effect(sprite?'item':'label',from?.x??x,from?.y??y,from ? .33 : .8);
 if(!o)return;
 o.from=from;o.to=to;
 if(sprite)attr(o.item,'href','#'+sprite);else{attr(o.label,'fill',color);write(o.label,text);}
}
function splash(x,y){if(!reduce)effect('splash',x,y,.6);}
function nearestFish(){
 let best,bestD=112;
 for(const f of fish){
  if(!always(f)||f.back||f.hook)continue;
  const d=dist(f,p);if(d<bestD){bestD=d;best=f;}
 }
 return best;
}
function rodCycle(){
 if(cast||!inRiver(p)||s.raw.length>=capacity(s)||t<nextCast)return;
 const f=nearestFish();if(!f)return;
 heading=direction8(f.x-p.x,f.y-p.y,heading);
 if(!startHook(f,'player',p,.46,f.hits===1))return;
 f.hits--;cast=f.hook;
 nextCast=t+.50;
}
function startHook(f,kind,at,duration,land=true){
 if(!f||f.hook||f.back)return false;
 const a={f,kind,land,from:{x:f.x,y:f.y},since:t,until:t+duration,at,heading:direction8(at.x-f.x,at.y-f.y,f.heading)};
 f.hook=a;splash(f.x,f.y);return true;
}
function closeFish(at){
 let prey=null,near=155;
 for(const f of fish){
  if(!always(f)||f.back||f.hook)continue;
  const d=dist(f,at);if(d<near){near=d;prey=f;}
 }return prey;
}
function hookedFish(a){
 const u=clamp((t-a.since)/(a.until-a.since),0,1),r=a.land?reelProgress(u):0;
 const to=a.kind==='player'?p:a.at;
 const f=a.f;
 const x=a.from.x+(to.x-a.from.x)*r+(reduce?0:Math.sin(u*31)*1.4);
 const y=a.from.y+(to.y-a.from.y)*r- (reduce?0:(Math.sin(r*Math.PI)*22+r*13));
 return {x,y,u,face:a.heading,f};
}
function anchorRope(a,tip){
 const z=hookedFish(a),h=fishMouth(z.face),size=fishSize(z.f);
 ropes.push([tip,{x:z.x+h.x*size,y:z.y+h.y*size},z.u]);
}
const fishSize=f=>f.i===5?1.17:.65+(f.i%5)*.071;
function dock(){
 if(!(s.bought.rod||s.bought.helper)||!marked('rodOut'))return;
 const had=s.raw.length,stock=s.dock.length,n=pickUpFromDock(s);
 if(n){ship('fish','dock',stock,'bag',had,n);say('보관함의 생선을 실었어요.',.9);}
}
function perform(){
 const atWork=workAt(p),atCut=atWork==='cut',atSell=atWork==='sell';
 rodCycle();dock();
 if(atCut&&!marked('cutOut')&&t>=nextCut){
  nextCut=t+.23;
  if(s.raw.length&&beginManualCut(s,t,atCargo('fish','bag',s.raw.length-1))){
   lastCutAt=t;
   say('생선이 손질기로 들어가요.',.85);
  }
 }
 if(marked('cutOut')&&t-lastCutAt>.48&&s.cutTray.length){
  const start=s.cutTray.length,end=s.ready.length,packed=pickUpFromCutter(s);
  if(packed){ship('fillet','tray',start,'ready',end,packed);say('손질품 '+packed+'개를 실었어요.',.85);}
 }
 if(marked('cashOut')&&s.marketCash){
  const start=cashStackSize(s.marketCash),end=cashStackSize(s.cash),value=collectCash(s);
  ship('cash','till',start,'wallet',end,cashStackSize(s.cash)-end);
  say('판매대에서 '+value+'코인을 수거했어요.',1);
 }
 const ready=s.ready.length,have=s.counter.length;
 if(atSell&&!marked('cashOut')){
  if(bulk?.phase==='active')fulfillOrder();
  else if(!bulk&&deliver(s)){
   ship('fillet','ready',ready,'counter',have,ready-s.ready.length);
   say('손님들이 값을 치르는 중이에요.',1.15);
  }
 }
 const at=buildingKeys.find(k=>openForPayment(s,k)&&dist(p,stations[k])<stations[k].r);
 if(at&&openForPayment(s,at)&&s.cash>0){
  if(build?.id!==at)build={id:at,next:t+.14};
  if(t>=build.next){
   build.next=t+.11;
   const before=cashStackSize(s.cash),from=atCargo('cash','wallet',Math.max(0,before-1));
   const {spent,built}=contribute(s,at,t);
   if(spent){
    const q=stations[at];
    ship('cash',from,1,{x:q.x,y:q.y-2},0,1);
    if(!reduce)effect('payment',q.x,q.y,.37);
    if(built){if(buildingKeys.every(k=>s.bought[k])&&!completed){runRecord.finish();syncRun();completionAt=t+.64;}build=null;if(['rod','belt','sellBelt'].includes(at))rebuildWalkway();addFx(q.x,q.y,'설치!', '#c3ff9b');say(q.title+' 가동!',1.3);}
   }
  }
 }else build=null;
 for(const event of machines(s,t,eventBatch)){
  if(Array.isArray(event)){
   depart();
   const after=cashStackSize(s.marketCash),before=cashStackSize(s.marketCash-event[1]);
   ship('cash',{x:129,y:399,z:414},1,'till',before,after-before);
  }else if(event==='belt')feed.last=t;
  else if(event==='sellBelt')checkout.last=t;
  else if(event==='cut-done')ship('fillet',{x:303,y:491,z:523},1,'tray',s.cutTray.length-1,1);
  else if(event==='sell-done'&&s.counter.length)ship('fillet',{x:184,y:426,z:447},1,'counter',s.counter.length-1,1);
  else if(event==='rod'){
   rodFire=t;const f=closeFish({x:515,y:380});
   if(startHook(f,'rod',{x:475,y:465},.62))mounted=f.hook;
   else {s.rodHaul=0;s.rodDue=t+.25;}
  }else if(helperPosts[event]){
   const actor=helperById[event],h=actor.h;
   const f=closeFish({x:h.tx,y:h.ty});
   if(startHook(f,event,h,.79))actor.fishing=f.hook;
   else {delete s.helperHauls[event];s[event+'Due']=t+.29;}
  }else if(event.startsWith('land:')){
   const k=event.slice(5),a=k==='rod'?mounted:helperById[k]?.fishing;
   const h=helperById[k]?.h;
   const from=a?hookedFish(a):k==='rod'?{x:453,y:446}:h?{x:h.x,y:h.y-13}:null;
   if(from)ship('fish',from,1,'dock',s.dock.length-1,1);
  }
 }
}
function stats(){
 const key=[s.cash,s.raw.length,s.ready.length,s.cutTray.length,s.marketCash,s.dock.length,s.sold,notice,until>t,
  bulk?.delivered,bulk&&Math.ceil(bulk.remaining),bulk?.phase,...buildingKeys.map(k=>s.bought[k]?-1:(s.paid?.[k]||0))].join('|');if(key===lastDisplay)return;lastDisplay=key;
 write(HUD.cash,s.cash);write(HUD.bag,s.raw.length+'/'+capacity(s));write(HUD.ready,s.ready.length);
 const next=buildingKeys.find(k=>openForPayment(s,k));
 paintOrderPanel();
 if(bulk){
  const hint=s.ready.length?'판매대의 특급 상자에 납품':s.cutTray.length?'파란 상자에서 손질품 수거':s.raw.length?'직접 손질하면 더 빨라요':'파란 상자에 손질품이 쌓여요';
  write(HUD.goal,hint);write(HUD.notice,until>t?notice:'자동 손질기는 계속 작동해요. 납품은 직접 옮기세요.');
 }else{
 const hint=s.raw.length?'손질대에 생선 맡기기':s.ready.length?'판매대에 손질품 놓기':s.marketCash?'판매대 옆 통에서 대금 수거':s.cutTray.length?'파란 상자에서 손질품 수거':next&&openForPayment(s,next)?'다음 시설 · '+stations[next].title:s.bought.belt?'자동 손질 중':'얼음 물길';
 write(HUD.goal,hint);write(HUD.notice,until>t?notice:next?`💵 ${s.cash} / ${balance(s,next)}`:'어시장 완성!');
 }
 for(const [k,{b,price,g}] of Object.entries(stationG)){
  const a=stations[k];
  const revealed=(!a.requires||!!s.bought[a.requires])&&(k!=='rodOut'||s.bought.rod||s.bought.helper);
  show(g,revealed);b.hidden=!revealed||!!s.bought[k];
  if(price)write(price,s.bought[k]?'✓':balance(s,k));
  attr(b,'aria-label',a.title+(a.cost&&!s.bought[k]?' '+balance(s,k)+'코인':''));
  b.toggleAttribute('data-build',!!a.cost);b.toggleAttribute('data-ready',openForPayment(s,k)&&s.cash>0);b.toggleAttribute('data-bought',!!s.bought[k]);
 }

}
const stackCache=new WeakMap();
function drawStack(group,key,kind,n){
 let pool=stackCache.get(group);
 if(!pool){pool={nodes:[],count:0};stackCache.set(group,pool);}
 let fallback=0;
 for(let i=0;i<n;i++){
  if(cargo.hidden(key,i,t))continue;
  const q=atCargo(kind,key,i);
  if(!cargoSprite(kind,q.x,q.y,q.bx,q.z)){
   const node=pool.nodes[fallback]??(pool.nodes[fallback]=use(cargoArtId[kind],group));
   pos(node,q.x,q.y,cargoStyle[kind].w/({fish:62,fillet:32,cash:30}[kind]));show(node,true);fallback++;
  }
 }
 for(let i=fallback;i<pool.count;i++)show(pool.nodes[i],false);
 pool.count=fallback;attr(group,'data-count',n);
}
function paintEquipment(){
 paintBuyers();
 for(const belt of conveyors){
  const on=s.bought[belt===feed?'belt':'sellBelt'];
  show(belt.group,on);if(!on)continue;
  const phase=clamp((t-belt.last)/(belt===feed ? .72 : .76),0,1);
  const showItem=phase<1&&!reduce;
  let fallback=false;
  if(showItem){
   const point=belt.points[Math.floor(50*phase)],fish=belt===feed;
   fallback=!cargoSprite(fish?'fish':'fillet',point.x,point.y-4,point.x,point.y+2);
   if(fallback)pos(belt.item,point.x,point.y-4,fish?.5:.72);
  }
  show(belt.item,fallback);
  attr(belt.slats,'d',belt.phases[showItem?Math.floor(phase*12)%5:0]);
 }
 const rodOn=s.bought.rod&&onScreen(480,425,120);
 show(auto.group,rodOn);
 if(rodOn){
  const delta=t-rodFire,bend=reduce||delta>.57?0:Math.sin(delta/.57*Math.PI)*13;
  const [px,py]=ROD_GEOMETRY.pivot,[tx,ty]=ROD_GEOMETRY.tip,r=bend*Math.PI/180;
  const tipX=px+Math.cos(r)*(tx-px)-Math.sin(r)*(ty-py),tipY=py+Math.sin(r)*(tx-px)+Math.cos(r)*(ty-py);
  attr(auto.arm,'transform',`rotate(${bend.toFixed(1)} ${px} ${py})`);
  show(auto.line,false);show(auto.bobber,false);
  if(mounted)anchorRope(mounted,{x:453+tipX*1.03,y:453+tipY*1.03});
 }
 for(const actor of helpers){
  const {g,fallback,dockMark,id,h,fishing}=actor;
  const hired=s.bought[id];
  show(dockMark,hired);
  if(!hired)continue;
  const k=clamp((t-s.hireTimes[id])/2.6,0,1);
  const x=257+(h.x-257)*k,y=340+(h.y-340)*k;
  const visible=onScreen(x,y,85);show(g,visible);if(visible){
   pos(g,x,y,.64);
   const heading=k<1?direction8(h.x-257,h.y-340):fishing?direction8(fishing.from.x-h.x,fishing.from.y-h.y):direction8(h.tx-h.x,h.ty-h.y);
   const row=k<1?walkFrame(k*112,reduce):fishing?castRow((t-fishing.since)/(fishing.until-fishing.since)):0;
   show(fallback,!painter.add('helper',x,y,actorScale,heading,row));
   if(fishing){const tip=rodTip('helper',heading,row);anchorRope(fishing,{x:x+tip.x*actorScale,y:y+tip.y*actorScale});}
  }
 }

}
function render(){
 painter.begin(sceneRect,viewport,camera);ropes.length=0;
 const activeWork=workAt(p);
 pos(avatar,p.x,p.y);attr(avatarArt,'transform',`scale(${.54*face} .54)`);
 const row=cast?castRow((t-cast.since)/(cast.until-cast.since)):moving?walkFrame(stride,reduce):0;
 show(avatarArt,!painter.add('parka',p.x,p.y,actorScale,heading,row));
 if(cast){const tip=rodTip('parka',heading,row);anchorRope(cast,{x:p.x+tip.x*actorScale,y:p.y+tip.y*actorScale});}
 drawStack(back,'bag','fish',s.raw.length);
 drawStack(cashPile,'wallet','cash',cashStackSize(s.cash));
 drawStack(loaded,'ready','fillet',s.ready.length);
 drawStack(counterPile,'counter','fillet',s.counter.length);
 drawStack(tillPile,'till','cash',cashStackSize(s.marketCash));
 drawStack(cutTrayArt,'tray','fillet',s.cutTray.length);
 show(dockStand,s.bought.rod||s.bought.helper);
 drawStack(dockPile,'dock','fish',s.dock.length);
 cargo.render(t,o=>o.key?atCargo(o.kind,o.key,o.slot):null,cargoSprite);

 paintEquipment();
 drawManualCutter();
 target=inRiver(p)?nearestFish():null;
 for(const f of fish){
  const z=f.hook?hookedFish(f.hook):{x:f.x,y:f.y,face:f.heading??2};
  const a=schools[f.i],visible=always(f)&&!f.back&&onScreen(z.x,z.y,82);
  show(a.g,visible);if(!visible)continue;
  const scale=fishSize(f);
  pos(a.g,z.x,z.y,scale);
  show(a.sprite,!painter.add('fish',z.x,z.y,scale,z.face,swimFrame(t,f.phase,reduce)));
  attr(a.sprite,'transform',`scale(${f.face} 1)`);
  attr(a.ring,'opacity',f.hook?.16:f===target?.61:.19);
  show(a.bar,f===target||f.hits!==f.hp);
  attr(a.life,'width',Math.max(0,46*f.hits/f.hp));
 }
 for(const [id,halo] of Object.entries(workHalos)){
  const hasCargo=id==='cut'?s.raw.length||s.cutTray.length:s.ready.length||s.counter.length;
  attr(halo,'opacity',activeWork===id?(hasCargo ? .96 : .48):0);
 }
 for(const [k,o] of Object.entries(stationG)){
  if(!o.tile)continue;
  show(o.tile.parentNode,!s.bought[k]);
  const near=dist(p,stations[k])<stations[k].r;
  attr(o.tile,'stroke',near?'#ffde9c':openForPayment(s,k)&&s.cash>0?'#a9e3be':'#dec79b');
  const cost=stations[k].cost;
  attr(o.bar,'stroke-dasharray',cost&&!s.bought[k]?`${(100*(1-balance(s,k)/cost)).toFixed(1)} 100`:'0 100');
 }
 for(const o of fxPool){
  const factor=(t-o.born)/o.life,active=factor>=0&&factor<1;
  show(o.g,active);if(!active)continue;
  if(o.kind==='splash'||o.kind==='payment'){
   pos(o.g,o.x,o.y);attr(o.ripple,'rx',(10+factor*27).toFixed(1));attr(o.ripple,'ry',(6+factor*14).toFixed(1));
  }else if(o.from){
   pos(o.g,o.from.x+(o.to.x-o.from.x)*factor,o.from.y+(o.to.y-o.from.y)*factor-(reduce?0:Math.sin(factor*Math.PI)*27),.43);
  }else pos(o.g,o.x,o.y-(reduce?0:37*factor));
  attr(o.g,'opacity',(1-Math.max(0,(factor-.64)/.36)).toFixed(2));
 }
 painter.finish(ropes);stats();
}
const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
window.addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(moves[k]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();trackMarket();keyDir[k]=moves[k];goal=null;}});
window.addEventListener('keyup',e=>delete keyDir[e.key.length===1?e.key.toLowerCase():e.key]);
function world(e){const hit=pointOnMap(e.clientX,e.clientY,map.getBoundingClientRect());return snap(hit.x,hit.y);}
$('ice').addEventListener('pointerdown',e=>{
 if(e.button!==0||gesture||e.target.closest('a,[data-order-action]'))return;
 e.preventDefault();
 const landmark=e.target.closest('[data-station],[data-plot],[data-world-id],[data-fish]');
 const place=landmark?.getAttribute('data-station')||landmark?.getAttribute('data-plot')||landmark?.getAttribute('data-world-id');
 gesture={id:e.pointerId,station:{market:'sell',hire:'helper'}[place]||place,fish:landmark?.getAttribute('data-fish'),ox:e.clientX,oy:e.clientY,x:0,y:0,drag:false};$('ice').setPointerCapture?.(e.pointerId);
});
$('ice').addEventListener('pointermove',e=>{
 const a=gesture;if(!a||a.id!==e.pointerId)return;
 const dx=e.clientX-a.ox,dy=e.clientY-a.oy,len=Math.hypot(dx,dy);
 if(len<8&&!a.drag)return;
 a.drag=true;trackMarket();goal=null;
 const rect=map.getBoundingClientRect(), wx=dx*SIZE.w/rect.width, wy=dy*SIZE.h/rect.height;
 const l=Math.hypot(wx,wy);a.x=wx/Math.max(l,1);a.y=wy/Math.max(l,1);
 stick.hidden=false;stick.style.left=a.ox+'px';stick.style.top=a.oy+'px';knob.style.transform=`translate(${dx*19/Math.max(19,len)}px,${dy*19/Math.max(19,len)}px)`;
});
function stop(e,bail){
 const a=gesture;if(!a||e.pointerId!==a.id)return;
 if(!bail)trackMarket();
 if(!a.drag&&!bail){goal=world(e);
  if(stations[a.station])goal=stations[a.station];
  if(a.fish!=null&&fish[+a.fish])goal={x:fish[+a.fish].x,y:fish[+a.fish].y};
  if(!a.station&&a.fish==null){const at=buildingKeys.filter(k=>openForPayment(s,k)).map(k=>stations[k]).find(z=>dist(z,goal)<z.r);if(at)goal={x:at.x,y:at.y};}}
 gesture=null;stick.hidden=true;
}
$('ice').addEventListener('pointerup',e=>stop(e,false));
for(const ev of ['pointercancel','lostpointercapture'])$('ice').addEventListener(ev,e=>stop(e,true));
for(const kind of ['contextmenu','selectstart','dragstart'])$('ice').addEventListener(kind,e=>e.preventDefault());
window.addEventListener('blur',()=>{if(gesture)stop({pointerId:gesture.id},true);keyDir={};});
let frameId=0,lastDraw=-100,fishTick=-100;
function frame(now){
 if(finishDialog.open){last=null;frameId=requestAnimationFrame(frame);return;}
 const dt=last===null?0:Math.min(.05,Math.max(0,(now-last)/1000));last=now;t+=dt;
 if(bulk?.phase==='active'&&tickBulkOrder(bulk,dt)==='lost'){
  metrics.fail(2,'timeout');bulkResultAt=t;stopInput();
 }
 if(bulk&&bulk.phase!=='active'&&t>=bulkResultAt){
  bulkResultAt=Infinity;render();showOrderDialog(bulk.phase);frameId=requestAnimationFrame(frame);return;
 }
 let x=gesture?.x||0,y=gesture?.y||0;
 for(const [dx,dy] of Object.values(keyDir)){x+=dx;y+=dy;}
 const old=p;
 if(Math.hypot(x,y)>.1){p=nav.step(p,snap(p.x+x*140,p.y+y*140),dt);planned=null;}
 else if(goal){
  if(planned!==goal){planned=goal;route=nav.route(p,goal);}
  if(route.length){
   p=nav.step(p,route[0],dt,false);
   if(dist(p,route[0])<1.5)route.shift();
  }else goal=planned=null;
 }
 const step=dist(old,p);moving=step>.13;
 if(moving){heading=direction8(p.x-old.x,p.y-old.y,heading);stride+=step;}
 if(Math.abs(old.x-p.x)>.18)face=old.x>p.x?-1:1;
 if(t-fishTick>=1/30){
  fishTick=t;
  for(const f of fish){
   if(f.back&&t>=f.back)f.back=0;
   if(f.back||f.hook)continue;
   const q=fishAt(species[f.i],t);
   f.heading=direction8((q.x-f.x)*10,(q.y-f.y)*10,f.heading??(q.face>0?2:6));
   f.x=q.x;f.y=q.y;f.face=q.face;
  }
 }
 perform();
 for(const f of fish){
  const a=f.hook;
  if(!a||t<a.until)continue;
  f.hook=null;
  if(a.kind==='player'){
   const from=hookedFish(a),index=s.raw.length;
   cast=null;
   if(a.land&&haul(s,f)){
    ship('fish',from,1,'bag',index,1);
    f.back=t+2.05;f.hits=f.hp;addFx(p.x,p.y,'+1','#ffed9c');
    say('잡았어요! 등에 싣고 손질대로 가요.',1.1);
   }else if(f.hits===0)f.hits=f.hp;
  }else{
   f.back=t+1.6;f.hits=f.hp;
   if(a.kind==='rod')mounted=null;else helperById[a.kind].fishing=null;
  }
 }
 if(!completed&&t>=completionAt){
  completed=true;metrics.clear(1);metrics.finish(true);showOrderDialog('intro');
 }
 if(now-lastDraw>=1000/DRAW_RATE-2){
  followCamera(Math.min(.08,Math.max(0,(now-lastDraw)/1000)));render();lastDraw=now;
 }
 frameId=requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelAnimationFrame(frameId);frameId=0;last=null;}
 else if(!frameId){lastDraw=-100;frameId=requestAnimationFrame(frame);}
});
render();frameId=requestAnimationFrame(frame);
