import {riverSvg} from './ice-river-art.mjs?v=11';
import {SIZE,stations,spawn,species,fresh,clamp,dist,inRiver,fishAt,nextPoint,snap,capacity,haul,process,deliver,canBuild,buy,machines} from './ice-river-rules.mjs?v=11';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg';
const el=(name,attrs={},parent)=>{const n=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent?.append(n);return n;};
const attr=(n,k,v)=>{v=String(v);if(n.getAttribute(k)!==v)n.setAttribute(k,v);};
const write=(n,s)=>{s=String(s);if(n.textContent!==s)n.textContent=s;};
const pos=(n,x,y,s=1,face=1)=>attr(n,'transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s*face} ${s})`);
const use=(id,parent,attrs={})=>el('use',{href:'#'+id,...attrs},parent);
const show=(n,on)=>attr(n,'display',on?'inline':'none');
const map=$('river-map'),stage=$('ice-stage'),panel=$('river-actions'),actors=$('river-actors'),fxLayer=$('river-fx');
$('river-art').innerHTML=riverSvg();
const s=fresh(),fish=species.map((f,i)=>({...f,i,hits:f.hp,back:0,...fishAt(f,0)}));
let p={...spawn},goal=null,keyDir={},face=1,t=0,last=null,moving=false,nextCast=0,nextCut=0,target=null,build=null,lastBuild='',cashVisual=0,notice='',until=0,fx=[],cast=null,lastDisplay='';
let gesture=null;
const stick=$('river-stick'),knob=stick.querySelector('i');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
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
for(const [id,at] of Object.entries(stations)){
 const g=el('g',{'data-plot':id},$('river-spots'));
 pos(g,at.x,at.y);
 const tile=el('polygon',{points:'-36,-2 -5,-23 36,-2 5,20',fill:id==='fish'?'#337b9d':'#60463a',stroke:'#fff4d9','stroke-width':2.2,'stroke-linejoin':'round',opacity:id==='fish'?.57:.92},g);
 const bar=el('path',{d:'M-16 7 L16 7',fill:'none',stroke:'#91f46b','stroke-width':4,'stroke-linecap':'round','pathLength':100,'stroke-dasharray':'0 100'},g);
 const b=document.createElement('button');b.dataset.station=id;b.className='river-button';
 b.style.left=at.x/SIZE.w*100+'%';b.style.top=(at.y+11)/SIZE.h*100+'%';
 const span=document.createElement('span');b.append(span);panel.append(b);stationG[id]={tile,bar,b,span};
 b.addEventListener('click',()=>{goal={x:at.x,y:at.y}; say(at.title+'로 이동',.7);});
}
const conveyor=el('g',{},actors);
el('path',{d:'M457 472L514 507Q533 520 516 535L447 580Q429 591 407 577L304 527',stroke:'#4b3434','stroke-width':26,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},conveyor);
el('path',{d:'M457 472L514 507Q533 520 516 535L447 580Q429 591 407 577L304 527',stroke:'#98938d','stroke-width':18,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},conveyor);
el('path',{d:'M457 472L514 507Q533 520 516 535L447 580Q429 591 407 577L304 527',stroke:'#3a3a42','stroke-width':16,'stroke-dasharray':'2 10',fill:'none'},conveyor);
const beltOn=use('river-steak',conveyor); const auto=use('river-tool',actors);const aide=use('river-helper',actors);
const counterPile=el('g',{},actors);
const cashPile=el('g',{},actors);
const dockPile=el('g',{},actors);
const cutter=el('path',{d:'M269 486l21-10 6 3-21 11Z',fill:'#d8f3fc',stroke:'#354c58','stroke-width':2},actors);
const loaded=el('g',{},actors);
const avatar=el('g',{id:'ice-player'},actors);
const avatarArt=use('river-fisher',avatar); const back=el('g',{},avatar);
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
function nearestFish(){
 const reachable=fish.filter(f=>always(f)&&!f.back&&dist(f,p)<=112);
 reachable.sort((a,b)=>dist(a,p)-dist(b,p));
 return reachable[0];
}
function rodCycle(){
 if(!inRiver(p)||s.raw.length>=capacity(s)||t<nextCast)return;
 const f=nearestFish();if(!f)return;
 nextCast=t+.43;cast={until:t+.22,x:f.x,y:f.y};
 f.hits--;
 if(f.hits>0){addFx(f.x,f.y,'✧','#d9fbff');return;}
 if(haul(s,f)){
  f.back=t+2.05;f.hits=f.hp;addsFrom(f,p);
  say('잡았어요! 등에 싣고 손질대로 가요.',1.1);
 }
}
function addsFrom(from,to){addFx(0,0,'',undefined,'river-prey',{x:from.x,y:from.y},{x:to.x,y:to.y-18});addFx(to.x,to.y,'+1','#ffed9c');}
function dock(){
 const at=stations.rod;
 if(s.bought.rod&&!s.bought.belt&&s.dock.length&&dist(p,at)<at.r+8){
  while(s.dock.length&&s.raw.length<capacity(s))s.raw.push(s.dock.shift());
  if(s.raw.length) say('자동 낚싯대가 잡은 물고기를 실었어요.',.9);
 }
}
function perform(){
 const atCut=dist(p,stations.cut)<stations.cut.r,atSell=dist(p,stations.sell)<stations.sell.r;
 rodCycle();dock();
 if(atCut&&t>=nextCut){nextCut=t+.23;if(process(s)){addFx(0,0,'',undefined,'river-steak',{x:p.x,y:p.y-24},{x:295,y:501});say('물고기를 손질했어요. 판매대로 옮겨요.',.85);}}
 if(atSell&&deliver(s)){say('손님들이 값을 치르는 중이에요.',1.15);addFx(stations.sell.x,stations.sell.y,'판매!', '#fbf39b');}
 const at=['rod','belt','helper'].find(k=>dist(p,stations[k])<stations[k].r);
 if(at!==lastBuild&&(!at||canBuild(s,at))){lastBuild='';}
 if(at&&at!==lastBuild&&canBuild(s,at)){
  if(build?.id!==at)build={id:at,start:t};
  if(t-build.start>=.53&&buy(s,at,t)){
   lastBuild=at;build=null;addFx(stations[at].x,stations[at].y,'설치!', '#c3ff9b');say(stations[at].title+'가 가동돼요!',2);
  }
 }else build=null;
 for(const event of machines(s,t)){
  if(Array.isArray(event)){cashVisual=t+.8;addFx(0,0,'',undefined,'river-note',{x:179,y:434},{x:155,y:470});if(atSell)addFx(p.x,p.y-6,'+'+event[1],'#b9f994');}
  else if(event==='rod'||event==='helper'||event==='belt'){
   const a=stations.rod;addFx(0,0,'',undefined,event==='belt'?'river-steak':'river-prey',{x:a.x+(event==='belt'?25:15),y:a.y-30},{x:event==='belt'?310:a.x+27,y:event==='belt'?507:a.y});
  }
 }
}
function stats(){
 const key=JSON.stringify([s.cash,s.raw.length,s.ready.length,s.dock.length,s.bought,s.sold,notice,until>t]);if(key===lastDisplay)return;lastDisplay=key;
 write($('ice-cash'),s.cash);write($('ice-bag'),s.raw.length+'/'+capacity(s));write($('ice-ready'),s.ready.length);
 let next=s.bought.helper?null:!s.bought.rod?'rod':!s.bought.belt?'belt':'helper';
 const hint=s.raw.length?'손질대에 가서 생선을 손질해요':s.ready.length?'판매대에 가서 손님에게 팔아요':next&&canBuild(s,next)?stations[next].title+' 칸을 밟아 설치해요':s.bought.belt?'컨베이어가 생선을 자동으로 보내요':'물길에 들어가면 알아서 낚아요';
 write($('river-goal'),hint);write($('river-notice'),until>t?notice:next?`다음 시설: ${stations[next].title} · ${s.cash}/${stations[next].cost}`:'어시장 완성! 낚시와 판매를 더 할 수 있어요.');
 for(const [k,{b,span}] of Object.entries(stationG)){
  const a=stations[k];const title=a.cost?(s.bought[k]?'✓ '+a.title:a.icon+' '+a.cost):a.icon+' '+a.title;
  write(span,title);attr(b,'aria-label',a.title+(a.cost&&!s.bought[k]?' '+a.cost+'코인':''));
  b.toggleAttribute('data-build',!!a.cost);b.toggleAttribute('data-ready',canBuild(s,k));b.toggleAttribute('data-bought',!!s.bought[k]);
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
 const bob=moving&&!reduce?Math.sin(t*29)*2:0;
 pos(avatar,p.x,p.y+bob,1,face);attr(avatarArt,'transform','scale(.75)');
 stack(back,'river-prey',Math.min(12,s.raw.length),-13,-31,.38,5.5);
 stack(loaded,'river-steak',Math.min(12,s.ready.length),p.x+12,p.y-25,.43,5.5);
 stack(counterPile,'river-steak',Math.min(8,s.counter.length),168,428,.51,5);
 stack(dockPile,'river-prey',Math.min(10,s.dock.length),477,470,.39,7);
 stack(cashPile,'river-note',Math.min(10,s.counter.length+(cashVisual>t?2:0)),p.x-13,p.y-49,.6,5);
 show(conveyor,s.bought.belt);show(auto,s.bought.rod);show(aide,s.bought.helper);
 if(s.bought.belt){
  show(beltOn,!!s.dock.length);let k=(t%2)/2;pos(beltOn,457+(304-457)*k,472+55*k+50*Math.sin(k*Math.PI),.5);
 }
 if(s.bought.rod)pos(auto,453,453,1.03);
 if(s.bought.helper)pos(aide,454+19*Math.cos(t*.84),392+10*Math.sin(t*.84),.62);
 attr(cutter,'transform',dist(p,stations.cut)<stations.cut.r&&s.raw.length&&!reduce?`translate(0 ${(Math.sin(t*25)*4).toFixed(1)})`:'');
 target=inRiver(p)?nearestFish():null;
 for(const f of fish){
  const a=schools[f.i];show(a.g,always(f)&&!f.back);if(!always(f)||f.back)continue;
  const q=fishAt(species[f.i],t);Object.assign(f,q);
  pos(a.g,f.x,f.y,f.i===5?1.51:.76+(f.i%5)*.088);
  attr(a.sprite,'transform',`scale(${f.face} 1)`);
  attr(a.ring,'opacity',f===target?.95:.45);
  show(a.bar,f===target||f.hits!==f.hp);
  attr(a.life,'width',Math.max(0,46*f.hits/f.hp));
 }
 for(const [k,o] of Object.entries(stationG)){
  const near=dist(p,stations[k])<stations[k].r;
  attr(o.tile,'stroke',near?'#fdea89':canBuild(s,k)?'#d9ffa9':'#fff4d9');
  attr(o.bar,'stroke-dasharray',build?.id===k?`${clamp((t-build.start)/.53*100,0,100).toFixed(1)} 100`:'0 100');
 }
 show(line,!!cast&&cast.until>t);show(diamond,!!cast&&cast.until>t);
 if(cast&&cast.until>t){attr(line,'d',`M${p.x} ${p.y-35} Q${(p.x+cast.x)/2} ${Math.min(cast.y,p.y)-57} ${cast.x} ${cast.y}`);attr(diamond,'cx',cast.x);attr(diamond,'cy',cast.y);}
 for(let i=fx.length-1;i>=0;i--){
  const o=fx[i],d=(t-o.born)/(o.from?.33:.8);
  if(d>=1){o.g.remove();fx.splice(i,1);continue;}
  if(o.from)pos(o.g,o.from.x+(o.to.x-o.from.x)*d,o.from.y+(o.to.y-o.from.y)*d-(reduce?0:Math.sin(d*Math.PI)*27),.38+.10*d);
  else pos(o.g,o.x,o.y-(reduce?0:37*d),1);
  attr(o.g,'opacity',1-Math.max(0,(d-.68)/.32));
 }
 stats();
}
const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
window.addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(moves[k]&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();keyDir[k]=moves[k];goal=null;}});
window.addEventListener('keyup',e=>delete keyDir[e.key.length===1?e.key.toLowerCase():e.key]);
function world(e){const r=map.getBoundingClientRect();return snap((e.clientX-r.left)*SIZE.w/r.width,(e.clientY-r.top)*SIZE.h/r.height);}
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
  const at=Object.values(stations).find(z=>dist(z,goal)<z.r);if(at)goal={x:at.x,y:at.y};}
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
 moving=dist(old,p)>.13;if(Math.abs(old.x-p.x)>.18)face=old.x>p.x?-1:1;
 for(const f of fish)if(f.back&&t>=f.back)f.back=0;
 perform();render();requestAnimationFrame(frame);
}
render();requestAnimationFrame(frame);
