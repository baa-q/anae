import {WIDTH,HEIGHT,STEP,levels,initialPin,pullPin,stepPin} from './pin-rules.mjs?v=5';
const $=x=>document.getElementById(x),board=$('pin-board'),controls=$('pin-controls');
const mark=(s)=>document.createElementNS('http://www.w3.org/2000/svg',s);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pinColors={gold:'#ffce6b',water:'#9ce4e9',side:'#ffba8a',route:'#cde49d',drain:'#9ce4e9',exit:'#ffce6b'};
const labels={gold:'금화',water:'물방울',side:'불길 빼기',route:'우회 다리',drain:'배수관',exit:'출구'};
let idx=0,state,particles=[],awarded=new Set(),total=0,coinNodes=new Map(),handleNodes=new Map(),pinBars=new Map();
let last=0,acc=0,previousPhase='play',previousHeat=true,displayedCoins=-1;
try{const raw=JSON.parse(localStorage.getItem('baaq.pin.progress')??'[]');if(Array.isArray(raw))awarded=new Set(raw.filter(n=>Number.isInteger(n)&&levels[n]));}catch{}
for(const n of awarded)total+=levels[n].coins;
const line=(s,extra='')=>'<path d="M'+s.x1+' '+s.y1+'L'+s.x2+' '+s.y2+'" '+extra+'/>';
function chamber(x,y,w,h,kind){
 return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="10" fill="'+(kind==='water'?'#42657f55':'#9e775448')+'" stroke="'+(kind==='water'?'#77a6b1':'#b0836b')+'" stroke-opacity=".6"/>';
}
function markup(level){
 const any=id=>level.pins.some(p=>p.id===id);
 const fire=level.heat;
 const tracks=level.geometry.map((s,i)=>line(s,'stroke="'+(i<2?'#926b65':'#ab8277')+'" stroke-width="'+(i<2?3:5)+'"')).join('');
 return `<defs>
 <linearGradient id="room" x2="0" y2="1"><stop stop-color="#49384e"/><stop offset="1" stop-color="#282130"/></linearGradient>
 <linearGradient id="brass" x2="0" y2="1"><stop stop-color="#fff3ac"/><stop offset=".58" stop-color="#f9c65f"/><stop offset="1" stop-color="#b06b3e"/></linearGradient>
 <pattern id="wood" width="34" height="25" patternUnits="userSpaceOnUse"><path d="M0 24h34M18 0v24" stroke="#d39a814d" stroke-width=".7"/></pattern>
 </defs><rect width="360" height="396" fill="url(#room)"/><rect width="360" height="396" fill="url(#wood)" opacity=".42"/>
 <path d="M17 47L180 15l162 32M22 372h313" fill="none" stroke="#c99578" stroke-width="6" stroke-linecap="round"/>
 <circle cx="314" cy="67" r="22" fill="#7b645456"/><path d="M314 32v17m-9 15h18v17h-18z" fill="#e1a873" stroke="#b27f6b" stroke-width="2"/><path d="M311 67h6v11h-6z" fill="#fff0af"/>
 <text x="179" y="39" text-anchor="middle" fill="#fae0b7" font-size="11" font-weight="800">작은 집의 보물 창고</text>
 ${chamber(44,53,75,104,'gold')}${any('water')?chamber(147,48,56,55,'water')+'<path d="M151 112v94m49-94v94" stroke="#9ac7cf" stroke-opacity=".34" stroke-dasharray="4 4"/>':''}
 ${any('route')?'<path d="M257 152q-45 10-72 47" fill="none" stroke="#b2d696" stroke-opacity=".48" stroke-dasharray="4 4"/>':''}
 <path d="M56 166L258 286Q278 299 299 323" fill="none" stroke="#f0c298" stroke-opacity=".13" stroke-width="22" stroke-linecap="round"/>
 <g stroke-linecap="round" stroke-linejoin="round">${tracks}</g>
 <g id="pin-detour" visibility="hidden" stroke-linecap="round">${(level.deck||[]).map(s=>line(s,'stroke="#8bb29b" stroke-width="7"')+line(s,'stroke="#d4dfaa" stroke-width="2"')).join('')}</g>
 <g id="pin-stove"><rect x="${fire.x+4}" y="${fire.y+fire.h-8}" width="${fire.w-8}" height="13" rx="4" fill="#a66c60" stroke="#e5a676"/><g id="pin-fire">${[0,1,2].map(i=>'<path d="M'+(fire.x+10+i*14)+' '+(fire.y+fire.h-8)+'q-7-13 9-27q-2 12 4 12q6 6 1 15z" fill="'+(i===1?'#ffd182':'#ff9671')+'"/>').join('')}</g></g>
 ${any('side')?'<path id="pin-vent" d="M206 245q25-8 57-42h17" fill="none" stroke="#e5a181" stroke-opacity=".36" stroke-width="6" stroke-linecap="round"/><path d="M280 194h35l-5 33h-25z" fill="#775062" stroke="#b98375" stroke-width="2"/>':''}
 <g><rect x="238" y="348" width="76" height="28" rx="6" fill="#74514f" stroke="#d89c6e" stroke-width="2"/><path d="M246 351h61m-6 5v14m-47-14v14" stroke="#d9936a" stroke-opacity=".48"/><rect x="268" y="359" width="16" height="9" rx="3" fill="#ffd079"/><circle cx="276" cy="363.5" r="1.4" fill="#64454e"/></g>
 <g fill="#f0ab91"><circle cx="72" cy="319" r="8"/><path d="M65 329h14l6 24H60z"/><circle cx="101" cy="332" r="6" fill="#f6c29c"/><path d="M96 340h11l5 14H92z" fill="#a6c9bb"/></g>
 <text x="275" y="392" class="pin-label" text-anchor="middle">보물통</text>
 <g id="pin-bars">${level.pins.map(p=>line(p,'id="pin-wall-'+p.id+'" class="pin-track" fill="none" stroke="'+pinColors[p.kind]+'" stroke-width="5" stroke-linecap="round"')).join('')}</g>
 ${level.pins.map(p=>'<text x="'+((p.x1+p.x2)/2-4)+'" y="'+(p.y1+18)+'" class="pin-label" text-anchor="middle">'+labels[p.kind]+'</text>').join('')}
 <g id="pin-bodies"></g><g id="pin-particles"></g>`;
}
function drawStage(){
 const level=levels[idx];state=initialPin(level);particles=[];last=0;acc=0;previousPhase='play';previousHeat=true;displayedCoins=-1;
 board.innerHTML=markup(level);controls.replaceChildren();coinNodes=new Map();handleNodes=new Map();pinBars=new Map();
 for(const p of level.pins){
  const button=document.createElement('button');
  button.type='button';button.className='pin-handle';button.dataset.pin=p.id;
  button.setAttribute('aria-label',p.label+' 뽑기');
  button.style.setProperty('--x',p.x2/WIDTH*100+'%');button.style.setProperty('--y',p.y2/HEIGHT*100+'%');
  button.onclick=()=>play(p.id);controls.append(button);handleNodes.set(p.id,button);
  pinBars.set(p.id,$('pin-wall-'+p.id));
 }
 const cargo=$('pin-bodies');
 for(const b of state.bodies){
  const node=mark('g');node.classList.add('pin-body');node.hiddenCargo=false;
  node.innerHTML=b.kind==='gold'
  ?'<circle r="4.35" fill="url(#brass)" stroke="#ffd880" stroke-width=".75"/><path d="M0-2.5v5m-1.6-3h3l-3 3h3" fill="none" stroke="#995e3b" stroke-width=".7" stroke-linecap="round"/>'
  :'<path d="M0-4.3q-4 4-3.2 5.8a3.4 3.4 0 0 0 6.4 0Q4-.4 0-4.3Z" fill="#97dbed" stroke="#cbf3e8" stroke-width=".7"/>';
  cargo.append(node);coinNodes.set(b.id,node);
 }
 $('pin-level').textContent=(idx+1)+' / '+levels.length+' · '+level.name;
 $('pin-total').textContent='전달한 금화 '+total+'개';
 $('pin-message').textContent='어느 핀부터 뽑을까요?';
 $('pin-next').hidden=true;$('pin-next').textContent=idx+1<levels.length?'다음 퍼즐':'처음부터 즐기기';
 $('pin-hint').disabled=false;$('pin-count').max=level.coins;
 renderFrame(1);
}
function showMessage(message){if(message&&$('pin-message').textContent!==message)$('pin-message').textContent=message;}
function play(id){
 const level=levels[idx];
 if(!pullPin(level,state,id))return;
 const handle=handleNodes.get(id);handle.disabled=true;
 pinBars.get(id).style.opacity='.16';
 if(id==='route')$('pin-detour').setAttribute('visibility','visible');
 if(id==='side')$('pin-vent')?.setAttribute('stroke-opacity','1');
 showMessage(state.message);
 if(document.activeElement===handle||document.activeElement===document.body)
  [...handleNodes.values()].find(x=>!x.disabled)?.focus({preventScroll:true});
}
function finish(){
 if(state.phase==='won'&&!awarded.has(idx)){
  awarded.add(idx);total+=state.collected;
  try{localStorage.setItem('baaq.pin.progress',JSON.stringify([...awarded]));}catch{}
 }
 $('pin-total').textContent='전달한 금화 '+total+'개';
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
 }
 if(previousHeat!==state.heat){previousHeat=state.heat;$('pin-fire').style.opacity=state.heat?'1':'.12';}
 for(const event of state.events.splice(0)){
  if(reduced)continue;
  const p=mark('circle');p.classList.add('pin-spark');p.setAttribute('r',event.type==='coin'?'5':'7');p.setAttribute('fill',event.type==='coin'?'#ffeb9b':event.type==='ember'?'#ff785e':'#deeddf');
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
 for(const p of particles){p.life-=seconds*2.7;p.y-=seconds*34;p.node.setAttribute('cx',p.x);p.node.setAttribute('cy',p.y);p.node.setAttribute('opacity',Math.max(0,p.life));if(p.life<=0)p.node.remove();}
 particles=particles.filter(p=>p.life>0);
 requestAnimationFrame(run);
}
$('pin-hint').onclick=()=>showMessage(levels[idx].hint);
$('pin-next').onclick=()=>{idx=(idx+1)%levels.length;drawStage();[...handleNodes.values()][0]?.focus({preventScroll:true});};
$('pin-reset').onclick=()=>{drawStage();[...handleNodes.values()][0]?.focus({preventScroll:true});};
drawStage();requestAnimationFrame(run);
