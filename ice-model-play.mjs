import {makeIceCanvas} from './ice-model-canvas.mjs?v=18';
import {makeBelt,makeRod,ROD_GEOMETRY} from './ice-machinery-art.mjs?v=19';
import {cameraTarget,smoothCamera,pointOnMap} from './ice-follow-camera.mjs?v=18';
import {workAt,workZones} from './ice-workzones.mjs?v=19';
import {balance,openForPayment,cashStackSize,contribute} from './ice-model-wallet.mjs?v=19';
import {direction8,walkFrame,swimFrame} from './ice-model-sprites.mjs?v=17';
import {riverSvg} from './ice-river-art.mjs?v=19';
import {SIZE,stations,buildingKeys,helperPosts,BUYERS_MAX,STOCK_MAX,spawn,species,fresh,clamp,dist,inRiver,fishAt,nextPoint,snap,capacity,haul,process,pickUpFromCutter,pickUpFromDock,collectCash,spots,deliver,machines} from './ice-river-rules.mjs?v=19';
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
const backdrop=el('image',{width:640,height:800,href:'./ice-map-19.webp','data-static-map':''},staticArt);
backdrop.addEventListener('error',()=>{staticArt.innerHTML=svg;},{once:true});
const hot=el('g',{fill:'transparent','pointer-events':'all'},$('river-spots'));
for(const [id,shape] of Object.entries({cashOut:'87,427 105,418 126,431 125,447 106,459 86,448',cutOut:'244,510 262,501 281,512 282,528 263,538 245,529',hire:'203,288 227,249 294,271 296,334 254,355 202,330',market:'107,435 200,383 232,401 232,415 141,467 107,448',cut:'239,475 263,462 357,514 357,524 332,538 239,485'})){
 el('polygon',{points:shape,'data-world-id':id},hot);
}
const s=fresh(),fish=species.map((f,i)=>({...f,i,hits:f.hp,back:0,...fishAt(f,0)}));
let p={...spawn},goal=null,keyDir={},face=1,t=0,last=null,moving=false,nextCast=0,nextCut=0,target=null,build=null,notice='',until=0,cast=null,lastDisplay='';
let gesture=null,heading=0,stride=0,rodFire=-3,lastCutAt=-100;
const marked=(id)=>dist(p,stations[id])<=stations[id].r;
const eventBatch=[];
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
const schools=fish.map(f=>{
 const g=el('g',{'data-fish':f.i},actors);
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
  tile=el('rect',{x:-27,y:-27,width:54,height:54,rx:3.4,fill:'#554037',stroke:'#fff3d5','stroke-width':2.4},plate);
  el('rect',{x:-23,y:-23,width:46,height:46,rx:2,fill:'none',stroke:'#d8aa8b','stroke-width':'.8',opacity:'.5'},plate);
  el('path',{d:glyph[id]??(id==='sellBelt'?glyph.belt:glyph.helper),transform:'translate(0 -10)',stroke:'#fff6dd',fill:'none','stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round'},plate);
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
const feed=makeBelt(actors,'M481 478 L491 484 Q501 490 490 497 L391 553 Q382 558 374 553 L342 535','#7bcac7');
const checkout=makeBelt(actors,'M248 478 L202 452 Q195 448 188 452 L174 460','#e5bb73');
const conveyors=[feed,checkout];
for(const belt of conveyors){
 belt.group.dataset.belt=belt===feed?'cutting':'sales';
 belt.item=use('river-steak',belt.group);belt.last=-100;show(belt.group,false);
 belt.points=Array.from({length:51},(_,i)=>belt.track.getPointAtLength(belt.length*i/50));
}
const auto=makeRod(actors);auto.group.dataset.rod='mounted';pos(auto.group,453,453,1.03);show(auto.group,false);
const helpers=Object.entries(helperPosts).map(([id,h],i)=>{
 const g=el('g',{'data-helper':id},actors);show(g,false);
 const fallback=use('river-helper',g);
 const dockMark=el('g',{'data-helper-post':i+1},$('river-spots'));pos(dockMark,h.x,h.y);show(dockMark,false);
 el('path',{d:'M-24 2L1-12 25 2 0 16Z',fill:'#7498a6',opacity:.30},dockMark);
 el('path',{d:'M-21-2L1-14 23-2 0 11Z',fill:'#cee0df',stroke:'#668a99','stroke-width':1.5},dockMark);
 el('path',{d:'M-18-4L4 8M-11-8L11 4M-4-12L18 0',stroke:'#8aadae','stroke-width':1.15},dockMark);
 el('circle',{cx:19,cy:-8,r:9,fill:'#306d75',stroke:'#dbf5ee','stroke-width':1.5},dockMark);
 const digit=el('text',{x:19,y:-8,fill:'#f7ffd3','font-size':11,'font-weight':900,'text-anchor':'middle','dominant-baseline':'central'},dockMark);digit.textContent=i+1;
 const rod=el('path',{d:'M0-35Q8-49 21-49',fill:'none',stroke:'#395662','stroke-width':3,'stroke-linecap':'round'},g);
 const line=el('path',{stroke:'#fffffa','stroke-width':1.8,'stroke-linecap':'round',fill:'none'},$('river-fx'));
 const bob=el('circle',{r:3.2,fill:'#ffad54',stroke:'#fffafd','stroke-width':1.45},$('river-fx'));
 const roster=document.createElement('button');roster.type='button';roster.hidden=true;
 roster.textContent='🎣'+(i+1);roster.setAttribute('aria-label','강가 동료 '+(i+1)+' 위치로 이동');
 roster.addEventListener('click',()=>{goal={x:h.x,y:h.y};});
 $('ice-helper-roster').append(roster);
 return {g,fallback,dockMark,rod,line,bob,roster,i,id,h,lastCatch:-100,fish:null,hookX:h.tx,hookY:h.ty};
});
const helperById=Object.fromEntries(helpers.map(h=>[h.id,h]));
const buyersLayer=el('g',{'id':'camp-buyers'},actors);
const waiting=Array.from({length:BUYERS_MAX},(_,i)=>{
 const g=use('river-fisher',buyersLayer,{'data-waiting-buyer':i});
 const row=Math.floor(i/4),col=i%4;
 pos(g,129+col*18-row*14,415-col*10-row*8,.51,1);return g;
});
const exits=Array.from({length:7},(_,i)=>{
 const g=el('g',{'data-departing-buyer':i},buyersLayer);show(g,false);
 use('river-fisher',g);const pack=use('river-steak',g);pos(pack,-10,-22,.6);
 return {g,born:-100,lane:0};
});
function depart(){
 let slot=exits.find(o=>t-o.born>1.45)||exits.reduce((a,b)=>a.born<b.born?a:b);
 slot.born=t;slot.lane=s.sold%3;
}
function paintBuyers(){
 for(let i=0;i<waiting.length;i++)show(waiting[i],i<s.buyers);
 const visible=onScreen(126,433,150);
 for(const o of exits){
  const progress=(t-o.born)/1.45;
  const on=visible&&progress<1;
  show(o.g,on);if(!on)continue;
  const x=118-progress*103,y=424+progress*58+o.lane*6;
  pos(o.g,x,y+(reduce?0:Math.sin(t*24)*1.4),.53,-1);
  attr(o.g,'opacity',Math.min(1,(1-progress)*4).toFixed(2));
 }
}
const counterPile=el('g',{},actors);
const tillPile=el('g',{'id':'market-cash'},actors);

const dockPile=el('g',{},actors);
const cutTrayArt=el('g',{'id':'cut-tray','aria-hidden':'true'},actors);
const cutter=el('path',{d:'M278 482l13 7-7 4-13-7Z',fill:'#d8f3fc',stroke:'#354c58','stroke-width':2},actors);
const loaded=el('g',{},actors);
const avatar=el('g',{id:'ice-player'},actors);
const avatarArt=use('river-fisher',avatar);
const back=el('g',{},avatar);

const cashPile=el('g',{'id':'carried-cash'},avatar);
const line=el('path',{stroke:'#eeffff','stroke-width':2.4,fill:'none','stroke-linecap':'round'},fxLayer);
const diamond=el('circle',{r:3.8,fill:'#ffcf7a',stroke:'#fff','stroke-width':1.2},fxLayer);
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
 show(o.item,kind==='item');show(o.label,kind==='label');show(o.ripple,kind==='splash');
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
 if(!inRiver(p)||s.raw.length>=capacity(s)||t<nextCast)return;
 const f=nearestFish();if(!f)return;
 heading=direction8(f.x-p.x,f.y-p.y,heading);
 nextCast=t+.43;cast={until:t+.22,x:f.x,y:f.y};
 f.hits--;
 if(f.hits>0){addFx(f.x,f.y,'✧','#d9fbff');return;}
 if(haul(s,f)){
  f.back=t+2.05;f.hits=f.hp;addsFrom(f,p);
  say('잡았어요! 등에 싣고 손질대로 가요.',1.1);
 }
}
function addsFrom(from,to){splash(from.x,from.y);addFx(0,0,'',undefined,'river-prey',{x:from.x,y:from.y},{x:to.x,y:to.y-18});addFx(to.x,to.y,'+1','#ffed9c');}
function dock(){
 if((s.bought.rod||s.bought.helper)&&marked('rodOut')&&pickUpFromDock(s)){
  addFx(0,0,'',undefined,'river-prey',spots.raw,{x:p.x,y:p.y-20});
  say('보관함의 생선을 실었어요.',.9);
 }
}
function perform(){
 const atWork=workAt(p),atCut=atWork==='cut',atSell=atWork==='sell';
 rodCycle();dock();
 if(atCut&&!marked('cutOut')&&t>=nextCut){nextCut=t+.23;if(process(s)){lastCutAt=t;addFx(0,0,'',undefined,'river-steak',{x:p.x,y:p.y-24},spots.packed);say('손질품은 파란 상자에 쌓여요.',.85);}}
 if(marked('cutOut')&&t-lastCutAt>.48&&s.cutTray.length){
  const packed=pickUpFromCutter(s);
  if(packed){
   addFx(0,0,'',undefined,'river-steak',spots.packed,{x:p.x,y:p.y-24});
   say('손질품 '+packed+'개를 실었어요.',.85);
  }
 }
 if(marked('cashOut')&&s.marketCash){
  const value=collectCash(s);addFx(0,0,'',undefined,'river-note',spots.cash,{x:p.x+12,y:p.y-30});
  say('판매대에서 '+value+'코인을 수거했어요.',1);
 }
 if(atSell&&!marked('cashOut')&&deliver(s)){say('손님들이 값을 치르는 중이에요.',1.15);addFx(stations.sell.x,stations.sell.y,'판매!', '#fbf39b');}
 const at=buildingKeys.find(k=>openForPayment(s,k)&&dist(p,stations[k])<stations[k].r);
 if(at&&openForPayment(s,at)&&s.cash>0){
  if(build?.id!==at)build={id:at,next:t+.14};
  if(t>=build.next){
   build.next=t+.11;
   const {spent,built}=contribute(s,at,t);
   if(spent){
    const q=stations[at];
    addFx(0,0,'',undefined,'river-note',{x:p.x+11,y:p.y-42},{x:q.x,y:q.y+4});
    if(built){build=null;addFx(q.x,q.y,'설치!', '#c3ff9b');say(q.title+' 가동!',1.3);}
   }
  }
 }else build=null;
 for(const event of machines(s,t,eventBatch)){
  if(Array.isArray(event)){
   depart();
   addFx(0,0,'',undefined,'river-note',{x:142,y:420},spots.cash);
  }else if(event==='belt')feed.last=t;
  else if(event==='sellBelt')checkout.last=t;
  else if(event==='rod'){rodFire=t;splash(512,372);}
  else if(helperPosts[event]){
   const actor=helperById[event];actor.lastCatch=t;
   let prey=null,best=96;
   for(const f of fish){
    if(!always(f)||f.back||f.hook||!inRiver(f))continue;
    const d=Math.hypot(f.x-actor.h.tx,f.y-actor.h.ty);
    if(d<best){best=d;prey=f;}
   }
   actor.fish=prey;
   if(prey)prey.hook=event;
   actor.hookX=prey?.x??actor.h.tx;actor.hookY=prey?.y??actor.h.ty;
  }else if(event.startsWith('land:')){
   const actor=helperById[event.slice(5)];
   if(actor){addFx(0,0,'',undefined,'river-prey',{x:actor.h.x,y:actor.h.y-23},{x:478,y:470});}
  }
 }
}
function stats(){
 const key=[s.cash,s.raw.length,s.ready.length,s.cutTray.length,s.marketCash,s.dock.length,s.sold,notice,until>t,...buildingKeys.map(k=>s.bought[k]?-1:(s.paid?.[k]||0))].join('|');if(key===lastDisplay)return;lastDisplay=key;
 write(HUD.cash,s.cash);write(HUD.bag,s.raw.length+'/'+capacity(s));write(HUD.ready,s.ready.length);
 const next=buildingKeys.find(k=>openForPayment(s,k));
 const hint=s.raw.length?'손질대에 생선 맡기기':s.ready.length?'판매대에 손질품 놓기':s.marketCash?'판매대 옆 통에서 대금 수거':s.cutTray.length?'파란 상자에서 손질품 수거':next&&openForPayment(s,next)?'다음 시설 · '+stations[next].title:s.bought.belt?'자동 손질 중':'얼음 물길';
 write(HUD.goal,hint);write(HUD.notice,until>t?notice:next?`💵 ${s.cash} / ${balance(s,next)}`:'어시장 완성!');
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
function stack(group,id,n,x,y,size=.35,dy=5){
 let pool=stackCache.get(group);
 if(!pool){pool={nodes:[],count:0};stackCache.set(group,pool);}
 if(n!==pool.count){
  for(let i=pool.nodes.length;i<n;i++){
   const a=use(id,group);pos(a,i%2?1:-1,-i*dy,size);
   pool.nodes.push(a);show(a,false);
  }
  for(let i=Math.min(n,pool.count);i<Math.max(n,pool.count);i++)show(pool.nodes[i],i<n);
  pool.count=n;group.dataset.count=n;
 }
 pos(group,x,y);
}
function paintEquipment(){
 paintBuyers();
 for(const belt of conveyors){
  const on=s.bought[belt===feed?'belt':'sellBelt'];
  show(belt.group,on);if(!on)continue;
  const phase=clamp((t-belt.last)/(belt===feed ? .72 : .76),0,1);
  const showItem=phase<1&&!reduce;
  show(belt.item,showItem);
  if(showItem){
   const point=belt.points[Math.floor(50*phase)];
   pos(belt.item,point.x,point.y,.59);
  }
  attr(belt.rollers,'stroke-dashoffset',showItem?(-9.7*phase).toFixed(1):0);
 }
 const rodOn=s.bought.rod&&onScreen(480,425,120);
 show(auto.group,rodOn);
 if(rodOn){
  const delta=t-rodFire,bend=reduce||delta>.57?0:Math.sin(delta/.57*Math.PI)*13;
  const [px,py]=ROD_GEOMETRY.pivot,[tx,ty]=ROD_GEOMETRY.tip,r=bend*Math.PI/180;
  const tipX=px+Math.cos(r)*(tx-px)-Math.sin(r)*(ty-py),tipY=py+Math.sin(r)*(tx-px)+Math.cos(r)*(ty-py);
  const bx=63+bend*.36,by=-84+(reduce?0:Math.sin(t*3)*1.5)+bend*.27;
  attr(auto.arm,'transform',`rotate(${bend.toFixed(1)} ${px} ${py})`);
  attr(auto.line,'d',`M${tipX.toFixed(1)} ${tipY.toFixed(1)}Q${(bx-6).toFixed(1)} ${(by-8).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`);
  pos(auto.bobber,bx,by);
 }
 for(const actor of helpers){
  const {g,fallback,line,bob,dockMark,rod,roster,id,h,lastCatch}=actor;
  const hired=s.bought[id];
  if(roster.hidden===hired)roster.hidden=!hired;
  show(dockMark,hired);
  if(!hired){show(line,false);show(bob,false);continue;}
  const k=clamp((t-s.hireTimes[id])/2.6,0,1);
  const x=257+(h.x-257)*k,y=340+(h.y-340)*k;
  const visible=onScreen(x,y,85);show(g,visible);if(visible){
   pos(g,x,y,.71);
   const heading=k<1?direction8(h.x-257,h.y-340):direction8(h.tx-h.x,h.ty-h.y);
   show(fallback,!painter.add('helper',x,y,.71,heading,k<1?walkFrame(k*112,reduce):0));
   show(rod,k===1);
  }
  const active=visible&&k===1;show(line,active);show(bob,active);
  if(active){
   const since=t-lastCatch;
   const movingHook=since>=0&&since<.65;
   const pull=movingHook?clamp((since-.28)/.39,0,1):0;
   const targetX=movingHook?actor.hookX:h.tx,targetY=movingHook?actor.hookY:h.ty;
   const bx=targetX+(h.x+17-targetX)*pull,by=targetY+(h.y-30-targetY)*pull;
   attr(line,'d',`M${h.x+14} ${h.y-35} Q${(bx+h.x+14)/2} ${Math.min(by,h.y-35)-13} ${bx.toFixed(1)} ${by.toFixed(1)}`);
   attr(bob,'cx',bx.toFixed(1));attr(bob,'cy',by.toFixed(1));
  }
 }

}
function render(){
 painter.begin(sceneRect,viewport,camera);
 const activeWork=workAt(p);
 pos(avatar,p.x,p.y);attr(avatarArt,'transform',`scale(${.75*face} .75)`);
 const firing=cast&&cast.until>t;
 show(avatarArt,!painter.add('parka',p.x,p.y,1,heading,firing&&!reduce?Math.min(11,9+Math.floor((.22-cast.until+t)*15)):moving?walkFrame(stride,reduce):0));
 const theta=heading*Math.PI/4;
 stack(back,'river-prey',Math.min(12,s.raw.length),-Math.sin(theta)*12,-30-Math.cos(theta)*6,.38,5.5);
 const rearView=heading>=3&&heading<=5;
 if(rearView){if(back.nextSibling!==cashPile)avatar.insertBefore(back,cashPile);}
 else if(back.nextSibling!==avatarArt)avatar.insertBefore(back,avatarArt);
 stack(cashPile,'river-note',cashStackSize(s.cash),-Math.sin(theta)*19+(Math.sin(theta)>.3?-12:15),-24-Math.cos(theta)*12,.8,5.8);
 stack(loaded,'river-steak',Math.min(12,s.ready.length),p.x+12,p.y-25,.43,5.5);
 stack(counterPile,'river-steak',Math.min(7,s.counter.length),159,431,.44,4);
 stack(tillPile,'river-note',Math.min(8,cashStackSize(s.marketCash)),spots.cash.x,spots.cash.y,.55,4);
 stack(cutTrayArt,'river-steak',Math.min(10,s.cutTray.length),spots.packed.x,spots.packed.y,.49,4);
 stack(dockPile,'river-prey',Math.min(10,s.dock.length),spots.raw.x,spots.raw.y,.41,5);

 paintEquipment();
 attr(cutter,'transform',activeWork==='cut'&&s.raw.length&&!reduce?`translate(0 ${(Math.sin(t*25)*4).toFixed(1)})`:'');
 target=inRiver(p)?nearestFish():null;
 for(const f of fish){
  const a=schools[f.i],visible=always(f)&&!f.back&&onScreen(f.x,f.y,82);
  show(a.g,visible);if(!visible)continue;
  const scale=f.i===5?1.35:.71+(f.i%5)*.080;
  pos(a.g,f.x,f.y,scale);
  show(a.sprite,!painter.add('fish',f.x,f.y,scale,f.heading??2,swimFrame(t,f.phase,reduce)));
  attr(a.sprite,'transform',`scale(${f.face} 1)`);
  attr(a.ring,'opacity',f===target?.95:.45);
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
  attr(o.tile,'stroke',near?'#fdea89':openForPayment(s,k)&&s.cash>0?'#d9ffa9':'#fff4d9');
  const cost=stations[k].cost;
  attr(o.bar,'stroke-dasharray',cost&&!s.bought[k]?`${(100*(1-balance(s,k)/cost)).toFixed(1)} 100`:'0 100');
 }
 show(line,!!cast&&cast.until>t);show(diamond,!!cast&&cast.until>t);
 if(cast&&cast.until>t){attr(line,'d',`M${p.x} ${p.y-35} Q${(p.x+cast.x)/2} ${Math.min(cast.y,p.y)-57} ${cast.x} ${cast.y}`);attr(diamond,'cx',cast.x);attr(diamond,'cy',cast.y);}
 for(const o of fxPool){
  const factor=(t-o.born)/o.life,active=factor>=0&&factor<1;
  show(o.g,active);if(!active)continue;
  if(o.kind==='splash'){
   pos(o.g,o.x,o.y);attr(o.ripple,'rx',(10+factor*27).toFixed(1));attr(o.ripple,'ry',(6+factor*14).toFixed(1));
  }else if(o.from){
   pos(o.g,o.from.x+(o.to.x-o.from.x)*factor,o.from.y+(o.to.y-o.from.y)*factor-(reduce?0:Math.sin(factor*Math.PI)*27),.43);
  }else pos(o.g,o.x,o.y-(reduce?0:37*factor));
  attr(o.g,'opacity',(1-Math.max(0,(factor-.64)/.36)).toFixed(2));
 }
 painter.finish();stats();
}
const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
window.addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(moves[k]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();keyDir[k]=moves[k];goal=null;}});
window.addEventListener('keyup',e=>delete keyDir[e.key.length===1?e.key.toLowerCase():e.key]);
function world(e){const hit=pointOnMap(e.clientX,e.clientY,map.getBoundingClientRect());return snap(hit.x,hit.y);}
$('ice').addEventListener('pointerdown',e=>{
 if(e.button!==0||gesture||e.target.closest('a,.ice-helper-roster'))return;
 e.preventDefault();
 const landmark=e.target.closest('[data-station],[data-plot],[data-world-id],[data-fish]');
 const place=landmark?.getAttribute('data-station')||landmark?.getAttribute('data-plot')||landmark?.getAttribute('data-world-id');
 gesture={id:e.pointerId,station:{market:'sell',hire:'helper'}[place]||place,fish:landmark?.getAttribute('data-fish'),ox:e.clientX,oy:e.clientY,x:0,y:0,drag:false};$('ice').setPointerCapture?.(e.pointerId);
});
$('ice').addEventListener('pointermove',e=>{
 const a=gesture;if(!a||a.id!==e.pointerId)return;
 const dx=e.clientX-a.ox,dy=e.clientY-a.oy,len=Math.hypot(dx,dy);
 if(len<8&&!a.drag)return;
 a.drag=true;goal=null;
 const rect=map.getBoundingClientRect(), wx=dx*SIZE.w/rect.width, wy=dy*SIZE.h/rect.height;
 const l=Math.hypot(wx,wy);a.x=wx/Math.max(l,1);a.y=wy/Math.max(l,1);
 stick.hidden=false;stick.style.left=a.ox+'px';stick.style.top=a.oy+'px';knob.style.transform=`translate(${dx*19/Math.max(19,len)}px,${dy*19/Math.max(19,len)}px)`;
});
function stop(e,bail){
 const a=gesture;if(!a||e.pointerId!==a.id)return;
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
 const dt=last===null?0:Math.min(.05,Math.max(0,(now-last)/1000));last=now;t+=dt;
 let x=gesture?.x||0,y=gesture?.y||0;
 for(const [dx,dy] of Object.values(keyDir)){x+=dx;y+=dy;}
 const old=p;
 if(Math.hypot(x,y)>.1)p=nextPoint(p,snap(p.x+x*140,p.y+y*140),dt);
 else if(goal){p=nextPoint(p,goal,dt);if(dist(p,goal)<1.5)goal=null;}
 const step=dist(old,p);moving=step>.13;
 if(moving){heading=direction8(p.x-old.x,p.y-old.y,heading);stride+=step;}
 if(Math.abs(old.x-p.x)>.18)face=old.x>p.x?-1:1;
 if(t-fishTick>=1/30){
  fishTick=t;
  for(const f of fish){
   if(f.back&&t>=f.back)f.back=0;
   if(f.back)continue;
   const q=fishAt(species[f.i],t);
   f.heading=direction8((q.x-f.x)*10,(q.y-f.y)*10,f.heading??(q.face>0?2:6));
   f.x=q.x;f.y=q.y;f.face=q.face;
  }
 }
 perform();
 for(const a of helpers){
  const delta=t-a.lastCatch;
  if(delta>=.54&&delta<1&&a.fish){
   a.fish.hook=null;a.fish.back=t+1.7;a.fish=null;
   splash(a.hookX,a.hookY);
   addFx(0,0,'',undefined,'river-prey',{x:a.hookX,y:a.hookY},{x:a.h.x,y:a.h.y-28});
   addFx(a.h.x,a.h.y,'+1','#d5ffb8');
  }else if(delta>=.54&&delta<1&&!a.fish&&a.shownCatch!==a.lastCatch){
   splash(a.hookX,a.hookY);
   addFx(0,0,'',undefined,'river-prey',{x:a.hookX,y:a.hookY},{x:a.h.x,y:a.h.y-28});
   addFx(a.h.x,a.h.y,'+1','#d5ffb8');
  }
  if(delta>=.54&&delta<1)a.shownCatch=a.lastCatch;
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
