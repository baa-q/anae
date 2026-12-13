import {stages,move,dragLimit,apply,world,center,exitZ,ROWS} from './park-rules.mjs?v=1';
import {createView} from './park-view.mjs?v=1';
import {createFallback} from './park-fallback.mjs?v=1';
import {gameMetrics} from './arcade-analytics.mjs?v=5';
const $=i=>document.getElementById(i),game=$('game'),metrics=gameMetrics('park');
let canvas=$('board'),view,raf=0,index=0,s,cars=[],past=[],attempt=false,muted=false,audio;
let focus=0,all=false,mag=1,selected=null,press=null,busy=null,nudge=null,done=false,toast='',contextLost=false;
const poses=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
const mainNote='차를 앞뒤로 밀어 길을 열어요.';
const zoneNote='구역을 눌러 확대하고 차를 한 대씩 빼세요.';
function sound(type){
 if(muted)return;
 try {
  audio??=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const notes={tap:[180],slide:[106,135],exit:[340,510],bump:[120,74],clear:[440,554,659,880]}[type]||[];
  notes.forEach((n,j)=>{
   const t=audio.currentTime+j*.072,o=audio.createOscillator(),v=audio.createGain();
   o.type=type==='bump'?'triangle':'sine';o.frequency.setValueAtTime(n,t);o.frequency.exponentialRampToValueAtTime(n*(type==='bump'?.63:type==='slide'?1.35:.95),t+.13);
   v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(type==='tap'?.027:.083,t+.014);v.gain.exponentialRampToValueAtTime(.001,t+.145);
   o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+.15);
  });
 }catch{}
}
function formatUI(){
 $('stage').textContent=(index+1)+' / '+stages.length;
 $('stage-title').textContent=s.title;
 $('count').textContent='남은 차 '+cars.filter(c=>!c.out).length+' / '+s.count;
 $('undo').disabled=!past.length||done||Boolean(busy);
 $('retry').disabled=done;
 $('zoom').textContent=all?'＋ 구역 보기':mag>1?'− 축소':'＋ 확대';
 $('zoom').setAttribute('aria-pressed',String(all||mag>1));
 $('wide').hidden=!all;
 $('note').textContent=toast||(all?zoneNote:mainNote);
 const c=cars.find(c=>c.id===selected&&!c.out);
 $('car-tools').hidden=!c||all||done||Boolean(busy);
 if(c){
  const right=s.homes[c.z].side===-1;
  $('negative').textContent=c.axis==='y'?'↑':right?'←':'→';
  $('positive').textContent=c.axis==='y'?'↓':right?'→':'←';
  $('negative').setAttribute('aria-label',c.name+' 차 '+$('negative').textContent+' 이동');
  $('positive').setAttribute('aria-label',c.name+' 차 '+$('positive').textContent+' 이동');
 }
 $('zones').querySelectorAll('.zone').forEach((btn,i)=>{
  const left=cars.filter(c=>c.z===i&&!c.out).length;
  btn.classList.toggle('done',!left);btn.setAttribute('aria-pressed',String(i===focus&&!all));btn.setAttribute('aria-label',(i+1)+'구역'+(left?', 남은 차 '+left+'대':', 출차 완료'));
  if(i<s.homes.length)btn.textContent=(i+1)+(left?'':'✓');
 });
}
// Safari/Chromium may suppress a synthesized click right after a canvas swipe.
// Handle an actual stationary touch, while retaining native keyboard/mouse activation.
function activate(el,fn){
 let start=null,last=-Infinity;
 el.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')start={id:e.pointerId,x:e.clientX,y:e.clientY};});
 el.addEventListener('pointercancel',()=>{start=null;});
 el.addEventListener('pointerup',e=>{
  if(e.pointerType!=='touch'||e.pointerId!==start?.id)return;
  const moved=Math.hypot(e.clientX-start.x,e.clientY-start.y);start=null;
  if(moved>11||el.disabled)return;
  last=performance.now();e.preventDefault();fn(e);
 });
 el.addEventListener('click',e=>{
  if(e.detail!==0&&performance.now()-last<470){e.preventDefault();return;}
  fn(e);
 });
}
function buildZones(){
 $('zones').replaceChildren();
 if(s.homes.length<=1)return;
 const b=document.createElement('button');b.className='key';b.type='button';b.textContent='전체';activate(b,()=>aim(focus,true));
 for(const h of s.homes){
  const b=document.createElement('button');b.className='key zone';b.type='button';b.dataset.z=h.z;b.textContent=h.z+1;activate(b,()=>aim(h.z,false));
  $('zones').append(b);
 }
 $('zones').append(b);
}
function aim(n,wide=false,m=1){
 if(!s.homes[n])return;
 if(press&&canvas.hasPointerCapture(press.id))canvas.releasePointerCapture(press.id);
 if(press?.c)poses.delete(press.c.id);
 press=null;focus=n;all=wide;mag=m;selected=null;toast='';
 view.focus(focus,all,mag);formatUI();request();
}
function reset(retry=false){
 if(retry&&attempt)metrics.retry(index+1);
 press=null;busy=null;nudge=null;poses.clear();done=false;toast='';selected=null;past=[];attempt=false;
 s=stages[index];cars=s.cars;view.attach(s);buildZones();
 $('result').hidden=true;aim(0,false);
 if(index>0)metrics.enter(index+1);
}
function coords(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];}
function pick(px,py){
 const ground=view.ground(px,py);
 let best=null,dist=Infinity;
 for(const c of cars){
  if(c.out||c.z!==focus)continue;
  const [x,z]=center(s,c),[sx,sy]=view.project(x,z,.43);
  const a=Math.abs(ground[0]-x),b=Math.abs(ground[1]-z+.22);
  if(a>(c.axis==='x'?c.length*.5:.58)||b>(c.axis==='y'?c.length*.5:.64))continue;
  const d=Math.hypot(px-sx,py-sy);if(d<dist){dist=d;best=c;}
 }
 return best;
}
function closest(px,py){
 const [x,z]=view.ground(px,py);
 let home=s.homes[0],dist=Infinity;
 for(const h of s.homes){
  const d=Math.hypot(x-h.side*5.7,z-3.2-h.row*(ROWS+.8));if(d<dist){dist=d;home=h;}
 }
 return home.z;
}
function clear(){
 done=true;selected=null;formatUI();sound('clear');metrics.clear(index+1);
 const full=index===stages.length-1;
 if(full)metrics.finish();
 $('result-count').textContent=s.count+'대 전부 출차';
 $('result-title').textContent=full?'56대 대탈출 성공!':'주차장이 비었어요!';
 $('result-msg').textContent=full?'8판 모두 깼어요. 한 판 더 할까요?':'다음 주차장에는 차가 더 많아요.';
 $('next').textContent=full?'한 판 더':'다음 판';
 $('more').hidden=!full;$('support').hidden=!full;$('result').hidden=false;
 $('result-title').focus({preventScroll:true});
}
// Round off the corners of the lane path, keeping the entry and exit tangents.
function path(coords){
 const pts=coords.filter((p,i)=>!i||Math.hypot(p[0]-coords[i-1][0],p[1]-coords[i-1][1])>.001);
 if(pts.length<2)return {sample:()=>({x:pts[0][0],z:pts[0][1],angle:0})};
 const curved=[pts[0]];
 for(let i=1;i<pts.length-1;i++){
  const [a,b,c]=[pts[i-1],pts[i],pts[i+1]];
  const da=Math.hypot(a[0]-b[0],a[1]-b[1]),dc=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(.70,da*.42,dc*.42);
  const p=b.map((v,j)=>lerp(v,a[j],r/da)),q=b.map((v,j)=>lerp(v,c[j],r/dc));
  for(let j=0;j<=7;j++){const t=j/7;curved.push(p.map((v,k)=>v*(1-t)**2+2*b[k]*t*(1-t)+q[k]*t*t));}
 }
 curved.push(pts.at(-1));
 const lens=[0];
 for(let i=1;i<curved.length;i++)lens.push(lens[i-1]+Math.hypot(curved[i][0]-curved[i-1][0],curved[i][1]-curved[i-1][1]));
 const len=lens.at(-1);
 return {sample(t){
  const v=len*t;let i=1;while(i<lens.length-1&&lens[i]<v)i++;
  const a=curved[i-1],b=curved[i],u=(v-lens[i-1])/(lens[i]-lens[i-1]||1);
  return {x:lerp(a[0],b[0],u),z:lerp(a[1],b[1],u),angle:Math.atan2(a[0]-b[0],a[1]-b[1])};
 },len};
}
function elapsed(a,now){return clamp((now-a.start)/a.duration,0,1);}
function request(){if(!raf&&!document.hidden)raf=requestAnimationFrame(paint);}
function finishMotion(){
 const m=busy.m;busy=null;poses.clear();cars=apply(cars,m);
 if(m.exit){selected=null;sound('exit');toast='';}
 if(cars.every(c=>c.out)){clear();return;}
 if(cars.filter(c=>!c.out).every(c=>[1,-1].every(d=>{const a=move(cars,c.id,d);return !a?.exit&&!a?.steps;}))){
  metrics.fail(index+1);toast='모든 차가 막혔어요. 한 수 취소하거나 다시 해보세요.';
 }
 if(m.exit&&!cars.some(c=>c.z===focus&&!c.out)&&s.homes.length>1){
  const next=s.homes.find(h=>cars.some(c=>!c.out&&c.z===h.z));
  if(next?.z!==undefined&&!all){aim(next.z);toast='이 구역 출차 완료! 다음 구역이에요.';}
 }
 formatUI();
}
function paint(now){
 raf=0;
 if(!view||!s)return;
 if(busy){
  const t=elapsed(busy,now),ease=t*t*(3-2*t);
  poses.set(busy.m.id,busy.route.sample(busy.m.exit?t:ease));
  if(t>=1)finishMotion();
 }
 if(nudge){
  const t=elapsed(nudge,now);
  if(t>=1){poses.delete(nudge.id);nudge=null;}
  else {
   const c=cars.find(c=>c.id===nudge.id),[x,z]=center(s,c),j=Math.sin(t*Math.PI)*nudge.bump;
   poses.set(c.id,{x:x+(c.axis==='x'?j:0),z:z+(c.axis==='y'?j:0)});
  }
 }
 view.frame(cars,poses,selected,now);
 if(busy||nudge)request();
}
function commit(c,d,preview=null){
 const m=move(cars,c.id,d);
 if(!m)return;
 selected=c.id;
 if(!m.exit&&!m.steps){
  if(!attempt){metrics.attempt(index+1);attempt=true;}
  sound('bump');toast='앞차나 턱이 막고 있어요. 다른 차부터 빼보세요.';
  if(!reduced.matches)nudge={id:c.id,start:performance.now(),duration:155,bump:.068*Math.sign(d)*(c.axis==='x'?-s.homes[c.z].side:1)};
  formatUI();request();return;
 }
 if(nudge){poses.delete(nudge.id);nudge=null;}
 if(!attempt){attempt=true;metrics.attempt(index+1);}
 toast=m.blocked?'막힌 곳 앞까지 움직였어요.':'';
 past.push({cars,focus});formatUI();sound(m.blocked?'bump':'slide');
 const from=preview??center(s,c), dest=center(s,{...c,x:m.x,y:m.y}),coords=[from,dest];
 if(m.exit){
  const [,lane]=world(s,c.z,m.x,m.lane);
  if(c.axis==='y')coords.push([dest[0],lane]);
  const spine=s.homes[c.z].side*.32;
  coords.push([spine,lane],[spine,exitZ(s)+1.32]);
 }
 const route=path(coords),duration=reduced.matches?20:m.exit?clamp(330+route.len*21,450,1250):180+Math.abs(m.steps)*51;
 busy={m,route,duration,start:performance.now()};formatUI();request();
}
function down(e){
 if(press||done||busy||(e.pointerType==='mouse'&&e.button!==0))return;
 const [x,y]=coords(e),c=all?null:pick(x,y);
 press={x,y,c,id:e.pointerId,preview:null,limits:c?[-1,1].map(d=>dragLimit(cars,c,d)):null};canvas.setPointerCapture(e.pointerId);e.preventDefault();
 if(c){selected=c.id;toast='';sound('tap');formatUI();request();}
}
function drag(e){
 if(e.pointerId!==press?.id||!press.c||reduced.matches)return;
 const c=press.c,[x,y]=coords(e),a=view.ground(press.x,press.y),b=view.ground(x,y);
 const sign=-s.homes[c.z].side,d=c.axis==='x'?(b[0]-a[0])*sign:b[1]-a[1],k=clamp(d,-press.limits[0],press.limits[1]);
 if(Math.abs(k)<.06){poses.delete(c.id);press.preview=null;}
 else {
  const [x,z]=center(s,c),pos=[x+(c.axis==='x'?k*sign:0),z+(c.axis==='y'?k:0)];
  poses.set(c.id,{x:pos[0],z:pos[1]});press.preview=pos;
 }
 request();
}
function cancelPress(e){
 if(press?.id!==e.pointerId)return;
 if(press.c)poses.delete(press.c.id);
 press=null;request();
}
function up(e){
 if(e.pointerId!==press?.id)return;
 const [x,y]=coords(e),dx=x-press.x,dy=y-press.y,c=press.c,id=press.id,preview=press.preview;
 const a=view.ground(press.x,press.y),b=view.ground(x,y);
 press=null;if(c)poses.delete(c.id);request();if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);e.preventDefault();
 if(all){if(Math.hypot(dx,dy)<20)aim(closest(x,y));return;}
 if(!c){
  if(s.homes.length>1&&Math.abs(dy)>50&&Math.abs(dx)<Math.abs(dy)*1.3){
   aim(clamp(focus+(dy<0?1:-1),0,s.homes.length-1));
  }else{selected=null;formatUI();request();}
  return;
 }
 if(Math.hypot(dx,dy)<8){formatUI();request();return;}
 const primary=c.axis==='x'?dx:dy,secondary=c.axis==='x'?dy:dx;
 if(Math.abs(primary)<Math.abs(secondary)*.61){toast='차는 앞뒤로만 움직여요.';formatUI();return;}
 const delta=c.axis==='x'?(b[0]-a[0])*-s.homes[c.z].side:b[1]-a[1];
 const d=Math.sign(delta)*Math.max(1,Math.round(Math.abs(delta))),m=move(cars,c.id,d);
 // Small release corrections should not turn the car around.
 const [sx,sz]=center(s,c),pdist=preview?Math.hypot(preview[0]-sx,preview[1]-sz):0;
 commit(c,d,pdist>0&&pdist<Math.abs(m?.steps??0)-.1?preview:null);
}
function listen(){
 canvas.addEventListener('pointerdown',down);
 canvas.addEventListener('pointermove',drag);
 canvas.addEventListener('pointerup',up);
 canvas.addEventListener('pointercancel',cancelPress);
 canvas.addEventListener('lostpointercapture',cancelPress);
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();if(contextLost)return;contextLost=true;
  const alt=canvas.cloneNode();canvas.replaceWith(alt);canvas=alt;
  const fallback=createFallback(canvas);if(fallback){view=fallback;view.attach(s);view.focus(focus,all,mag);listen();resize();}
 });
}
function resize(){const r=game.getBoundingClientRect();if(r.width>0&&r.height>0){view.size(canvas.clientWidth,canvas.clientHeight);request();}}
activate($('sound'),()=>{muted=!muted;$('sound').textContent=muted?'🔇':'🔊';$('sound').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');$('sound').setAttribute('aria-pressed',String(muted));if(!muted)sound('tap');});
activate($('retry'),()=>{sound('tap');reset(true);});
activate($('undo'),()=>{if(!past.length||busy||done)return;const turn=past.pop();cars=turn.cars;poses.clear();nudge=null;aim(turn.focus);sound('tap');toast='마지막 움직임을 되돌렸어요.';formatUI();});
activate($('zoom'),()=>aim(focus,false,all?1:mag>1?1:1.10));
for(const [id,sign] of [['negative',-1],['positive',1]])activate($(id),()=>{const c=cars.find(d=>d.id===selected&&!d.out);if(c&&!busy&&!done&&!all)commit(c,sign);});
activate($('next'),()=>{if(!done)return;if(index===stages.length-1){metrics.replay();index=0;}else index++;reset();});
$('support').addEventListener('click',()=>metrics.donate());
for(const a of [document.querySelector('.home'),$('more')])activate(a,e=>{if(e.type==='pointerup')location.assign(a.href);});
document.addEventListener('visibilitychange',()=>document.hidden?(cancelAnimationFrame(raf),raf=0):request());
try{view=createView(canvas);}catch{}
if(!view){const alt=canvas.cloneNode();canvas.replaceWith(alt);canvas=alt;view=createFallback(canvas);}
if(view){listen();reset();new ResizeObserver(resize).observe(game);resize();}
else $('note').textContent='이 브라우저는 게임 화면을 그릴 수 없어요.';
