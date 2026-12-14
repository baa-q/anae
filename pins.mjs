import {duckMusic} from './arcade-bgm.mjs?v=1';
function playEffect(...args){if(!audio.muted)duckMusic();audio.play(...args);}
import {gameMetrics} from './arcade-analytics.mjs?v=1';
const metrics=gameMetrics('pins');
import {createPinSound} from './pin-sound.mjs?v=27';
import {brushSprite} from './pin-brush-art.mjs?v=23';
import {WIDTH,HEIGHT,STEP,levels,initialPin,pullPin,stepPin} from './pin-rules.mjs?v=28';
import {boardArt,cargoArt} from './pin-board-art.mjs?v=28';
const $=x=>document.getElementById(x),board=$('pin-board'),controls=$('pin-controls');
const audio=createPinSound();
const scene=board.closest('main');
const mechanics=document.createElement('div'), mechanicsLabel=document.createElement('span'), mechanicsBar=document.createElement('progress');
mechanics.id='pin-mechanics';
mechanicsBar.setAttribute('aria-label','퍼즐 장치 상태');
mechanics.append(mechanicsLabel,mechanicsBar);
$('pin-story-lead').after(mechanics);
let mechanicsKey='';
const soundButton=$('pin-sound');
soundButton.onclick=()=>{
 const muted=audio.mute(!audio.muted);
 soundButton.textContent=muted?'🔇':'🔊';
 soundButton.setAttribute('aria-pressed',String(!muted));
 soundButton.setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');
 if(!muted)playEffect('coin');
};
const mark=(s)=>document.createElementNS('http://www.w3.org/2000/svg',s);
const themes=['snow','hearth','greenhouse','workshop','dawn','snow'];
const backgroundFor=theme=>new URL('./pin-stage-'+theme+'.webp?v=8',import.meta.url).href;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const linkedStage=Number(new URLSearchParams(location.search).get("stage")??1);
let idx=Number.isInteger(linkedStage)&&linkedStage>=1&&linkedStage<=levels.length?linkedStage-1:0,state,particles=[],awarded=new Set(),total=0,coinNodes=new Map(),handleNodes=new Map(),pinBars=new Map();
let bridgeDraw=-1,attempting=false;
let pullTimers=new Set(),last=0,acc=0,previousPhase='play',previousHeat=false,previousScale=false,lastHeat=-1,lastImpact=-1,displayedCoins=-1;
function drawStage(){
 const level=levels[idx];attempting=false;
 for(const t of pullTimers)clearTimeout(t);pullTimers.clear();
 $('pin-backdrop').style.setProperty('--pin-scene-art','url("'+backgroundFor(themes[idx])+'")');
 state=initialPin(level);bridgeDraw=-1;particles=[];last=0;acc=0;previousPhase='play';previousHeat=state.heat;previousScale=false;lastHeat=-1;lastImpact=-1;displayedCoins=-1;
 scene.dataset.pinPhase='play';$('pin-reset').textContent='다시 풀기';mechanicsKey='';
 board.classList.remove('scale-is-down');delete board.dataset.scaleProgress;board.dataset.phase='play';board.innerHTML=boardArt(level,idx,{backdrop:false});controls.replaceChildren();coinNodes=new Map();handleNodes=new Map();pinBars=new Map();
 for(const p of level.pins){
  const button=document.createElement('button');
  button.type='button';button.className='pin-handle';button.dataset.pin=p.id;
  button.setAttribute('aria-label',p.label+' 뽑기');
  button.style.setProperty('--x',p.x2/WIDTH*100+'%');button.style.setProperty('--y',p.y2/HEIGHT*100+'%');
  const drag={id:null,x:0,y:0,moved:false};
  button.onclick=e=>{if(!e.detail||!drag.moved)play(p.id);};
  const resetDrag=()=>{if(drag.id===null)return;drag.id=null;const bar=pinBars.get(p.id);bar.classList.remove('is-grabbed');bar.style.removeProperty('--pin-drag');};
  button.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||button.disabled)return;
   Object.assign(drag,{id:e.pointerId,x:e.clientX,y:e.clientY,moved:false});
   button.setPointerCapture?.(e.pointerId);
  });
  button.addEventListener('pointermove',e=>{
   if(drag.id!==e.pointerId||button.disabled)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y,bar=pinBars.get(p.id);
   if(Math.hypot(dx,dy)>11)drag.moved=true;
   if(dx>21&&Math.abs(dx)>Math.abs(dy)*1.18){resetDrag();play(p.id);}
   else if(dx>4&&Math.abs(dx)>Math.abs(dy)){bar.classList.add('is-grabbed');bar.style.setProperty('--pin-drag',dx*WIDTH/board.getBoundingClientRect().width+'px');}
   else if(bar.classList.contains('is-grabbed')){bar.classList.remove('is-grabbed');bar.style.removeProperty('--pin-drag');}
  });
  button.addEventListener('pointerup',()=>{audio.ready();resetDrag();});button.addEventListener('pointercancel',resetDrag);button.addEventListener('lostpointercapture',resetDrag);
  controls.append(button);handleNodes.set(p.id,button);
  pinBars.set(p.id,$('pin-wall-'+p.id));
 }
 const cargo=$('pin-bodies');
 for(const b of state.bodies){
  const node=mark('g');node.classList.add('pin-body');node.hiddenCargo=false;
  node.innerHTML=(b.kind==='water'?'<path class="pin-water-trail" d="M-3 0Q-2-8 0-15Q3-8 3 0Z" fill="#9ee8ff" opacity="0"/>':'')+cargoArt[b.kind];
  if(b.kind==='water')node.waterTrail=node.firstElementChild;
  cargo.append(node);coinNodes.set(b.id,node);
 }
 $('pin-level').textContent=(idx+1)+' / '+levels.length+' · '+level.name;
 $('pin-total').textContent='이번 놀이 · '+total+'개 전달';
 $('pin-story-lead').textContent=level.lead;
 $('pin-message').textContent=idx===0?'파란 고리를 눌러 금화를 보내요.':'어느 핀부터 뽑을까요?';
 $('pin-next').hidden=true;$('pin-next').textContent=idx+1<levels.length?'다음 퍼즐':'처음부터 즐기기';
 $('pin-hint').disabled=false;$('pin-count').max=level.coins;
 renderFrame(1);
}
function showMessage(message){if(message&&$('pin-message').textContent!==message)$('pin-message').textContent=message;}
function play(id){
 const level=levels[idx],now=state,handle=handleNodes.get(id);
 if(state.phase!=='play'||handle.disabled||state.pins.has(id))return;
 if(!attempting){attempting=true;metrics.attempt(idx+1);}
 const focused=document.activeElement===handle||document.activeElement===document.body;
 audio.ready();playEffect('pin');
 handle.disabled=true;
 pinBars.get(id).classList.add('is-pulled');
 $('pin-label-'+id)?.classList.add('is-unlatched');
 if(focused)[...handleNodes.values()].find(x=>!x.disabled)?.focus({preventScroll:true});
 const release=()=>{
  if(now!==state||!pullPin(level,state,id))return;
  showMessage(state.message);
 };
 // Keep the support closed until the ring has visibly slid beyond its slot.
 if(reduced)release();
 else{const t=setTimeout(()=>{pullTimers.delete(t);release();},210);pullTimers.add(t);}
}

function finish(){
 if(state.phase==='won')metrics.clear(idx+1);
 else if(state.phase==='lost')metrics.fail(idx+1);
 if(state.phase==='won'&&!awarded.has(idx)){
  awarded.add(idx);total+=state.collected;
  if(awarded.size===levels.length)metrics.finish();
 }
 scene.dataset.pinPhase=state.phase;
 board.dataset.phase=state.phase;
 if(state.phase==='lost')$('pin-reset').textContent='다시 도전';
 $('pin-total').textContent='이번 놀이 · '+total+'개 전달';
 $('pin-next').hidden=state.phase!=='won';$('pin-hint').disabled=true;
 for(const button of handleNodes.values())button.disabled=true;
 (state.phase==='won'?$('pin-next'):$('pin-reset')).focus({preventScroll:true});
}
function renderMechanics(level){
 let text='',value=0,max=1,tone='normal',barLabel='';
 if(level.gateLoad){
  const gateOpen=state.scaleDown, jam=state.scaleStall>0, heavy=state.gateLoad>=level.gateLoad.limit;
  text=gateOpen?'걸쇠 열림':jam?'걸쇠가 눌려 걸렸어요':heavy?'금화가 걸쇠를 누르는 중':state.scaleProgress>0?'저울이 걸쇠를 당기는 중':'걸쇠 하중';
  tone=gateOpen?'safe':(jam||heavy)?'danger':'normal';
  value=gateOpen?1:Math.min(1,state.gateLoad/level.gateLoad.limit);barLabel='걸쇠 하중';
 }else if(level.fireCycle){
  const f=level.fireCycle;
  text=state.heat?(state.relit?'불이 다시 붙었어요':'불이 켜져 있어요'):state.wetness<f.threshold+1.25?'곧 다시 타올라요':'불 꺼짐 · 물기';
  tone=state.heat?'danger':state.wetness<f.threshold+1.25?'warning':'water';
  max=f.max;value=state.wetness;barLabel='남은 물기';
 }else if(level.jumpGap){
  text=state.jumpFlight?'틈을 건넌 금화 '+state.jumpFlight+' / '+level.coins:'아래 경사에서 속도를 얻어요';
  max=level.coins;value=state.jumpFlight;tone='safe';barLabel='틈을 건넌 금화';
 }
 const key=[text,Math.round(value/max*36),max,tone,barLabel].join('|');
 if(mechanicsKey===key)return;mechanicsKey=key;
 if(!text){mechanics.dataset.visible='no';return;}
 mechanics.dataset.visible='yes';mechanics.dataset.tone=tone;
 mechanicsLabel.textContent=text;
 mechanicsBar.setAttribute('aria-label',barLabel);
 mechanicsBar.max=max;mechanicsBar.value=value;
}
function renderFrame(a){
 const level=levels[idx];
 renderMechanics(level);
 for(const b of state.bodies){
  const node=coinNodes.get(b.id);if(node.hiddenCargo===b.active){node.hiddenCargo=!b.active;node.style.visibility=b.active?'visible':'hidden';}
  if(b.active){const x=b.prevX+(b.x-b.prevX)*a,y=b.prevY+(b.y-b.prevY)*a;
   const angle=reduced?0:b.kind==='water'?Math.max(-48,Math.min(48,Math.atan2(-b.vx,Math.max(10,b.vy))*180/Math.PI)):(b.previousAngle+(b.angle-b.previousAngle)*a)*180/Math.PI;
   if(node.waterTrail){
    const wake=b.falling&&!reduced?Math.max(0,Math.min(.63,b.vy/320)):0;
    node.waterTrail.setAttribute('opacity',wake.toFixed(2));
    node.waterTrail.setAttribute('transform','scale(1 '+(wake*1.65).toFixed(2)+')');
   }
   const transform='translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+angle.toFixed(1)+')';
   if(node.cargoTransform!==transform){node.cargoTransform=transform;node.setAttribute('transform',transform);}
  }
 }
 if(displayedCoins!==state.collected){
  displayedCoins=state.collected;$('pin-count').value=state.collected;
  $('pin-meter').textContent=state.collected+' / '+levels[idx].coins;
  const fill=$('pin-chest-fill'),num=Math.min(12,state.collected);
  fill.setAttribute('visibility',num?'visible':'hidden');
  fill.innerHTML=Array.from({length:num},(_,i)=>brushSprite('coin',225+i%6*6.7+(i>=6?3:0),408-Math.floor(i/6)*5-(i%2)*2,8,5)).join('');
 }
 const heatBand=level.fireCycle?(state.heat?Math.min(2,Math.floor(state.wetness/level.fireCycle.threshold*3)):3):state.spentWater;
 if(lastHeat!==heatBand){
  lastHeat=heatBand;
  $('pin-fire-strength')?.setAttribute('transform','scale('+[1,.92,.84,.63][lastHeat]+' '+[1,.77,.55,.28][lastHeat]+')');
  const stove=$('pin-stove');if(stove)stove.dataset.waterHits=lastHeat;
 }
 const pivot=levels[idx].bridgePivot, bp=state.bridgeProgress;
 if(pivot&&bp!==bridgeDraw){
  bridgeDraw=bp;const angle=58*(1-bp*bp);
  $('pin-detour').setAttribute('transform','rotate('+angle.toFixed(2)+' '+pivot.x2+' '+pivot.y2+')');
  board.dataset.bridgeDown=bp===1?'yes':'no';
 }
 if(state.scaleImpact!==null&&lastImpact!==state.scaleProgress){
  lastImpact=state.scaleProgress;
  const p=state.scaleProgress, lean=-17*(1-(1-p)**2), drop=level.gateLoad?p:Math.max(0,(p-.35)/.65), offset=-(level.gateLoad?51:55)*drop;
  $('pin-seated-weight').setAttribute('opacity','1');
  $('pin-scale-arm').setAttribute('transform','rotate('+lean.toFixed(2)+' 282 173)');
  $('pin-latch').setAttribute('transform','translate('+offset.toFixed(2)+' 0)');

  const y=179+Math.sin(lean*Math.PI/180)*24;
  const cable='M'+Math.max(85,110+offset).toFixed(1)+' 242H85Q78 242 78 235L189 211Q199 210 205 202L305 '+y.toFixed(1);
  $('pin-scale-link').setAttribute('d',cable);$('pin-scale-link-shadow').setAttribute('d',cable);
  board.dataset.scaleProgress=p.toFixed(2);
 }
 if(previousHeat!==state.heat){previousHeat=state.heat;$('pin-stove')?.classList.toggle('is-cool',!state.heat);}
 if(previousScale!==state.scaleDown){previousScale=state.scaleDown;board.classList.toggle('scale-is-down',state.scaleDown);}
 for(const event of state.events.splice(0)){playEffect(event.type,event.speed);if(!reduced)burst(event);}
 if(previousPhase!==state.phase){previousPhase=state.phase;finish();}
}
function burst(event){
 const styles={
  steam:[4,.56,'#def5ff'],quench:[12,.84,'#e9fbff'],splash:[4,.38,'#78e2ff'],
  ember:[9,.48,'#ff9c58'],relight:[8,.43,'#ff9c58'],'gate-jam':[5,.36,'#ffab82'],bridge:[5,.46,'#eaca8e'],scale:[6,.42,'#f7c383'],latch:[5,.36,'#ffd584'],coin:[1,.38,'#ffeb9b']
 };
 const style=styles[event.type];if(!style)return;
 const [n,duration,color]=style;
 for(let i=0;i<n&&particles.length<64;i++){
  const mist=(event.type==='steam'||event.type==='quench')&&i%3!==2, spark=['coin','ember','bridge','scale','latch','gate-jam','relight'].includes(event.type);
  const node=mark(spark?'path':'circle');
  if(spark)node.setAttribute('d','M0-4l1.2 2.8L4 0l-2.8 1.2L0 4l-1.2-2.8L-4 0l2.8-1.2z');
  else node.setAttribute('r',mist?4.6+(i%3)*1.2:1.4+i%2);
  node.setAttribute('fill',color);node.setAttribute('opacity','0');
  $('pin-particles').append(node);
  const k=(i+.5)/n-.5;
  particles.push({node,x:event.x,y:event.y,vx:k*(mist?53:100),vy:-(mist?29:52)-i%4*9,gravity:mist?-24:152,age:0,duration:duration+i%3*.065,mist});
 }
}
function run(now){
 if(!last)last=now;
 const seconds=Math.min(.064,(now-last)/1e3);last=now;acc+=seconds;
 let before=state.message;
 while(acc>=STEP){stepPin(levels[idx],state);acc-=STEP;}
 if(before!==state.message)showMessage(state.message);
 renderFrame(state.phase==='play'?acc/STEP:1);
 for(let i=particles.length-1;i>=0;i--){
  const p=particles[i];p.age+=seconds;const t=p.age/p.duration;
  if(t>=1){p.node.remove();particles.splice(i,1);continue;}
  p.x+=p.vx*seconds;p.y+=p.vy*seconds;p.vy+=p.gravity*seconds;
  const zoom=p.mist?.46+t*2.3:1-t*.55;
  p.node.setAttribute('transform',`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${zoom.toFixed(2)})`);
  p.node.setAttribute('opacity',((1-t)*(p.mist?.53:1)).toFixed(2));
 }
 requestAnimationFrame(run);
}
$('pin-hint').onclick=()=>showMessage(levels[idx].hint);
$('pin-next').onclick=()=>{audio.ready();idx=(idx+1)%levels.length;if(!idx){metrics.replay();awarded.clear();total=0;}else metrics.enter(idx+1);drawStage();[...handleNodes.values()][0]?.focus({preventScroll:true});};
$('pin-reset').onclick=()=>{audio.ready();if(attempting)metrics.retry(idx+1);drawStage();[...handleNodes.values()][0]?.focus({preventScroll:true});};
drawStage();requestAnimationFrame(run);
