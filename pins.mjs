import {WIDTH,HEIGHT,STEP,levels,initialPin,pullPin,stepPin} from './pin-rules.mjs?v=10';
import {boardArt,cargoArt} from './pin-board-art.mjs?v=10';
const $=x=>document.getElementById(x),board=$('pin-board'),controls=$('pin-controls');
const mark=(s)=>document.createElementNS('http://www.w3.org/2000/svg',s);
const themes=['snow','hearth','greenhouse','workshop','dawn'];
const backgroundFor=theme=>new URL('./pin-stage-'+theme+'.webp?v=8',import.meta.url).href;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let idx=0,state,particles=[],awarded=new Set(),total=0,coinNodes=new Map(),handleNodes=new Map(),pinBars=new Map();
let pullTimers=new Set(),last=0,acc=0,previousPhase='play',previousHeat=false,previousScale=false,displayedCoins=-1;
function drawStage(){
 const level=levels[idx];
 for(const t of pullTimers)clearTimeout(t);pullTimers.clear();
 $('pin-backdrop').style.setProperty('--pin-scene-art','url("'+backgroundFor(themes[idx])+'")');
 state=initialPin(level);particles=[];last=0;acc=0;previousPhase='play';previousHeat=state.heat;previousScale=false;displayedCoins=-1;
 board.classList.remove('scale-is-down');board.dataset.phase='play';board.innerHTML=boardArt(level,idx,{backdrop:false});controls.replaceChildren();coinNodes=new Map();handleNodes=new Map();pinBars=new Map();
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
  button.addEventListener('pointerup',resetDrag);button.addEventListener('pointercancel',resetDrag);button.addEventListener('lostpointercapture',resetDrag);
  controls.append(button);handleNodes.set(p.id,button);
  pinBars.set(p.id,$('pin-wall-'+p.id));
 }
 const cargo=$('pin-bodies');
 for(const b of state.bodies){
  const node=mark('g');node.classList.add('pin-body');node.hiddenCargo=false;
  node.innerHTML=cargoArt[b.kind];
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
 const focused=document.activeElement===handle||document.activeElement===document.body;
 handle.disabled=true;
 pinBars.get(id).classList.add('is-pulled');
 $('pin-label-'+id)?.classList.add('is-unlatched');
 if(focused)[...handleNodes.values()].find(x=>!x.disabled)?.focus({preventScroll:true});
 const release=()=>{
  if(now!==state||!pullPin(level,state,id))return;
  if(id==='route')$('pin-detour').setAttribute('visibility','visible');
  showMessage(state.message);
 };
 // Keep the support closed until the ring has visibly slid beyond its slot.
 if(reduced)release();
 else{const t=setTimeout(()=>{pullTimers.delete(t);release();},210);pullTimers.add(t);}
}

function finish(){
 if(state.phase==='won'&&!awarded.has(idx)){
  awarded.add(idx);total+=state.collected;
 }
 board.dataset.phase=state.phase;
 $('pin-total').textContent='이번 놀이 · '+total+'개 전달';
 $('pin-next').hidden=state.phase!=='won';$('pin-hint').disabled=true;
 for(const button of handleNodes.values())button.disabled=true;
 (state.phase==='won'?$('pin-next'):$('pin-reset')).focus({preventScroll:true});
}
function renderFrame(a){
 for(const b of state.bodies){
  const node=coinNodes.get(b.id);if(node.hiddenCargo===b.active){node.hiddenCargo=!b.active;node.style.visibility=b.active?'visible':'hidden';}
  if(b.active){const x=b.prevX+(b.x-b.prevX)*a,y=b.prevY+(b.y-b.prevY)*a;
   const angle=reduced?0:(b.previousAngle+(b.angle-b.previousAngle)*a)*180/Math.PI;
   const transform='translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+angle.toFixed(1)+')';
   if(node.cargoTransform!==transform){node.cargoTransform=transform;node.setAttribute('transform',transform);}
  }
 }
 if(displayedCoins!==state.collected){
  displayedCoins=state.collected;$('pin-count').value=state.collected;
  $('pin-meter').textContent=state.collected+' / '+levels[idx].coins;
  const fill=$('pin-chest-fill'),num=Math.min(12,state.collected);
  fill.setAttribute('visibility',num?'visible':'hidden');
  fill.innerHTML=Array.from({length:num},(_,i)=>'<ellipse cx="'+(229+i%6*6.7+(i>=6?3:0))+'" cy="'+(411-Math.floor(i/6)*5-(i%2)*2)+'" rx="4.7" ry="2.6" stroke="#d69251" stroke-width=".65"/>').join('');
 }
 if(previousHeat!==state.heat){previousHeat=state.heat;$('pin-stove')?.classList.toggle('is-cool',!state.heat);}
 if(previousScale!==state.scaleDown){previousScale=state.scaleDown;board.classList.toggle('scale-is-down',state.scaleDown);}
 for(const event of state.events.splice(0)){
  if(reduced)continue;
  const p=mark(event.type==='coin'?'path':'circle');p.classList.add('pin-spark');
  if(event.type==='coin')p.setAttribute('d','M0-4l1.2 2.8L4 0l-2.8 1.2L0 4l-1.2-2.8L-4 0l2.8-1.2z');else p.setAttribute('r','5');
  p.setAttribute('fill',event.type==='coin'?'#ffeb9b':event.type==='ember'?'#ff785e':'#deeddf');
  $('pin-particles').append(p);particles.push({...event,node:p,life:1});
 }
 if(previousPhase!==state.phase){previousPhase=state.phase;finish();}
}
function run(now){
 if(!last)last=now;
 const seconds=Math.min(.064,(now-last)/1e3);last=now;acc+=seconds;
 let before=state.message;
 while(acc>=STEP){stepPin(levels[idx],state);acc-=STEP;}
 if(before!==state.message)showMessage(state.message);
 renderFrame(state.phase==='play'?acc/STEP:1);
 for(const p of particles){p.life-=seconds*2.7;p.y-=seconds*34;p.node.setAttribute('transform','translate('+p.x+' '+p.y+')');p.node.setAttribute('opacity',Math.max(0,p.life));if(p.life<=0)p.node.remove();}
 particles=particles.filter(p=>p.life>0);
 requestAnimationFrame(run);
}
$('pin-hint').onclick=()=>showMessage(levels[idx].hint);
$('pin-next').onclick=()=>{idx=(idx+1)%levels.length;if(!idx){awarded.clear();total=0;}drawStage();[...handleNodes.values()][0]?.focus({preventScroll:true});};
$('pin-reset').onclick=()=>{drawStage();[...handleNodes.values()][0]?.focus({preventScroll:true});};
drawStage();requestAnimationFrame(run);
