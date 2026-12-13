import {cameraTarget,smoothCamera,pointOnMap} from './ice-follow-camera.mjs?v=15';
import {workAt,workZones} from './ice-workzones.mjs?v=14';
import {balance,openForPayment,cashStackSize,contribute} from './ice-model-wallet.mjs?v=12';
import {direction8,walkFrame,swimFrame,modelLayer} from './ice-model-sprites.mjs?v=12';
import {riverSvg} from './ice-river-art.mjs?v=15';
import {SIZE,stations,spawn,species,fresh,clamp,dist,inRiver,fishAt,nextPoint,snap,capacity,haul,process,pickUpFromCutter,deliver,machines} from './ice-river-rules.mjs?v=14';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
const el=(name,attrs={},parent)=>{const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n;};
const attr=(n,k,v)=>{v=String(v);if(n.getAttribute(k)!==v)n.setAttribute(k,v);};
const write=(n,s)=>{s=String(s);if(n.textContent!==s)n.textContent=s;};
const pos=(n,x,y,s=1,face=1)=>attr(n,'transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s*face} ${s})`);
const use=(id,parent,attrs={})=>el('use',{href:'#'+id,...attrs},parent);
const show=(n,on)=>attr(n,'display',on?'inline':'none');
const map=$('river-map'),stage=$('ice-stage'),view=$('ice-camera'),panel=$('river-actions'),actors=$('river-actors'),fxLayer=$('river-fx');
$('river-art').innerHTML=riverSvg();
const s=fresh(),fish=species.map((f,i)=>({...f,i,hits:f.hp,back:0,...fishAt(f,0)}));
let p={...spawn},goal=null,keyDir={},face=1,t=0,last=null,moving=false,nextCast=0,nextCut=0,target=null,build=null,notice='',until=0,fx=[],cast=null,lastDisplay='';
let gesture=null,heading=0,stride=0,rodFire=-3,beltMoved=-3;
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
 const model=modelLayer('fish',g,sprite);
 const bar=el('g',{},g);
 el('rect',{x:-24,y:-49,width:48,height:6,rx:3,fill:'#173c54',stroke:'#effaff','stroke-width':1},bar);
 const life=el('rect',{x:-23,y:-48,width:46,height:4,rx:2,fill:'#80f361'},bar);
 return {g,ring,sprite,bar,life,model};
});
const stationG={};
const glyph={
 fish:'M-13 3 Q-12-10 0-9 L11 0 M7 1 L11 0 10-4 M3 6q5 4 9 0',
 cut:'M-13 6 L2-9 9-2 -6 7Z M8-3 14-7',
 sell:'M-12-5h24v10h-24z M-7-5v10 M4-2q5-2 4 2t-4 2',
 rod:'M-10 6h20 M-5 6v-8l16-10 m0 0 2 3v8 m0 0 q-4 5-7 0',
 belt:'M-12-6h24v12h-24z M-7-6v12 M0-6v12 M7-6v12',
 helper:'M-12 8q1-10 10-10t12 10 M-7-6a5 5 0 1 0 0-10 5 5 0 0 0 0 10 M4-7a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
};
for(const [id,at] of Object.entries(stations)){
 const g=el('g',{'data-plot':id},$('river-spots'));
 pos(g,at.x,at.y);
 // Artwork already identifies the working areas; no floating station labels.
 // The purchase stamp lives in the same isometric plane as the floor square.
 let tile=null,price=null,bar=null;
 if(at.cost){
  const plate=el('g',{'data-floor-pad':'true',transform:'matrix(.87 .49 -.87 .49 0 0)'},g);
  el('rect',{x:-27,y:-22,width:54,height:54,rx:4,fill:'#a17b67',opacity:'.55'},plate);
  tile=el('rect',{x:-27,y:-27,width:54,height:54,rx:3.4,fill:'#554037',stroke:'#fff3d5','stroke-width':2.4},plate);
  el('rect',{x:-23,y:-23,width:46,height:46,rx:2,fill:'none',stroke:'#d8aa8b','stroke-width':'.8',opacity:'.5'},plate);
  el('path',{d:glyph[id],transform:'translate(0 -10)',stroke:'#fff6dd',fill:'none','stroke-width':3,'stroke-linejoin':'round','stroke-linecap':'round'},plate);
  const note=use('river-note',plate);
  pos(note,-13,14,.62);
  price=el('text',{x:7,y:14,'text-anchor':'middle','dominant-baseline':'central',fill:'#fff9e5','font-size':16,'font-weight':900,stroke:'#332d2a','stroke-width':1.4,'paint-order':'stroke'},plate);
  bar=el('path',{d:'M-20 22H20',fill:'none',stroke:'#90f268','stroke-width':2.4,'stroke-linecap':'round','pathLength':100,'stroke-dasharray':'0 100'},plate);
 }else if(id==='fish'){
  el('path',{d:glyph.fish,transform:'translate(0 3) scale(1.22)',stroke:'#e0f9ff',fill:'none',opacity:'.86','stroke-width':2.7,'stroke-linecap':'round','stroke-linejoin':'round'},g);
 }
 const b=document.createElement('button');b.dataset.station=id;b.className='river-button model-pad';
 b.style.left=at.x/SIZE.w*100+'%';b.style.top=at.y/SIZE.h*100+'%';
 panel.append(b);stationG[id]={tile,bar,b,price};
 b.addEventListener('click',()=>{goal={x:at.x,y:at.y};});
}
const workHalos=Object.fromEntries(Object.entries(workZones).map(([id,{points}])=>{
 const polygon=el('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#ffe396','stroke-width':3.5,'stroke-linejoin':'round',opacity:0,'data-work-active':id,'pointer-events':'none'},$('river-spots'));
 return [id,polygon];
}));
const conveyor=el('g',{},actors);
el('path',{d:'M457 472L514 507Q533 520 516 535L447 580Q429 591 407 577L304 527',stroke:'#4b3434','stroke-width':26,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},conveyor);
el('path',{d:'M457 472L514 507Q533 520 516 535L447 580Q429 591 407 577L304 527',stroke:'#98938d','stroke-width':18,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},conveyor);
el('path',{d:'M457 472L514 507Q533 520 516 535L447 580Q429 591 407 577L304 527',stroke:'#3a3a42','stroke-width':16,'stroke-dasharray':'2 10',fill:'none'},conveyor);
const beltPath=conveyor.querySelector('path'),beltLength=beltPath.getTotalLength();
const beltOn=use('river-steak',conveyor);
const auto=el('g',{},actors),aide=el('g',{},actors);
const autoModel=modelLayer('rod',auto,use('river-tool',auto));
const aideModel=modelLayer('helper',aide,use('river-helper',aide));
const counterPile=el('g',{},actors);

const dockPile=el('g',{},actors);
const cutTrayArt=el('g',{'id':'cut-tray','aria-hidden':'true'},actors);
const cutter=el('path',{d:'M269 486l21-10 6 3-21 11Z',fill:'#d8f3fc',stroke:'#354c58','stroke-width':2},actors);
const loaded=el('g',{},actors);
const avatar=el('g',{id:'ice-player'},actors);
const avatarArt=use('river-fisher',avatar);
const back=el('g',{},avatar);
const heroModel=modelLayer('parka',avatar,avatarArt);
const cashPile=el('g',{'id':'carried-cash'},avatar);
const line=el('path',{stroke:'#eeffff','stroke-width':2.4,fill:'none','stroke-linecap':'round'},fxLayer);
const diamond=el('circle',{r:3.8,fill:'#ffcf7a',stroke:'#fff','stroke-width':1.2},fxLayer);
function say(s,howLong=1.4){notice=s;until=t+howLong;}
function addFx(x,y,text,color='#fbffca',sprite=null,from=null,to=null){
 if(fx.length>=24){fx[0].g.remove();fx.shift();}
 const g=el('g',{},fxLayer); 
 if(sprite){use(sprite,g);}
 else{const m=el('text',{y:-17,'text-anchor':'middle','font-size':18,'font-weight':900,fill:color,stroke:'#243645','stroke-width':3,'paint-order':'stroke'},g);m.textContent=text;}
 fx.push({g,born:t,x,y,from,to});
}
function splash(x,y){
 if(reduce)return;
 const g=el('g',{},fxLayer);
 const ripple=el('ellipse',{rx:10,ry:6,fill:'none',stroke:'#c3f8ff','stroke-width':2.4},g);
 const droplets=Array.from({length:5},(_,i)=>el('circle',{r:1.9+i%2,fill:'#d8fcff'},g));
 fx.push({g,born:t,x,y,ripple,droplets});
}
function nearestFish(){
 const reachable=fish.filter(f=>always(f)&&!f.back&&dist(f,p)<=112);
 reachable.sort((a,b)=>dist(a,p)-dist(b,p));
 return reachable[0];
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
 const at=stations.rod;
 if(s.bought.rod&&!s.bought.belt&&s.dock.length&&dist(p,at)<at.r+8){
  while(s.dock.length&&s.raw.length<capacity(s))s.raw.push(s.dock.shift());
  if(s.raw.length) say('자동 낚싯대가 잡은 물고기를 실었어요.',.9);
 }
}
function perform(){
 const atWork=workAt(p),atCut=atWork==='cut',atSell=atWork==='sell';
 rodCycle();dock();
 if(atCut&&t>=nextCut){nextCut=t+.23;if(process(s)){addFx(0,0,'',undefined,'river-steak',{x:p.x,y:p.y-24},{x:295,y:501});say('물고기를 손질했어요. 판매대로 옮겨요.',.85);}}
 if(atCut&&s.cutTray.length){
  const packed=pickUpFromCutter(s);
  if(packed){
   addFx(0,0,'',undefined,'river-steak',{x:290,y:500},{x:p.x,y:p.y-24});
   say('손질품 '+packed+'개를 실었어요.',.85);
  }
 }
 if(atSell&&deliver(s)){say('손님들이 값을 치르는 중이에요.',1.15);addFx(stations.sell.x,stations.sell.y,'판매!', '#fbf39b');}
 const at=['rod','belt','helper'].find(k=>dist(p,stations[k])<stations[k].r);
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
 for(const event of machines(s,t)){
  if(Array.isArray(event)){addFx(0,0,'',undefined,'river-note',{x:179,y:434},{x:p.x+12,y:p.y-30});if(atSell)addFx(p.x,p.y-6,'+'+event[1],'#b9f994');}
  else if(event==='belt')beltMoved=t;
  else if(event==='rod'||event==='helper'){
   if(event==='rod')rodFire=t;
   const a=stations.rod;
   addFx(0,0,'',undefined,'river-prey',{x:a.x+15,y:a.y-30},{x:a.x+27,y:a.y});
  }
 }
}
function stats(){
 const key=JSON.stringify([s.cash,s.raw.length,s.ready.length,s.cutTray.length,s.dock.length,s.bought,s.paid,s.sold,notice,until>t]);if(key===lastDisplay)return;lastDisplay=key;
 write($('ice-cash'),s.cash);write($('ice-bag'),s.raw.length+'/'+capacity(s));write($('ice-ready'),s.ready.length);
 let next=s.bought.helper?null:!s.bought.rod?'rod':!s.bought.belt?'belt':'helper';
 const hint=s.raw.length?'손질 준비':s.ready.length?'판매 준비':s.cutTray.length?'손질대에 '+s.cutTray.length+'개 대기':next&&openForPayment(s,next)?'다음 시설 · '+stations[next].title:s.bought.belt?'자동 손질 중':'얼음 물길';
 write($('river-goal'),hint);write($('river-notice'),until>t?notice:next?`💵 ${s.cash} / ${balance(s,next)}`:'어시장 완성!');
 for(const [k,{b,price}] of Object.entries(stationG)){
  const a=stations[k];
  if(price)write(price,s.bought[k]?'✓':balance(s,k));
  attr(b,'aria-label',a.title+(a.cost&&!s.bought[k]?' '+balance(s,k)+'코인':''));
  b.toggleAttribute('data-build',!!a.cost);b.toggleAttribute('data-ready',openForPayment(s,k)&&s.cash>0);b.toggleAttribute('data-bought',!!s.bought[k]);
 }

}
function stack(group,id,n,x,y,size=.35,dy=5){
 const k=id+':'+n;
 if(group.dataset.stack!==k){group.dataset.stack=k;group.replaceChildren();
 for(let i=0;i<n;i++){const a=use(id,group);pos(a,i%2?1:-1,-i*dy,size);}
 }
 pos(group,x,y);
}
function render(){
 const activeWork=workAt(p);
 pos(avatar,p.x,p.y);attr(avatarArt,'transform',`scale(${.75*face} .75)`);
 const firing=cast&&cast.until>t;
 heroModel.frame(heading,firing&&!reduce?Math.min(11,9+Math.floor((.22-cast.until+t)*15)):moving?walkFrame(stride,reduce):0);
 const theta=heading*Math.PI/4;
 stack(back,'river-prey',Math.min(12,s.raw.length),-Math.sin(theta)*12,-30-Math.cos(theta)*6,.38,5.5);
 const rearView=heading>=3&&heading<=5;
 if(rearView){if(back.nextSibling!==cashPile)avatar.insertBefore(back,cashPile);}
 else if(back.nextSibling!==heroModel.node)avatar.insertBefore(back,heroModel.node);
 stack(cashPile,'river-note',cashStackSize(s.cash),-Math.sin(theta)*19+(Math.sin(theta)>.3?-12:15),-24-Math.cos(theta)*12,.8,5.8);
 stack(loaded,'river-steak',Math.min(12,s.ready.length),p.x+12,p.y-25,.43,5.5);
 stack(counterPile,'river-steak',Math.min(8,s.counter.length),168,428,.51,5);
 stack(cutTrayArt,'river-steak',Math.min(10,s.cutTray.length),290,500,.56,5);
 stack(dockPile,'river-prey',Math.min(10,s.dock.length),477,470,.39,7);

 show(conveyor,s.bought.belt);show(auto,s.bought.rod);show(aide,s.bought.helper);
 if(s.bought.belt){
  show(beltOn,!!s.dock.length&&s.cutTray.length<24);
  const at=beltPath.getPointAtLength(beltLength*clamp((t-beltMoved)/.72,0,1));
  pos(beltOn,at.x,at.y,.58);
 }
 if(s.bought.rod){
  pos(auto,453,453,1.03);autoModel.frame(0,!reduce&&t-rodFire<.55?Math.floor((t-rodFire)/.55*11):0);
 }
 if(s.bought.helper){
  const motion=t*.84;
  pos(aide,454+19*Math.cos(motion),392+10*Math.sin(motion),.67);
  aideModel.frame(direction8(-19*Math.sin(motion),10*Math.cos(motion)),walkFrame(t*33,reduce));
 }
 attr(cutter,'transform',activeWork==='cut'&&s.raw.length&&!reduce?`translate(0 ${(Math.sin(t*25)*4).toFixed(1)})`:'');
 target=inRiver(p)?nearestFish():null;
 for(const f of fish){
  const a=schools[f.i];show(a.g,always(f)&&!f.back);if(!always(f)||f.back)continue;
  const q=fishAt(species[f.i],t),ahead=fishAt(species[f.i],t+.12);
  Object.assign(f,q);
  a.model.frame(direction8(ahead.x-q.x,ahead.y-q.y,q.face>0?2:6),swimFrame(t,f.phase,reduce));

  pos(a.g,f.x,f.y,f.i===5?1.51:.76+(f.i%5)*.088);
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
 for(let i=fx.length-1;i>=0;i--){
  const o=fx[i],d=(t-o.born)/(o.from?.33:.8);
  if(d>=1){o.g.remove();fx.splice(i,1);continue;}
  if(o.ripple){
   pos(o.g,o.x,o.y);
   attr(o.ripple,'rx',10+d*27);attr(o.ripple,'ry',6+d*14);
   o.droplets.forEach((drop,i)=>{
    attr(drop,'cx',(i-2)*d*13);attr(drop,'cy',-Math.sin(d*Math.PI)*(20+i*3)+d*6);
   });
  }else if(o.from)pos(o.g,o.from.x+(o.to.x-o.from.x)*d,o.from.y+(o.to.y-o.from.y)*d-(reduce?0:Math.sin(d*Math.PI)*27),.38+.10*d);
  else pos(o.g,o.x,o.y-(reduce?0:37*d),1);
  attr(o.g,'opacity',1-Math.max(0,(d-.68)/.32));
 }
 stats();
}
const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
window.addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(moves[k]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();keyDir[k]=moves[k];goal=null;}});
window.addEventListener('keyup',e=>delete keyDir[e.key.length===1?e.key.toLowerCase():e.key]);
function world(e){const hit=pointOnMap(e.clientX,e.clientY,map.getBoundingClientRect());return snap(hit.x,hit.y);}
$('ice').addEventListener('pointerdown',e=>{
 if(e.button!==0||gesture||e.target.closest('a,button,.ice-guidance,.ice-hud,.ice-title'))return;
 const landmark=e.target.closest('[data-plot],[data-world-id],[data-fish]');
 const place=landmark?.getAttribute('data-plot')||landmark?.getAttribute('data-world-id');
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
  const at=Object.entries(stations).find(([id,z])=>!workZones[id]&&dist(z,goal)<z.r)?.[1];if(at)goal={x:at.x,y:at.y};}
 gesture=null;stick.hidden=true;
}
$('ice').addEventListener('pointerup',e=>stop(e,false));
for(const ev of ['pointercancel','lostpointercapture'])$('ice').addEventListener(ev,e=>stop(e,true));
window.addEventListener('blur',()=>{if(gesture)stop({pointerId:gesture.id},true);keyDir={};});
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
 for(const f of fish)if(f.back&&t>=f.back)f.back=0;
 perform();render();followCamera(dt);requestAnimationFrame(frame);
}
render();requestAnimationFrame(frame);
