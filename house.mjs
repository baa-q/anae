import {ITEMS,ROOMS,freshHouse,chooseHouse,settleHouse,continueHouse,retryHouse,houseScore} from './house-rules.mjs?v=3';
import {HOUSE_OPS_CONFIG} from './house-ops-config.mjs?v=3';
import {attachSupport} from './house-ops.mjs?v=3';
import {gameMetrics} from './arcade-analytics.mjs?v=1';
const metrics=gameMetrics('house'),hasDonation=attachSupport(HOUSE_OPS_CONFIG,metrics);
const $=id=>document.getElementById(id);
const scene=$('scene'),canvas=$('effects'),ctx=canvas.getContext('2d'),choices=$('choices'),next=$('advance');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let state=freshHouse(),stamp=performance.now(),timer=0,reactTimer=0,audio,muted=false,raf=0,W=1,H=1;
let noiseBuffer,reaction='none';
const props=new Set(['chair','sink','hearth','floor']);
const recipes={
 'chair-ok':'roof','chair-break':'tape','sink-ok':'window','sink-bowl':'wash','sink-towel':'news',
 'hearth-ok':'roof','hearth-logs':'wash','hearth-broom':'news','floor-ok':'roof','floor-rug':'tape','floor-glue':'news',
 'curtain-blackout':'news','curtain-screen':'tape','curtain-ok':'paint','rug-thick':'tape','rug-slip':'wash','rug-ok':'roof','lamp-pendant':'tape','lamp-candle':'news','lamp-ok':'window'
};
const newIcons=['cushion','wedge','bowl','towel','gasket','logs','broom','vent','rug','glue','plank'];
// First pair is the spot being repaired; remaining pairs are clear space around it.
const anchors={
 wind:[[21,39],[16,20],[43,29]],chair:[[68,79],[62,59],[83,72]],
 damp:[[64,40],[49,26],[76,25],[84,46]],leak:[[68,23],[43,21],[59,41],[86,35]],
 floor:[[71,87],[62,68],[86,72],[49,89]],sink:[[17,56],[15,31],[40,39],[40,56]],
 hearth:[[87,67],[68,45],[87,45],[71,65]],
 curtain:[[23,40],[14,19],[46,27],[45,47]],rug:[[80,71],[58,61],[81,52],[86,86]],
 lamp:[[57,59],[57,29],[80,37],[36,46]]
};
const stylingRooms=new Set(['curtain','rug','lamp']);
const decorIcons=['blackout','sheer','screen','rug','flatmat','smallmat','pendant','deskLamp','candle'];
const decorCoords=Object.fromEntries(decorIcons.map((id,i)=>[id,[(i%3)*50,Math.floor(i/3)*50]]));

const iconCoords=Object.fromEntries(newIcons.map((id,i)=>[id,[(i%3)*50,Math.floor(i/3)*100/3]]));
const panelTexture={mold:new Image(),news:new Image()};
panelTexture.mold.src=new URL('./house-wallpaper.webp?v=1',import.meta.url);
panelTexture.news.src=new URL('./house-paper.webp?v=1',import.meta.url);
function unlock(){
 if(muted)return false;
 try{
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)return false;if(!audio)audio=new C();
  if(audio.state!=='running')audio.resume().catch(()=>{});
  if(!noiseBuffer){
   noiseBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.24),audio.sampleRate);
   const data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }return true;
 }catch{return false;}
}
function sound(fx,delay=0){
 if(muted||!audio||!noiseBuffer)return;
 const at=audio.currentTime+delay+.01;
 try{
  const tone=(frequency,end,length,vol,offset=0,type='sine')=>{
   const t=at+offset,o=audio.createOscillator(),g=audio.createGain();o.type=type;
   o.frequency.setValueAtTime(frequency,t);o.frequency.exponentialRampToValueAtTime(end,t+length);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+length);
   o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+length+.01);
  };
  const brush=(frequency,length,vol)=>{
   const o=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();o.buffer=noiseBuffer;
   f.type='bandpass';f.frequency.value=frequency;f.Q.value=.95;
   g.gain.setValueAtTime(vol,at);g.gain.exponentialRampToValueAtTime(.0001,at+length);
   o.connect(f);f.connect(g);g.connect(audio.destination);o.start(at);o.stop(at+length+.005);
  };
  if(fx==='cheer'){
   tone(523,550,.13,.063,0,'triangle');tone(659,717,.16,.062,.075,'triangle');
   tone(784,830,.20,.059,.14,'triangle');tone(1047,1047,.25,.051,.24);
   brush(2050,.14,.075);
  }else if(fx==='sigh'){
   tone(337,246,.22,.075,0,'triangle');tone(247,158,.25,.048,.105,'sine');brush(530,.21,.041);
  }else if(fx==='window'){brush(650,.115,.21);tone(168,77,.18,.13,0,'triangle');tone(684,641,.20,.05,.12);tone(875,830,.19,.042,.22);}
  else if(fx==='paint'||fx==='roof'){brush(fx==='roof'?550:1300,.19,.17);tone(650,636,.18,.07,.15);tone(822,798,.19,.062,.27);tone(1090,1040,.33,.054,.38);}
  else if(fx==='tape'||fx==='news'){brush(1250,.20,.17);tone(163,68,.16,.095);}
  else if(fx==='mold'||fx==='wash'){tone(331,146,.24,.073);brush(760,.14,.085);}
 }catch{}
}
$('mute').addEventListener('click',()=>{
 muted=!muted;$('mute').textContent=muted?'🔇':'🔊';$('mute').setAttribute('aria-pressed',String(muted));
 $('mute').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');if(!muted)unlock();
});
function updateFocus(el){if(el&&!el.hidden)el.focus({preventScroll:true});}
function render(){
 const room=ROOMS[state.room],finished=state.phase==='finished',status=state.phase,choose=status==='choose';
 const styled=stylingRooms.has(room.id),fx=state.result?.fx;
 const fixed=new Set(state.fixed);if(state.result?.correct)fixed.add(room.id);
 scene.dataset.room=finished?'done':room.id;
 for(const k of ROOMS.map(r=>r.id))scene.classList.toggle('fixed-'+k,fixed.has(k));
 const saved={...state.rated};
 if(state.result?.rating!=null)saved[room.id]=state.selected;
 for(const id of ['hearth','curtain','rug'])scene.dataset[id]=saved[id]??'';
 for(const id of ['curtain','rug']){
  const choice=saved[id],el=scene.querySelector('.alt-'+id),pos=decorCoords[choice];
  el.hidden=!pos||['sheer','flatmat'].includes(choice);
  if(!el.hidden)el.style.backgroundPosition=pos[0]+'% '+pos[1]+'%';
 }
 scene.dataset.fx=fx??'';
 scene.dataset.reaction=finished?'win':reaction;
 $('actions').dataset.mode=status;
 const phaseLabel=styled?'홈스타일링':room.id==='sink'||room.id==='hearth'?'설비 수리':'집 살리기';
 $('step').textContent=finished?'오두막 완성':(state.room+1)+' / '+ROOMS.length+' · '+phaseLabel;
 $('room-title').textContent=finished?'따뜻한 우리 집':room.title;
 $('room-prompt').textContent=finished?'처음부터 하나씩 고쳐 온 바로 그 방이에요.':room.prompt;
 $('room-clue').textContent=finished?'':room.clue;
 scene.setAttribute('aria-label',finished?'수리가 끝난 오두막':room.title);
 const [[ax,ay],...places]=anchors[room.id],marker=$('marker');
 marker.hidden=!choose;
 marker.style.setProperty('--bubble-x',ax+'%');marker.style.setProperty('--bubble-y',ay+'%');
 choices.hidden=!choose;choices.replaceChildren();
 if(choose){
  for(const [index,id] of room.targets.entries()){
   const option=ITEMS[id],b=document.createElement('button'),pic=document.createElement('i');
   b.type='button';b.dataset.choice=id;pic.className='house-icon';pic.dataset.item=id;pic.setAttribute('aria-hidden','true');
   if(styled&&decorCoords[id]){const [x,y]=decorCoords[id];pic.classList.add('decor-atlas');pic.style.backgroundPosition=x+'% '+y+'%';}
   else if(iconCoords[id]){
    const [x,y]=iconCoords[id];pic.classList.add('wide-atlas');pic.style.backgroundPosition=x+'% '+y+'%';
   }
   const [x,y]=places[index],label=document.createElement('span');
   b.style.setProperty('--bubble-x',x+'%');b.style.setProperty('--bubble-y',y+'%');
   b.style.setProperty('--bubble-tail',Math.atan2((ay-y)*4/3,ax-x)+'rad');
   label.className='house-choice-label';label.textContent=room.id==='rug'&&id==='rug'?'두꺼운 러그':option.label;
   b.append(pic,label);b.addEventListener('click',()=>pick(id));choices.append(b);
  }
 }
 const msg=$('feedback');msg.dataset.state=status;
 msg.textContent=['miss','clear','rated'].includes(status)?(status==='rated'?(state.result.rating===3?'딱 좋아요 · ':state.result.rating===2?'조금 아쉬워요 · ':'가족은 다른 방법이 더 좋겠대요 · '):'')+state.result.text:'';
 const quick=status==='show'&&!state.result.correct&&state.result.rating===null;
 const end=$('outcome-actions');end.hidden=choose||(status==='show'&&!quick);
 next.textContent=finished?'한 판 더':(status==='miss'||quick)?'다시 고르기':state.room+1===ROOMS.length?'완성된 집 보기':state.room===6?'집 꾸미기':styled?'다음 꾸미기':'다음 수리';
 $('retry-choice').hidden=status!=='rated';
 $('more-games').hidden=!finished;
 $('house-support').hidden=!finished||!hasDonation;
 const score=$('house-score');
 score.hidden=!finished;
 if(finished){
  const result=houseScore(state), title=document.createElement('strong'),why=document.createElement('ul'),tip=document.createElement('small');
  title.textContent='가족 만족도 '+result.score+' / 100';
  for(const entry of result.entries){const li=document.createElement('li');li.textContent=entry.text;why.append(li);}
  tip.textContent=result.score===100?'세 군데 다 딱 맞게 골랐어요!':'한 판 더 해서 가족 만족도 100점에 도전해 보세요.';
  score.replaceChildren(title,why,tip);
 }
 if(['miss','clear','rated','finished'].includes(status))updateFocus(next);
 if(reduced.matches)draw(performance.now());
}
function pick(id){
 const prev=state;state=chooseHouse(state,id);if(prev===state)return;
 metrics.attempt(state.room+1);
 unlock();stamp=performance.now();reaction='expect';render();
 const fx=state.result.fx,correct=state.result.correct;
 sound(fx==='tape'?'window':fx==='mold'?'paint':recipes[fx]??fx,.02);
 if(fx==='tape'||fx==='mold')sound(fx,.46);
 clearTimeout(timer);clearTimeout(reactTimer);
 const reactionAt=reduced.matches?55:correct?240:fx==='mold'?610:465;
 reactTimer=setTimeout(()=>{if(state.phase==='show'){reaction=correct?'win':state.result.rating===null?'lose':'mild';if(reaction!=='mild')sound(correct?'cheer':'sigh');render();}},reactionAt);
 timer=setTimeout(()=>{state=settleHouse(state);if(state.phase==='miss')metrics.fail(state.room+1);render();},reduced.matches?100:fx==='mold'?1210:fx==='tape'?975:correct?810:920);
}
function progress(retry=false){
 clearTimeout(timer);clearTimeout(reactTimer);reaction='none';
 const previous=state;
 if(retry||state.phase==='miss'||(state.phase==='show'&&!state.result.correct&&state.result.rating===null)){
  if(state.phase==='show')metrics.fail(state.room+1);
  metrics.retry(state.room+1);
 }
 if(!retry&&(state.phase==='clear'||state.phase==='rated')){
  const r=state.result.rating;
  metrics.clear(state.room+1,r===null?'clear':r===3?'rated_high':r===2?'rated_mid':'rated_low');
 }
 if(!retry&&state.phase==='finished')metrics.replay();
 state=retry?retryHouse(state):state.phase==='finished'?freshHouse():continueHouse(state);
 if(state.room>previous.room)metrics.enter(state.room+1);
 if(state.phase==='finished'&&previous.phase!=='finished')metrics.finish();
 stamp=performance.now();render();
 if(state.phase==='choose')updateFocus(choices.firstElementChild);
}
next.addEventListener('click',()=>progress());
$('retry-choice').addEventListener('click',()=>progress(true));
const random=(n)=>((Math.sin(n*27.631+5.835)*44857.31)%1+1)%1;
function radial(x,y,rz,c0,c1){
 const g=ctx.createRadialGradient(x,y,0,x,y,rz);g.addColorStop(0,c0);g.addColorStop(1,c1);
 ctx.fillStyle=g;ctx.fillRect(x-rz,y-rz,rz*2,rz*2);
}
function line(points,width,ink){
 ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x*W,y*H):ctx.moveTo(x*W,y*H));ctx.stroke();
}
const frac=n=>n-Math.floor(n);
function snow(t,amount){
 ctx.lineCap='round';
 for(let i=0;i<48;i++){
  const u=frac(t*(.39+random(i+1)*.41)+random(i+80)),x=(.13+.18*random(i+32)+u*.49)*W;
  const y=(.28+.20*random(i+170)+.19*u+Math.sin(u*5+i)*.034)*H;
  const a=(1-u)*amount*(.35+.55*random(i+270));
  ctx.strokeStyle='rgba(214,236,250,'+a+')';ctx.lineWidth=Math.max(.6,W*(.002+.003*random(i+39)));
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+W*(.008+.018*u),y+H*.012);ctx.stroke();
 }
}
function mist(y,x,size,t,alpha){
 ctx.save();ctx.globalAlpha=alpha;
 const u=frac(t*.4);
 radial((x+u*.03)*W,(y-u*.023)*H,size*W,'#f0f6ff62','#f0f6ff00');
 ctx.restore();
}
function stain(y=.46,s=.18,strength=1){
 ctx.save();ctx.globalAlpha=strength;
 for(let i=0;i<19;i++){
  const x=(.69+(random(i+57)-.5)*s*1.6)*W,yy=(y+(random(i+125)-.5)*s)*H;
  radial(x,yy,W*(.032+.10*random(i+12)),'#524d3b50','#3f393100');
 }
 ctx.restore();
}
function damp(t,alpha){
 ctx.save();ctx.globalAlpha=alpha;
 for(let i=0;i<22;i++){
  const x=(.56+random(i+258)*.34)*W,y=(.27+random(i+12)*.28+.018*frac(t*.27+i*.28))*H;
  const size=.8+random(i+300)*W*.0058;
  ctx.fillStyle='#273f5060';ctx.beginPath();ctx.ellipse(x+size*.55,y+size*.56,size,size*1.36,.25,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#dff4ffb6';ctx.beginPath();ctx.ellipse(x,y,size*.66,size*1.09,.25,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
function leak(t,alpha){
 ctx.save();ctx.globalAlpha=alpha;line([[.68,.223],[.686,.27],[.693,.34],[.684,.39],[.699,.481]],Math.max(1,W*.0045),'#95c4e18f');
 for(let i=0;i<8;i++){
  const u=frac(t*.72-i*.116), x=(.683+Math.sin(u*7+i)*.012)*W, y=(.219+u*u*.51)*H;
  ctx.strokeStyle='#d7effa';ctx.lineWidth=Math.max(1,W*.0034);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.3,y+H*(.015+.018*u));ctx.stroke();
 }
 ctx.restore();
}
function paperReveal(t,material){
 const sheet=Math.min(1,t/.18),mold=material==='mold'?Math.max(0,Math.min(1,(t-.44)*2.5)):0;
 ctx.save();ctx.globalAlpha=.92*sheet;ctx.fillStyle=material==='mold'?'#adba9d':'#bebdae';
 const bend=material==='mold'?mold:Math.min(1,Math.max(0,t-.24)*2);
 ctx.beginPath();ctx.moveTo(W*.543,H*.274);ctx.lineTo(W*.879,H*(.277+bend*.016));
 ctx.lineTo(W*(.874-bend*.048),H*(.618-bend*.078));ctx.quadraticCurveTo(W*.729,H*(.63+bend*.035),W*.545,H*.625);ctx.closePath();
 ctx.clip();ctx.fillRect(W*.54,H*.27,W*.35,H*.37);
 const art=panelTexture[material];if(art?.naturalWidth)ctx.drawImage(art,W*.54,H*.27,W*.35,H*.37);
 if(bend>.15)radial(W*.871,H*.604,W*.16,'#191813b0','#2f272b00');
 ctx.restore();
 if(!mold)return;
 ctx.save();ctx.globalAlpha=mold;
 for(let i=0;i<34;i++){const x=(.556+random(i+64)*.30)*W,y=(.343+random(i+21)*.273)*H,rr=W*(.007+random(i+148)*.034)*mold;
  radial(x,y,rr,'#253c26d8','#64734f00');ctx.fillStyle='#30392c8a';ctx.beginPath();ctx.arc(x,y,rr*.17,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
function glints(origin,t){
 if(t>1.15)return;
 const strength=Math.max(0,1-t/1.15);
 for(let i=0;i<19;i++){
  const a=random(i*17)*2*Math.PI,d=(.014+t*.24)*random(i+48);
  const x=(origin[0]+Math.cos(a)*d)*W,y=(origin[1]+Math.sin(a)*d)*H,rr=W*(.002+random(i+88)*.006);
  ctx.fillStyle='rgba(255,231,160,'+strength+')';ctx.beginPath();ctx.arc(x,y,rr,0,Math.PI*2);ctx.fill();
 }
}
function droplets(x,y,t,end=.75){
 for(let i=0;i<8;i++){
  const u=frac(t*.9-i*.113),xx=x+Math.sin(i*.8)*.013*u,yy=y+(end-y)*u*u;
  line([[xx,yy],[xx,yy+.014]],Math.max(1,W*.004),'#d8effee0');
 }
}
function plankDust(x,y,t,alpha){
 ctx.save();ctx.globalAlpha=alpha;
 for(let i=0;i<22;i++){
  const u=frac(t*.62+i*.087),xx=(x+.19*(random(i+92)-.5)+u*.075)*W,yy=(y-.14*u-.051*random(i+82))*H;
  radial(xx,yy,W*(.008+.034*u),'#d3ab7e9c','#bb9b7500');
 }
 ctx.restore();
}
function repairProps(room,fx,t,age){
 const fixed=fx?.endsWith('-ok')||(room==='hearth'&&scene.dataset.hearth==='vent');
 if(room==='chair'){
  const x=.677,y=.821;
  if(!fixed){
   ctx.save();ctx.globalAlpha=.4+.23*Math.sin(t*5);line([[x-.041,y],[x-.069,y+.006]],W*.004,'#eed39b');
   line([[x-.027,y+.009],[x-.052,y+.018]],W*.004,'#eed39b');ctx.restore();
   if(fx==='chair-break')plankDust(x,y,t,Math.max(0,1-age*.52));
  }else{
   glints([.677,.812],age);
  }
 }
 if(room==='sink'){
  if(fx==='sink-bowl'){
   ctx.fillStyle='#4f351f';ctx.beginPath();ctx.ellipse(W*.167,H*.632,W*.039,H*.018,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#9cc3d1';ctx.beginPath();ctx.ellipse(W*.167,H*(.633-Math.min(.007,age*.011)),W*.031,H*.010,0,0,Math.PI*2);ctx.fill();
  }else if(fx==='sink-towel'){
   ctx.fillStyle='#6993a8a8';ctx.beginPath();ctx.ellipse(W*.167,H*.645,W*.055,H*.017,.07,0,Math.PI*2);ctx.fill();
  }
  if(!fixed){droplets(.165,.586,t,.643);radial(W*.163,H*.649,W*(.032+Math.min(.042,age*.014)),'#8eb6d69e','#40516f00');}
  else glints([.17,.57],age);
 }
 if(room==='hearth'||scene.dataset.hearth){
  if(scene.dataset.hearth!=='vent'){
   const more=scene.dataset.hearth==='logs'?1.5:scene.dataset.hearth==='broom'?.68:1;
   for(let i=0;i<15;i++){
    const u=frac(t*.26+random(i+39));const x=.888-Math.sin(i)*u*.07-u*.11,y=.777-u*.30,rr=(.026+.058*u)*W;
    radial(x*W,y*H,rr,'rgba(57,54,57,'+(.40*more*(1-u))+')','#4d4b5300');
   }
   if(fx==='hearth-broom')plankDust(.79,.79,t,.8);
  }else{
   const size=W*(.083+.008*Math.sin(t*9));radial(.899*W,.785*H,size,'#ffd375e0','#ff6d2a00');
   radial(.898*W,.772*H,W*.20,'#ed985169','#dd753100');glints([.81,.67],age);
  }
 }
 if(room==='floor'){
  if(fx==='floor-rug'){
   ctx.fillStyle='#a67955bc';ctx.beginPath();ctx.ellipse(W*.772,H*.869,W*.127,H*.045,.04,0,Math.PI*2);ctx.fill();
   plankDust(.77,.89,t,Math.max(0,.88-age*.65));
  }
  if(fx==='floor-glue')plankDust(.78,.88,t,.60);
  if(!fixed)radial(W*.801,H*.902,W*.11,'#7098ad84','#405f7900');
  else{
   line([[.666,.882],[.875,.912]],W*.016,'#be8b61');
   line([[.675,.876],[.88,.904]],W*.007,'#e3b785');
   glints([.78,.87],age);
  }
 }
}
function decorLight(room,fx,t,age){
 if(room==='curtain'){
  if(!fx)radial(W*.29,H*.40,W*.29,'#ffeeca3e','#ffeeca00');
  if(fx==='curtain-ok'){radial(W*.28,H*.37,W*.25,'#ffe6a063','#ffd28400');glints([.28,.35],age);}
 }
 if(room==='rug'){
  if(fx==='rug-thick')line([[.80,.86],[.893,.884]],W*.006,'#f4c97bcf');
  if(fx==='rug-ok')glints([.76,.90],age);
 }
 if(room==='lamp'){
  if(fx==='lamp-pendant')radial(W*.70,H*.18,W*.24,'#ffe295a6','#ffe29500');
  if(fx==='lamp-candle')radial(W*.675,H*.552,.061*W,'#fff4aa9c','#ffe9a700');
  if(fx==='lamp-ok'){radial(W*.587,H*.591,W*.20,'#ffde83b7','#ffe18c00');glints([.587,.591],age);}
  if(!fx)radial(W*.587,H*.591,W*.16,'#26304788','#252e3d00');
 }
}
function draw(now){
 if(!ctx)return;
 const t=reduced.matches?0:(now/1000),age=(now-stamp)/1000,fx=state.result?.fx,room=ROOMS[state.room].id;
 ctx.clearRect(0,0,W,H);
 if(room==='wind'&&fx!=='window'){
  const tape=fx==='tape'&&age<.49,alpha=tape?.13:1;
  const x=.269,y=.355;
  line([[.194,.318],[x,y],[.294,.396],[.322,.414]],Math.max(1,W*.005),'#e3f5f9d9');
  line([[.210,.386],[x,y],[.292,.325]],Math.max(.8,W*.003),'#a9d7e8cc');
  snow(t,alpha);
  mist(.725,.44,.07,t,.75);
 }
 if((room==='damp'||room==='leak')&&state.phase!=='finished'){
  if((room==='damp'&&fx!=='paint')||(room==='leak'&&fx!=='roof')){
   stain(room==='leak'?.401:.44,.23,fx==='wash'?.4:1);
   if(room==='leak')leak(t,1);
   if(room==='damp')damp(t,.85);
  }
  if(fx==='wash'){
   ctx.save();ctx.globalAlpha=Math.max(.16,1-age*.7);radial(W*.69,H*.44,W*.23,'#d0c99ccb','#ceb77700');ctx.restore();
   leak(t,1);
  }
  if(fx==='mold'||fx==='news')paperReveal(reduced.matches?1:age,fx);
 }
 if(props.has(room)||scene.dataset.hearth)repairProps(room,fx,t,age);
 if(fx==='window'&&age<.55){
  ctx.save();ctx.globalAlpha=Math.max(0,1-age/.55);
  line([[.112,.260],[.448,.260],[.448,.522],[.113,.522],[.112,.260]],Math.max(1,W*.009),'#eac698c2');ctx.restore();
 }
 if(fx==='roof'&&age<.62){ctx.save();ctx.globalAlpha=1-age/.62;line([[.636,.222],[.743,.222]],W*.025,'#9c6942');ctx.restore();}
 if(fx==='window'||fx==='paint'||fx==='roof')glints(fx==='window'?[.26,.37]:fx==='paint'?[.70,.45]:[.69,.22],age);
 if(stylingRooms.has(room)&&state.phase!=='finished')decorLight(room,fx,t,age);
 if(scene.classList.contains('fixed-curtain'))radial(W*.275,H*.40,W*.31,'#ffe6a25b','#ffd88300');
 if(scene.dataset.curtain==='blackout'||scene.dataset.curtain==='screen')radial(W*.263,H*.42,W*.29,scene.dataset.curtain==='blackout'?'#25253c92':'#24253656','#21213100');
 if(scene.classList.contains('fixed-lamp'))radial(W*.575,H*.597,W*.155,'#ffe694b4','#ffe79900');
}
function size(){
 if(!ctx)return;
 const b=scene.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);
 W=b.width;H=b.height;canvas.width=Math.max(1,Math.round(W*dpr));canvas.height=Math.max(1,Math.round(H*dpr));
 ctx.setTransform(dpr,0,0,dpr,0,0);draw(performance.now());
}
function frame(now){raf=0;draw(now);if(!document.hidden&&!reduced.matches)raf=requestAnimationFrame(frame);}
function resume(){cancelAnimationFrame(raf);raf=0;if(!document.hidden&&!reduced.matches)raf=requestAnimationFrame(frame);else draw(performance.now());}
if(ctx){new ResizeObserver(size).observe(scene);document.addEventListener('visibilitychange',resume);reduced.addEventListener?.('change',resume);}
window.addEventListener('pageshow',e=>{if(e.persisted){clearTimeout(timer);clearTimeout(reactTimer);reaction='none';state=freshHouse();metrics.reset();stamp=performance.now();render();resume();}});
render();size();if(ctx)resume();
