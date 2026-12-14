import {duckMusic} from './arcade-bgm.mjs?v=1';
import {makeTimerBar} from './arcade-timer.mjs?v=1';
import {createRunRecord,showRunRecord} from './run-record.mjs?v=1';
import {amount,attemptTracker,full,levels,poured,solved} from './water-rules.mjs?v=2';
import {TIME_LIMITS,LOW_TIME,makeClock,clockLabel} from './water-clock.mjs?v=2';
import {colorName,layout,renderGlass} from './water-art.mjs?v=1';
import {gameMetrics} from './arcade-analytics.mjs?v=3';
const runRecord=createRunRecord();
const $=s=>document.getElementById(s),canvas=$('liquid'),scene=$('scene'),controls=$('tubes');
const ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const metrics=gameMetrics('water'),attempts=attemptTracker(metrics);
let idx=0,board=[],stage,selected=-1,prior=null,undoLeft=1,moves=0,pending=null,raf=0,view=null,W=0,H=0;
let outcome='',muted=false,audio,waterNoise;
let clock,clockJob=0;
const timer=$('timer'),bar=makeTimerBar();
const step=()=>idx+1;
function sound(effect){
 if(muted)return;duckMusic();
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume();
  const notes={select:[560],invalid:[185],pour:[440,385,320],clear:[560,700,840],undo:[540,410]}[effect];
  const now=audio.currentTime;
  if(effect==='pour'){
   if(!waterNoise){
    waterNoise=audio.createBuffer(1,Math.round(audio.sampleRate*.55),audio.sampleRate);
    const data=waterNoise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
   }
   const splash=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain(),at=now+.22;
   splash.buffer=waterNoise;filter.type='bandpass';filter.Q.value=.43;
   filter.frequency.setValueAtTime(1850,at);filter.frequency.exponentialRampToValueAtTime(890,at+.29);
   volume.gain.setValueAtTime(.001,at);volume.gain.exponentialRampToValueAtTime(.085,at+.065);volume.gain.exponentialRampToValueAtTime(.001,at+.39);
   splash.connect(filter);filter.connect(volume);volume.connect(audio.destination);splash.start(at);return;
  }
  notes.forEach((freq,i)=>{
   const osc=audio.createOscillator(),gain=audio.createGain(),start=now+i*.075;
   osc.type=effect==='invalid'?'triangle':'sine';osc.frequency.setValueAtTime(freq,start);
   osc.frequency.exponentialRampToValueAtTime(freq*(effect==='pour'?.69:1.12),start+.105);
   gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(effect==='invalid'?.035:.065,start+.012);
   gain.gain.exponentialRampToValueAtTime(.001,start+.15);
   osc.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+.16);
  });
 }catch{}
}
function paint(motion=null){
 if(view&&ctx)renderGlass(ctx,W,H,view,board,selected,motion);
}
function size(){
 const rect=scene.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
 if(rect.width<10||rect.height<30)return;
 W=rect.width;H=rect.height;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 ctx?.setTransform(dpr,0,0,dpr,0,0);
 view=layout(W,H,stage.tubes.length);
 layoutButtons();paint(pending?{...pending,t:pending.progress}:null);
}
new ResizeObserver(size).observe(scene);
function layoutButtons(){
 if(!view)return;
 const {w,h,positions}=view;
 [...controls.children].forEach((b,i)=>{
  const {x,y}=positions[i],width=Math.max(44,w+12),height=Math.max(44,h+15);
  Object.assign(b.style,{left:(x-width/2)+'px',top:(y-7)+'px',width:width+'px',height:height+'px'});
 });
}
function label(s){
 return [...s].reverse().map(colorName).join(', ');
}
function updateBtns(){
 [...controls.children].forEach((btn,i)=>{
  const tube=board[i];btn.setAttribute('aria-pressed',String(selected===i));
  btn.setAttribute('aria-label',`${i+1}번 병. ${tube?'위에서부터 '+label(tube):'빈 병'}${full(tube)?'. 정리 완료':''}`);
 });
 $('undo').disabled=!prior||!undoLeft||Boolean(pending)||['clear','finish','timeout'].includes(outcome);
 $('undo').querySelector('span').textContent=undoLeft;
 $('moves').textContent=moves+'번 붓기';
}
function build(){
 controls.replaceChildren();
 for(let i=0;i<board.length;i++){
  const b=document.createElement('button');b.type='button';b.className='tube';b.dataset.tube=i;
  b.addEventListener('click',()=>tap(i));controls.append(b);
 }
 updateBtns();
}
function say(text){$('note').textContent=text;}
function drawClock(now=performance.now()){
 clearTimeout(clockJob);clockJob=0;
 if(!TIME_LIMITS[idx])return;
 const ms=clock.remaining(now),secs=Math.ceil(ms/1000);
 timer.textContent=clockLabel(secs);bar(ms/1000,TIME_LIMITS[idx],clock.started);
 const low=clock.started&&secs<=LOW_TIME;
 timer.dataset.low=String(low);
 if(clock.running&&!outcome&&!document.hidden){
  if(ms<=0){expire(now);return;}
  clockJob=setTimeout(drawClock,Math.max(16,ms-(secs-1)*1000));
 }
}
function syncClock(now=performance.now()){
 clock.sync(now,!document.hidden&&!outcome);
 drawClock(now);
}
function expire(now){
 if(outcome||!clock.started)return;
 clock.stop(now);
 if(pending){
  // Finish any previously accepted non-winning move before showing the result.
  cancelAnimationFrame(raf);raf=0;board=pending.after;pending=null;moves++;
 }
 selected=-1;paint();
 attempts.fail(step(),'timeout');
 show('timeout',now);
 say('시간이 다 됐어요. 이 판부터 다시 할 수 있어요.');
}
function hasTime(now=performance.now()){
 if(clock.started&&clock.remaining(now)<=0){expire(now);return false;}
 return true;
}
function reset(restart=false){
 cancelAnimationFrame(raf);raf=0;pending=null;clearTimeout(clockJob);clockJob=0;
 if(restart)runRecord.retry();
 attempts.reset(step(),restart);stage=levels[idx];board=stage.tubes.slice();selected=-1;prior=null;undoLeft=1;moves=0;outcome='';
 clock=makeClock(TIME_LIMITS[idx]);timer.hidden=!TIME_LIMITS[idx];drawClock();
 $('result').hidden=true;controls.inert=false;
 $('step').textContent=step()+' / '+levels.length;
 $('stage-title').textContent=stage.title;say(stage.hint);
 build();size();attempts.enter(step());
}
function show(type,now=performance.now()){
 outcome=type;syncClock(now);
 $('result-title').textContent={timeout:'시간이 다 됐어요!',failed:'여기서 막혔어요!',clear:'깔끔하게 정리했어요!',finish:'색깔물 정리 완료!'}[type];
 $('result-detail').textContent=type==='timeout'?'순서를 바꿔 이 판만 다시 도전해 보세요.':type==='failed'?'지금 남은 색은 옮길 자리가 없어요. 붓는 순서를 바꿔 보세요.':type==='finish'?'여덟 판의 색을 모두 맞췄어요.':moves+'번 만에 모든 색을 모았어요.';
 if(type==='finish')showRunRecord($('run-record'),{kind:'time',record:runRecord});else $('run-record').hidden=true;
 $('result-main').textContent=(type==='failed'||type==='timeout')?'이 판 다시':type==='finish'?'한 판 더':'다음 판';
 $('result-alt').textContent='한 수 되돌리기';
 $('result-alt').hidden=type!=='failed'||!undoLeft||!prior;
 $('result-lobby').hidden=type==='clear';$('support').hidden=type!=='finish';
 controls.inert=true;$('result').hidden=false;updateBtns();
 $('result-title').focus({preventScroll:true});
}
function stranded(){
 return !board.some((s,i)=>board.some((d,j)=>!(full(s)&&!d)&&amount(board,i,j)>0));
}
function complete(m){
 pending=null;board=m.after;moves++;paint();updateBtns();
 if(solved(board)){
  attempts.clear(step());sound('clear');
  if(step()===levels.length){runRecord.finish(m.recordAt);metrics.finish();show('finish');}else show('clear');
  say('모든 물이 색깔별로 모였어요.');return;
 }
 if(stranded()){attempts.fail(step());show('failed');say('더 부을 수 있는 곳이 없어요.');}
 else say('다음 병을 골라 주세요.');
}
function pour(from,to,count){
 const after=poured(board,from,to,count),color=board[from].at(-1);
 const start=performance.now();
 if(!after||!hasTime(start))return;
 runRecord.start();
 clock.start(start,!document.hidden);
 if(solved(after))clock.stop(start); // A legal last pour before zero counts even if its animation runs longer.
 drawClock(start);
 attempts.move(step());prior={board,from};selected=-1;sound('pour');
 const m={after,from,to,count,color,progress:0,recordAt:Date.now()};pending=m;updateBtns();
 if(reduce.matches){complete(m);return;}
 const duration=650+count*58;
 function draw(t){
  if(pending!==m||(!solved(m.after)&&!hasTime(t)))return;
  const progress=Math.max(0,Math.min(1,(t-start)/duration));
  if(progress===1){raf=0;complete(m);return;}
  m.progress=progress;paint({...m,t:progress});raf=requestAnimationFrame(draw);
 }
 raf=requestAnimationFrame(draw);
}
function tap(i){
 if(pending||outcome||!hasTime())return;
 if(selected===i){selected=-1;say(stage.hint);updateBtns();paint();return;}
 if(selected===-1){
  if(!board[i].length){say('먼저 물이 든 병을 골라 주세요.');return;}
  selected=i;sound('select');say('빈 병 또는 맨 위가 같은 색인 병을 골라요.');updateBtns();paint();return;
 }
 const count=amount(board,selected,i);
 if(count){pour(selected,i,count);return;}
 sound('invalid');
 if(board[i].length===4||board[i].at(-1)!==board[selected].at(-1)){
  if(board[i].length)selected=i;
  say('붓지 않았어요. 빈 병이나 같은 색 위에 부을 수 있어요.');updateBtns();paint();
 }
}
function undo(){
 if(pending||!prior||!undoLeft||['clear','finish','timeout'].includes(outcome)||!hasTime())return;
 const from=prior.from;board=prior.board;prior=null;undoLeft=0;selected=-1;moves=Math.max(0,moves-1);outcome='';
 $('result').hidden=true;controls.inert=false;syncClock();say('한 수 되돌렸어요. 다른 병을 골라 보세요.');sound('undo');updateBtns();paint();
 controls.querySelector('[data-tube="'+from+'"]')?.focus({preventScroll:true});
}
$('undo').addEventListener('click',undo);$('result-alt').addEventListener('click',undo);
$('retry').addEventListener('click',()=>reset(true));
$('result-main').addEventListener('click',()=>{
 if(outcome==='failed'||outcome==='timeout')reset(true);
 else if(outcome==='clear'){idx++;reset();}
 else if(outcome==='finish'){metrics.replay();runRecord.reset();idx=0;reset();}
 controls.firstElementChild?.focus({preventScroll:true});
});
$('sound').addEventListener('click',()=>{
 muted=!muted;const b=$('sound');b.textContent=muted?'🔇':'🔊';b.setAttribute('aria-pressed',String(muted));b.setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');if(!muted)sound('select');
});
$('support').addEventListener('click',()=>metrics.donate());
document.addEventListener('visibilitychange',()=>syncClock());
window.addEventListener('pageshow',e=>{if(e.persisted){idx=0;runRecord.reset();metrics.reset();reset();}});
reset();
