import {stages,startStage,play,available,valueLabel} from './tower-rules.mjs?v=1';
import {gameMetrics} from './arcade-analytics.mjs?v=2';
import {makeMotion,motionFrame} from './tower-motion.mjs?v=2';
const $=id=>document.getElementById(id);
const metrics=gameMetrics('tower'), floors=$('floors'), hero=$('hero'), note=$('note'), power=$('power'), spark=$('spark');
const faces=Object.fromEntries(['run-a','run-b','jump','land'].map(key=>{
 const img=new Image();img.src='./tower-hero-'+key+'.webp?v=2';img.decode().catch(()=>{});return [key,img.src];
}));
const motionSprite=$('motion-sprite');
const sprites={enemy:'goblin',boss:'golem',add:'gem',times:'gem'};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let level=0,state,position={x:29,y:83.4},busy=false,muted=false,sound,previousFocus;
let motions=[];
let lines;
const layouts={3:{lines:[70.24,43.35,17.46],room:'20.54%',ratio:'941 / 1008'},4:{lines:[76.43,55.15,34.56,13.83],room:'16.26%',ratio:'941 / 1273'},5:{lines:[80.49,62.87,45.84,28.61,11.44],room:'13.46%',ratio:'941 / 1538'}};
const place=(el,{x,y})=>{el.style.left=x+'%';el.style.top=y+'%';};
function pose(key){
 if(key&&key!=='idle'&&motionSprite.getAttribute('src')!==faces[key])motionSprite.src=faces[key];
 hero.dataset.pose=key||'idle';
}
function travel(to,{retreat=false}={}){
 const m=makeMotion(position,to,{retreat});position=to;
 if(reduced.matches){place(hero,to);return Promise.resolve();}
 hero.style.setProperty('--face',m.direction);
 let previousPhase,previousPose,started;
 return new Promise(resolve=>{
  function step(now){
   started??=now;
   const t=Math.min(1,(now-started)/m.duration), f=motionFrame(m,t);
   place(hero,f);
   if(f.pose!==previousPose){pose(f.pose);previousPose=f.pose;}
   if(f.phase!==previousPhase){
    if(f.phase==='air')audio('jump');
    else if(f.phase==='land')audio('land');
    else if(f.phase==='run'&&!retreat)audio('step');
   }
   previousPhase=f.phase;
   if(t<1)requestAnimationFrame(step);
   else resolve();
  }
  requestAnimationFrame(step);
 });
}
function effect(node,frames,ms){
 if(reduced.matches||!node.animate)return Promise.resolve();
 const a=node.animate(frames,{duration:ms,easing:'cubic-bezier(.24,.68,.36,1)',fill:'none'});
 motions.push(a);return a.finished.catch(()=>{}).finally(()=>motions=motions.filter(it=>it!==a));
}
function unlockAudio(){
 if(muted)return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  sound??=new AC();if(sound.state==='suspended')sound.resume().catch(()=>{});
  return sound;
 }catch{}
}
function audio(type){
 if(!unlockAudio())return;
 try{
  const seq=({take:[440,660,880],win:[204,340,510],fail:[180,116,72],clear:[392,523,659,784],lock:[160],step:[140],jump:[190,295],land:[102]})[type]||[240];
  seq.forEach((f,i)=>{
   const o=sound.createOscillator(),g=sound.createGain(),at=sound.currentTime+.049*i;
   o.type=['fail','step','land'].includes(type)?'triangle':'sine';o.frequency.setValueAtTime(f,at);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime((['step','land','jump'].includes(type)?.034:.09),at+.013);g.gain.exponentialRampToValueAtTime(.0001,at+.15);
   o.connect(g);g.connect(sound.destination);o.start(at);o.stop(at+.16);
  });
 }catch{}
}
function reset(focus=false){
 for(const a of motions)a.cancel();
 const count=Math.max(...stages[level].nodes.map(n=>n.floor))+1, layout=layouts[count], scene=$('scene');
 lines=layout.lines;scene.style.setProperty('--room',layout.room);scene.style.setProperty('--aspect',layout.ratio);
 const paint=scene.querySelector('.backdrop');if(paint.dataset.count!==String(count)){paint.dataset.count=count;paint.src='./tower-stone-'+count+'.webp?v=1';}
 busy=false;previousFocus=null;state=startStage(stages[level]);position={x:29,y:lines[0]};place(hero,position);pose('idle');hero.style.setProperty('--face',1);hero.style.opacity='';spark.textContent='';
 $('result').hidden=true;floors.inert=false;
 $('step').textContent=(level+1)+' / '+stages.length;
 $('title').textContent=stages[level].title;
 note.textContent=stages[level].tip;
 rebuild();
 if(focus)floors.querySelector('button[aria-disabled=false]')?.focus({preventScroll:true});
}
function rebuild(){
 const s=stages[level];
 floors.replaceChildren();
 for(let floor=0;floor<lines.length;floor++){
  const nodes=s.nodes.filter(n=>n.floor===floor);
  if(!nodes.length)continue;
  const row=document.createElement('div');row.className='floor';row.style.top=lines[floor]+'%';
  for(const [column,n] of nodes.entries()){
   if(state.used.includes(n.id))continue;
   const on=available(state,n),btn=document.createElement('button'),badge=document.createElement('span'),im=document.createElement('img');
   btn.type='button';btn.className='target';btn.dataset.id=n.id;btn.style.gridColumn=nodes.length===1?'2':String(column+1);btn.dataset.kind=n.kind;btn.dataset.lock=String(!on);btn.setAttribute('aria-disabled',String(!on));
   const name=n.kind==='enemy'?(n.boss?'골렘':'고블린'):'보석';
   const prereq=n.requires.map(id=>s.nodes.find(it=>it.id===id)).filter(it=>!state.used.includes(it.id)).map(it=>valueLabel(it)).join(', ');
   btn.setAttribute('aria-label',(n.floor+1)+'층 '+name+' '+valueLabel(n)+(on?'':' 잠김, 먼저 '+prereq));
   badge.textContent=valueLabel(n);
   if(!on){const lock=document.createElement('i');lock.textContent='🔒';badge.append(lock);}
   im.alt='';im.draggable=false;im.src='./tower-'+(n.boss?sprites.boss:sprites[n.kind])+'.webp?v=1';
   btn.append(badge,im);btn.onclick=()=>on?move(n,btn):locked(prereq);
   row.append(btn);
  }
  floors.append(row);
 }
 power.textContent=state.power;hero.firstElementChild.textContent=state.power;
}
function locked(prereq){if(busy)return;audio('lock');note.textContent='🔒 먼저 '+prereq+' 방을 통과하세요.';}
function result(phase,oldPower,n){
 const end=phase==='clear'&&level===stages.length-1;
 $('result-title').textContent=phase==='fail'?'아깝다!':end?'숫자탑 정복!':'탑 한 층씩, 돌파!';
 $('result-detail').textContent=phase==='fail'?(oldPower===n.value?'같은 숫자도 패배예요.':'내 힘이 적보다 작았어요.')+'  내 힘 '+oldPower+' / 적 '+n.value:end?'8개 탑을 모두 정복했어요.':'이 판 클리어! 최종 힘 '+state.power;
 $('continue').textContent=phase==='fail'?'다시 도전':end?'한 판 더':'다음 탑';
 $('support').hidden=!end;
 $('result').hidden=false;floors.inert=true;
 $('result-title').focus({preventScroll:true});
}
async function move(n,btn){
 if(busy||!available(state,n))return;
 unlockAudio();
 busy=true;previousFocus=btn===document.activeElement;
 metrics.attempt(level+1);
 const old=state, next=play(stages[level],old,n.id);
 const scene=$('scene').getBoundingClientRect(),box=btn.getBoundingClientRect();
 const target=(box.left+box.width*.5-scene.left)/scene.width*100;
 const approach={x:Math.max(26,target-14),y:lines[n.floor]};
 await travel(approach);
 hero.style.setProperty('--face',1);
 audio(next.phase==='fail'?'fail':n.kind==='enemy'?'win':'take');
 place(spark,{x:target,y:lines[n.floor]+4});
 spark.textContent=next.phase==='fail'?'✦':n.kind==='times'?'×'+n.value:'+'+n.value;
 await Promise.all([
  effect(hero,[{transform:'translateX(-50%)'},{transform:'translateX(-11%) rotate(8deg)'},{transform:'translateX(-50%) '+(next.phase==='fail'?'rotate(-24deg)':'rotate(0)')}],175),
  effect(btn,[{transform:'translateX(0)',opacity:1},{transform:'translateX(6px) rotate(4deg)',filter:'brightness(1.55)'},{transform:'translateX(0)'}],175),
  effect(spark,[{transform:'translate(-50%,0) scale(.6)',opacity:0},{opacity:1},{transform:'translate(-50%,-115%) scale(1.08)',opacity:1}],245)
 ]);
 state=next;
 if(state.phase==='fail'){
  metrics.fail(level+1);metrics.gameFail();
  note.textContent='순서를 바꾸면 같은 탑도 결과가 달라져요.';
  hero.style.opacity='.62';
  result('fail',old.power,n);
 }else{
  if(state.phase==='clear'){metrics.clear(level+1);if(level===stages.length-1)metrics.finish();audio('clear');}
  note.textContent=n.kind==='times'?'내 힘 '+old.power+' × '+n.value+' = '+next.power:'내 힘 '+old.power+' + '+n.value+' = '+next.power;
  rebuild();
  if(state.phase!=='clear'&&position.x>34){await travel({x:29,y:lines[n.floor]},{retreat:true});hero.style.setProperty('--face',1);}
  if(state.phase==='clear')result('clear',old.power,n);
  else if(previousFocus)floors.querySelector('button[aria-disabled=false]')?.focus({preventScroll:true});
 }
 busy=false;spark.textContent='';
}
function retry(){if(busy)return;metrics.retry(level+1);reset(true);}
$('retry').onclick=retry;
$('continue').onclick=()=>{
 if(busy)return;
 if(state.phase==='fail'){retry();return;}
 if(state.phase!=='clear')return;
 if(level===stages.length-1){metrics.replay();level=0;}
 else{level++;metrics.enter(level+1);}
 reset(true);
};
$('support').onclick=()=>metrics.donate();
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'🔇':'🔊';$('sound').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');$('sound').setAttribute('aria-pressed',String(muted));if(!muted)audio('take');};
reset();
