import {duckMusic} from './arcade-bgm.mjs?v=1';
import {createRunRecord,showRunRecord,bindRunHud} from './run-record.mjs?v=2';
import {attachPortraitArt} from './portrait-art.mjs?v=1';
import {stages,startStage,play,available,valueLabel} from './tower-rules.mjs?v=1';
import {gameMetrics} from './arcade-analytics.mjs?v=2';
import {makeMotion,motionFrame} from './tower-motion.mjs?v=2';
import {freeCenter,attackSpot} from './tower-spacing.mjs?v=10';
const runRecord=createRunRecord();
const $=id=>document.getElementById(id);
const metrics=gameMetrics('tower'), floors=$('floors'), hero=$('hero'), note=$('note'), power=$('power'), spark=$('spark');
const portraitArt=attachPortraitArt(document.querySelector('.tower'),$('scene'),document.querySelector('.portrait-edge'));
const faces=Object.fromEntries(['run-a','run-b','jump','land','windup','slash','hurt'].map(key=>{
 const img=new Image();img.src='./tower-hero-'+key+'.webp?v=2';img.decode().catch(()=>{});return [key,img.src];
}));
const motionSprite=$('motion-sprite'), hitFx=$('hit-fx');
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
function travel(to){
 if(Math.abs(position.x-to.x)<.02&&Math.abs(position.y-to.y)<.02)return Promise.resolve();
 const m=makeMotion(position,to);position=to;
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
    else if(f.phase==='run')audio('step');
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
 if(muted)return;duckMusic();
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
  const seq=({take:[440,660,880],win:[204,340,510],fail:[180,116,72],clear:[392,523,659,784],lock:[160],step:[140],jump:[190,295],land:[102],slash:[560,415,235],hit:[112,77],heavy:[79,55]})[type]||[240];
  seq.forEach((f,i)=>{
   const o=sound.createOscillator(),g=sound.createGain(),at=sound.currentTime+.049*i;
   o.type=['fail','step','land','hit','heavy'].includes(type)?'triangle':'sine';o.frequency.setValueAtTime(f,at);
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime((['step','land','jump'].includes(type)?.034:.09),at+.013);g.gain.exponentialRampToValueAtTime(.0001,at+.15);
   o.connect(g);g.connect(sound.destination);o.start(at);o.stop(at+.16);
  });
 }catch{}
}
function reset(focus=false){
 syncRun();
 for(const a of motions)a.cancel();
 const count=Math.max(...stages[level].nodes.map(n=>n.floor))+1, layout=layouts[count], scene=$('scene');
 lines=layout.lines;scene.style.setProperty('--room',layout.room);scene.style.setProperty('--aspect',layout.ratio);scene.style.setProperty('--fit',941/({3:1008,4:1273,5:1538}[count]));
 const paint=scene.querySelector('.backdrop');if(paint.dataset.count!==String(count)){paint.dataset.count=count;paint.src='./tower-stone-'+count+'.webp?v=1';}
 portraitArt.use(paint);
 busy=false;previousFocus=null;state=startStage(stages[level]);position={x:29,y:lines[0]};place(hero,position);pose('idle');hero.style.setProperty('--face',1);hero.style.opacity='';spark.textContent='';hitFx.hidden=true;delete hero.dataset.combat;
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
  const row=document.createElement('div');row.className='floor';row.dataset.floor=String(floor);row.style.top=lines[floor]+'%';
  for(const [column,n] of nodes.entries()){
   if(state.used.includes(n.id))continue;
   const on=available(state,n),btn=document.createElement('button'),badge=document.createElement('span'),im=document.createElement('img');
   const finalBoss=n.boss&&level===stages.length-1;
   if(finalBoss)row.classList.add('final-boss-floor');
   btn.type='button';btn.className='target';btn.dataset.id=n.id;btn.style.gridColumn=finalBoss?'1':nodes.length===1?'2':String(column+1);btn.dataset.kind=n.kind;btn.dataset.lock=String(!on);btn.setAttribute('aria-disabled',String(!on));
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
 if(end)showRunRecord($('run-record'),{kind:'time',record:runRecord});else $('run-record').hidden=true;
 $('continue').textContent=phase==='fail'?'다시 도전':end?'한 판 더':'다음 탑';
 $('support').hidden=!end;
 $('result').hidden=false;floors.inert=true;
 $('result-title').focus({preventScroll:true});
}
async function fight(n,btn,lost,target,approach,face){
 const enemy=btn.querySelector('img');
 const span=Math.min(btn.getBoundingClientRect().width,$('scene').clientWidth*.19);
 // Enemy artwork faces left by default; mirror it to face a player on its right.
 const foe=(px=0,deg=0,zoom=1)=>'translateX(-50%) translateX('+(px*face)+'px) rotate('+(deg*face)+'deg) scale('+face+','+zoom+')';
 const player=(dx=0,dy=0,deg=0)=>'translateX(-50%) translate('+dx*face+'px,'+dy+'px) rotate('+deg*face+'deg)';
 enemy.style.transform=foe();
 hero.dataset.combat=lost?'enemy-windup':'hero-windup';
 const contact=(target+approach.x)/2;
 if(lost){
  await effect(enemy,[{transform:foe()},{transform:foe(span*.12,11,1.08)}],145);
  hero.dataset.combat='enemy-strike';
  const lunge=effect(enemy,[{transform:foe(span*.12,11)},{offset:.55,transform:foe(-span*.55,-17,1.08)},{transform:foe()}],225);
  await effect(hero,[{opacity:1},{opacity:1}],105);
  pose('hurt');audio(n.boss?'heavy':'hit');
  hero.dataset.combat='hero-hit';
  const wallDistance=face===1?approach.x-21:79-approach.x;
  const recoil=Math.min(span*.52,Math.max(6,wallDistance)*$('scene').clientWidth/100);
  await Promise.all([lunge,impact(contact,approach.y+7,'guard',face),
    effect(hero,[{transform:player(),filter:'none'},{offset:.45,transform:player(-recoil,-10,-19),filter:'brightness(1.45)'},
      {transform:player(-recoil*.72,0,-14)}],280)]);
  if(!reduced.matches)place(hero,{x:approach.x-face*recoil*.72/$('scene').clientWidth*100,y:approach.y});
 }else{
  pose('windup');
  await effect(hero,[{transform:player()},{transform:player(-span*.08,0,-7)}],110);
  hero.dataset.combat='hero-strike';pose('slash');audio('slash');
  const swing=effect(hero,[{transform:player(-span*.08,0,-7)},{offset:.43,transform:player(span*.25,0,7)},{transform:player()}],255);
  await effect(btn,[{opacity:1},{opacity:1}],64);
  await Promise.all([swing,impact(contact+face*5,approach.y+6,'slash',face),
   effect(enemy,[{transform:foe(),opacity:1},{offset:.34,transform:foe(span*.18,13),filter:'brightness(1.9)'},{transform:foe(span*.30,17),opacity:0}],220)]);
  pose('idle');
 }
}
async function impact(x,y,kind,face=1){
 if(reduced.matches)return;
 place(hitFx,{x,y});hitFx.dataset.kind=kind;hitFx.hidden=false;
 const mirror=' scaleX('+face+')';
 await effect(hitFx,[{transform:'translate(-50%,-50%) scale(.42) rotate(-30deg)'+mirror,opacity:.3},{offset:.35,transform:'translate(-50%,-50%) scale(1.08) rotate(3deg)'+mirror,opacity:1},{transform:'translate(-50%,-50%) scale(1.35) rotate(22deg)'+mirror,opacity:0}],245);
 hitFx.hidden=true;
}
async function settle(n){
 const scene=$('scene').getBoundingClientRect();
 if(!scene.width)return;
 const boxPct=box=>[(box.left-scene.left)/scene.width*100,(box.right-scene.left)/scene.width*100];
 const half=hero.querySelector('.stand-sprite').getBoundingClientRect().width/scene.width*50;
 // Inspect what's still on this ledge. The struck enemy (or collected gem) is gone.
 const obstacles=[...floors.querySelectorAll('[data-floor="'+n.floor+'"] .target')]
  .filter(target=>!state.used.includes(target.dataset.id))
  .map(target=>{
   const art=boxPct(target.querySelector('img').getBoundingClientRect());
   const badge=boxPct(target.querySelector('span').getBoundingClientRect());
   return [Math.min(art[0],badge[0]),Math.max(art[1],badge[1])];
  });
 const x=freeCenter(position.x,half,obstacles);
 if(Math.abs(x-position.x)<.01)return;
 await travel({x,y:position.y});
}
async function move(n,btn){
 if(busy||!available(state,n))return;
 unlockAudio();
 busy=true;previousFocus=btn===document.activeElement;
 metrics.attempt(level+1);
 const old=state, next=play(stages[level],old,n.id);
 runRecord.start();
 if(next.phase==='clear'&&level===stages.length-1)runRecord.finish();
 syncRun();
 const scene=$('scene').getBoundingClientRect(),box=btn.getBoundingClientRect();
 const target=(box.left+box.width*.5-scene.left)/scene.width*100;
 const y=lines[n.floor];
 const approach=n.kind==='enemy'?attackSpot(position,target,y,btn.closest('.final-boss-floor')?27:14):{x:Math.max(26,target-14),y,face:1};
 await travel(approach);
 hero.style.setProperty('--face',approach.face);
 if(n.kind==='enemy'){
  await fight(n,btn,next.phase==='fail',target,approach,approach.face);
 }
 if(next.phase!=='fail'){
  if(n.kind!=='enemy')audio('take');
  place(spark,{x:target,y:lines[n.floor]+4});
  spark.textContent=n.kind==='times'?'×'+n.value:'+'+n.value;
  if(n.kind==='enemy')btn.style.visibility='hidden';
  await Promise.all([
   ...(n.kind==='enemy'?[]:[effect(btn.querySelector('img'),[{transform:'translateX(-50%)',filter:'brightness(1)'},{transform:'translateX(-55%) translateY(-13px) scale(.5)',filter:'brightness(1.7)',opacity:0}],200)]),
   effect(spark,[{transform:'translate(-50%,0) scale(.6)',opacity:0},{opacity:1},{transform:'translate(-50%,-115%) scale(1.08)',opacity:1}],235)
  ]);
 }else audio('fail');
 delete hero.dataset.combat;
 state=next;
 if(state.phase==='fail'){
  metrics.fail(level+1);metrics.gameFail();
  note.textContent='순서를 바꾸면 같은 탑도 결과가 달라져요.';
  hero.style.opacity='.62';
  result('fail',old.power,n);
 }else{
  await settle(n);
  if(state.phase==='clear'){metrics.clear(level+1);if(level===stages.length-1)metrics.finish();audio('clear');}
  note.textContent=n.kind==='times'?'내 힘 '+old.power+' × '+n.value+' = '+next.power:'내 힘 '+old.power+' + '+n.value+' = '+next.power;
  rebuild();
  if(state.phase==='clear')result('clear',old.power,n);
  else if(previousFocus)floors.querySelector('button[aria-disabled=false]')?.focus({preventScroll:true});
 }
 busy=false;spark.textContent='';
}
const syncRun=bindRunHud(runRecord,document.getElementById('run-clock'));
function retry(){if(busy)return;runRecord.retry();metrics.retry(level+1);reset(true);}
$('retry').onclick=retry;
$('continue').onclick=()=>{
 if(busy)return;
 if(state.phase==='fail'){retry();return;}
 if(state.phase!=='clear')return;
 if(level===stages.length-1){metrics.replay();runRecord.reset();level=0;}
 else{level++;metrics.enter(level+1);}
 reset(true);
};
$('support').onclick=()=>metrics.donate();
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'🔇':'🔊';$('sound').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');$('sound').setAttribute('aria-pressed',String(muted));if(!muted)audio('take');};
reset();
