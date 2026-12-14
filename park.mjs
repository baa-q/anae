import {duckMusic} from './arcade-bgm.mjs?v=1';
import {createRunRecord,showRunRecord,bindRunHud} from './run-record.mjs?v=2';
import {stages,move,dragLimit,apply,center,exitPoint,cameraBounds} from './park-rules.mjs?v=3';
import {createView} from './park-view.mjs?v=3';
import {createFallback} from './park-fallback.mjs?v=3';
import {gameMetrics} from './arcade-analytics.mjs?v=5';
const runRecord=createRunRecord();
const $=i=>document.getElementById(i),game=$('game'),metrics=gameMetrics('park');
const syncRun=bindRunHud(runRecord,$('run-clock'),$('run-moves'));
let canvas=$('board'),view,raf=0,index=0,s,cars=[],past=[],attempt=false,muted=false,audio;
let mag=1,panX=0,panZ=0,selected=null,press=null,busy=null,nudge=null,done=false,toast='',contextLost=false,blinkUntil=0,pinch=null;
const fingers=new Map();
const poses=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
const mainNote='차를 앞뒤로 밀어 열린 틈으로 빼세요.';
function sound(type){
 if(muted)return;duckMusic();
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
 syncRun();
 $('stage').textContent=(index+1)+' / '+stages.length;
 $('stage-title').textContent=s.title;
 $('count').textContent='남은 차 '+cars.filter(c=>!c.out).length+' / '+s.count;
 $('undo').disabled=!past.length||done||Boolean(busy);
 $('retry').disabled=done;
 $('zoom').textContent=mag>1?'− 전체 보기':'＋ 확대';
 $('zoom').setAttribute('aria-pressed',String(mag>1));
 $('note').textContent=toast||mainNote;
 const c=cars.find(c=>c.id===selected&&!c.out);
 $('car-tools').hidden=!c||done||Boolean(busy);
 if(c){
  $('negative').textContent=c.axis==='y'?'↑':'←';
  $('positive').textContent=c.axis==='y'?'↓':'→';
  $('negative').setAttribute('aria-label',c.name+' 차 '+$('negative').textContent+' 이동');
  $('positive').setAttribute('aria-label',c.name+' 차 '+$('positive').textContent+' 이동');
 }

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
function select(c){
 selected=c?.id??null;
 blinkUntil=c?performance.now()+690:0;
}
function camera(m=mag,x=panX,z=panZ){
 const b=cameraBounds(s);
 mag=clamp(m,1,2.7);
 if(mag<=1.001){mag=1;x=0;z=0;}
 panX=clamp(x,-b.w*.46,b.w*.46);panZ=clamp(z,-b.h*.46,b.h*.46);
 view.focus(mag,panX,panZ);formatUI();request();
}
function unpress(){
 if(press?.c)poses.delete(press.c.id);
 press=null;
}
function reset(retry=false){
 if(retry){runRecord.retry();if(attempt)metrics.retry(index+1);}
 fingers.clear();pinch=null;press=null;busy=null;nudge=null;poses.clear();done=false;toast='';select(null);past=[];attempt=false;
 s=stages[index];cars=s.cars;view.attach(s);
 $('result').hidden=true;camera(1,0,0);
 if(index>0)metrics.enter(index+1);
}
function coords(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];}
function pick(px,py){
 let best=null,dist=Infinity;
 for(const c of cars){
  if(c.out)continue;
  const [x,z]=center(c),lift=c.shape==='van'?.52:.4;
  const [sx,sy]=view.project(x,z,lift),[rx,ry]=view.project(x+1,z+1,lift);
  const hx=(c.axis==='x'?c.length*.50:.49)*Math.abs(rx-sx),hy=(c.axis==='y'?c.length*.52:.55)*Math.abs(ry-sy);
  const dx=Math.abs(px-sx)/Math.max(hx,7),dy=Math.abs(py-sy)/Math.max(hy,7);
  if(dx>1||dy>1)continue;
  const d=dx*dx+dy*dy;if(d<dist){dist=d;best=c;}
 }
 return best;
}
function clear(){
 done=true;selected=null;formatUI();sound('clear');metrics.clear(index+1);
 const full=index===stages.length-1;
 if(full){metrics.finish();runRecord.finish();syncRun();showRunRecord($('run-record'),{kind:'parking',record:runRecord});}else $('run-record').hidden=true;
 $('result-count').textContent=s.count+'대 전부 출차';
 $('result-title').textContent=full?'56대 대탈출 성공!':'주차장이 비었어요!';
 $('result-msg').textContent=full?'8판 모두 깼어요. 한 판 더 할까요?':'다음 주차장에는 차가 더 많아요.';
 $('next').textContent=full?'한 판 더':'다음 판';
 $('more').hidden=!full;$('support').hidden=!full;$('result').hidden=false;
 $('result-title').focus({preventScroll:true});
}
// A car keeps its lane and heading even after crossing the curb.
function straight([x,z],[ex,ez]){
 const len=Math.hypot(ex-x,ez-z);
 return {len,sample:t=>({x:lerp(x,ex,t),z:lerp(z,ez,t)})};
}
function elapsed(a,now){return clamp((now-a.start)/a.duration,0,1);}
function request(){if(!raf&&!document.hidden)raf=requestAnimationFrame(paint);}
function finishMotion(){
 const m=busy.m;busy=null;poses.clear();cars=apply(cars,m);
 if(m.exit){selected=null;sound('exit');toast='';}
 if(cars.every(c=>c.out)){clear();return;}
 if(cars.filter(c=>!c.out).every(c=>[1,-1].every(d=>{const a=move(s,cars,c.id,d);return !a?.exit&&!a?.steps;}))){
  metrics.fail(index+1);toast='모든 차가 막혔어요. 한 수 취소하거나 다시 해보세요.';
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
   const c=cars.find(c=>c.id===nudge.id),[x,z]=center(c),j=Math.sin(t*Math.PI)*nudge.bump;
   poses.set(c.id,{x:x+(c.axis==='x'?j:0),z:z+(c.axis==='y'?j:0)});
  }
 }
 view.frame(cars,poses,selected!==null&&(reduced.matches?now<blinkUntil:now<blinkUntil&&(Math.floor((blinkUntil-now)/155)%2===0))?selected:null,now);
 if(busy||nudge||now<blinkUntil)request();
}
function commit(c,d,preview=null){
 const m=move(s,cars,c.id,d);
 if(!m)return;
 runRecord.start();
 select(c);
 if(!m.exit&&!m.steps){
  if(!attempt){metrics.attempt(index+1);attempt=true;}
  sound('bump');toast=m.curb?'이쪽은 연석으로 막혀 있어요. 반대쪽 틈을 찾으세요.':'앞차가 막고 있어요. 다른 차부터 빼보세요.';
  if(!reduced.matches&&!m.curb)nudge={id:c.id,start:performance.now(),duration:155,bump:.068*Math.sign(d)};
  formatUI();request();return;
 }
 if(nudge){poses.delete(nudge.id);nudge=null;}
 if(!attempt){attempt=true;metrics.attempt(index+1);}
 toast=m.blocked?'막힌 곳 앞까지 움직였어요.':'';
 runRecord.move();past.push(cars);formatUI();sound(m.blocked?'bump':'slide');
 const from=preview??center(c),dest=m.exit?exitPoint(s,c,m):center({...c,x:m.x,y:m.y});
 const route=straight(from,dest),duration=reduced.matches?20:m.exit?clamp(235+route.len*45,310,800):165+Math.abs(m.steps)*48;
 busy={m,route,duration,start:performance.now()};formatUI();request();
}

function pair(){
 const [a,b]=[...fingers.values()];
 return a&&b?[Math.hypot(a[0]-b[0],a[1]-b[1]),(a[0]+b[0])/2,(a[1]+b[1])/2]:null;
}
function down(e){
 if(done||busy||(e.pointerType==='mouse'&&e.button!==0)||fingers.size>=2)return;
 const [x,y]=coords(e);fingers.set(e.pointerId,[x,y]);canvas.setPointerCapture(e.pointerId);e.preventDefault();
 if(fingers.size===2){
  const [d,u,v]=pair();
  unpress();select(null);pinch={d:Math.max(12,d),mag,at:view.ground(u,v)};
  formatUI();request();return;
 }
 if(pinch)return;
 const c=pick(x,y);
 press={x,y,c,id:e.pointerId,preview:null,anchor:c?null:view.ground(x,y),limits:c?[-1,1].map(d=>dragLimit(s,cars,c,d)):null};
 if(c){select(c);toast='';sound('tap');formatUI();request();}
}
function drag(e){
 if(!fingers.has(e.pointerId))return;
 const [x,y]=coords(e);fingers.set(e.pointerId,[x,y]);
 if(pinch){
  const p=pair();
  if(p){
   const [d,u,v]=p;camera(pinch.mag*d/pinch.d);
   const [gx,gz]=view.ground(u,v);camera(mag,panX+pinch.at[0]-gx,panZ+pinch.at[1]-gz);
  }
  return;
 }
 if(e.pointerId!==press?.id)return;
 if(!press.c){
  if(mag>1){const [gx,gz]=view.ground(x,y);camera(mag,panX+press.anchor[0]-gx,panZ+press.anchor[1]-gz);}
  return;
 }
 if(reduced.matches)return;
 const c=press.c,a=view.ground(press.x,press.y),b=view.ground(x,y);
 const d=c.axis==='x'?b[0]-a[0]:b[1]-a[1],k=clamp(d,-press.limits[0],press.limits[1]);
 if(Math.abs(k)<.06){poses.delete(c.id);press.preview=null;}
 else {
  const [cx,cz]=center(c),pos=[cx+(c.axis==='x'?k:0),cz+(c.axis==='y'?k:0)];
  poses.set(c.id,{x:pos[0],z:pos[1]});press.preview=pos;
 }
 request();
}
function cancelPress(e){
 if(!fingers.delete(e.pointerId))return;
 if(!fingers.size)pinch=null;
 if(press?.id===e.pointerId)unpress();
 request();
}
function up(e){
 if(!fingers.delete(e.pointerId))return;
 if(pinch){if(!fingers.size)pinch=null;return;}
 if(e.pointerId!==press?.id)return;
 const [x,y]=coords(e),dx=x-press.x,dy=y-press.y,c=press.c,preview=press.preview;
 const a=view.ground(press.x,press.y),b=view.ground(x,y);
 unpress();request();e.preventDefault();
 if(!c){if(Math.hypot(dx,dy)<8){select(null);formatUI();}return;}
 if(Math.hypot(dx,dy)<8){formatUI();return;}
 const primary=c.axis==='x'?dx:dy,secondary=c.axis==='x'?dy:dx;
 if(Math.abs(primary)<Math.abs(secondary)*.61){toast='차는 앞뒤로만 움직여요.';formatUI();return;}
 const delta=c.axis==='x'?b[0]-a[0]:b[1]-a[1];
 const d=Math.sign(delta)*Math.max(1,Math.round(Math.abs(delta))),m=move(s,cars,c.id,d);
 const [sx,sz]=center(c),pdist=preview?Math.hypot(preview[0]-sx,preview[1]-sz):0;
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
  const fallback=createFallback(canvas);if(fallback){view=fallback;view.attach(s);view.focus(mag,panX,panZ);listen();resize();}
 });
}
function resize(){const r=game.getBoundingClientRect();if(r.width>0&&r.height>0){view.size(canvas.clientWidth,canvas.clientHeight);request();}}
activate($('sound'),()=>{muted=!muted;$('sound').textContent=muted?'🔇':'🔊';$('sound').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');$('sound').setAttribute('aria-pressed',String(muted));if(!muted)sound('tap');});
activate($('retry'),()=>{sound('tap');reset(true);});
activate($('undo'),()=>{if(!past.length||busy||done)return;cars=past.pop();poses.clear();nudge=null;select(null);request();sound('tap');toast='마지막 움직임을 되돌렸어요.';formatUI();});
activate($('zoom'),()=>{if(!done&&!fingers.size)camera(mag>1?1:1.7,0,0);});
for(const [id,sign] of [['negative',-1],['positive',1]])activate($(id),()=>{const c=cars.find(d=>d.id===selected&&!d.out);if(c&&!busy&&!done)commit(c,sign);});
activate($('next'),()=>{if(!done)return;if(index===stages.length-1){metrics.replay();runRecord.reset();index=0;}else index++;reset();});
$('support').addEventListener('click',()=>metrics.donate());
for(const a of [document.querySelector('.home'),$('more')])activate(a,e=>{if(e.type==='pointerup')location.assign(a.href);});
document.addEventListener('visibilitychange',()=>document.hidden?(cancelAnimationFrame(raf),raf=0):request());
try{view=createView(canvas);}catch{}
if(!view){const alt=canvas.cloneNode();canvas.replaceWith(alt);canvas=alt;view=createFallback(canvas);}
if(view){listen();reset();new ResizeObserver(resize).observe(game);resize();}
else $('note').textContent='이 브라우저는 게임 화면을 그릴 수 없어요.';
