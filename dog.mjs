import {createInkRecord} from './dog-ink-record.mjs?v=1';
import {duckMusic} from './arcade-bgm.mjs?v=1';
import {makeTimerBar} from './arcade-timer.mjs?v=1';
import {W,H,ROUND,TICK,levels,extend,start,tick,length} from './dog-physics.mjs?v=4';
import {art} from './dog-art.mjs?v=4';
import {gameMetrics} from './arcade-analytics.mjs?v=4';
const $=id=>document.getElementById(id),board=$('board'),ctx=board.getContext('2d'),metrics=gameMetrics('dog');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
let idx=0,level=levels[0],stroke=[],round=null,phase='draw',pointer=null,guide=true;
let boxScale=1,offsetX=0,offsetY=0,dpr=1,raf=0,last=0,carry=0,now=0,reaction=0,muted=false,audio;
const inkRecord=createInkRecord();
let inkLeft=level.ink,inkChange=0;
let resultShown=false,oldTime='';
const stage=()=>idx+1,bar=makeTimerBar({elapsed:true});
function say(text){$('note').textContent=text;}
function sound(kind){
 if(muted)return;duckMusic(kind==='swarm'?.85:.32);
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
  const base={release:[308],swarm:[119,148,187,135,168],ouch:[520,215,145],clear:[523,659,784,1046]}[kind]??[];
  base.forEach((f,i)=>{
   const t=audio.currentTime+i*(kind==='swarm'?.15:.065),o=audio.createOscillator(),g=audio.createGain();
   o.type=kind==='swarm'?'triangle':'sine';o.frequency.setValueAtTime(f,t);
   o.frequency.exponentialRampToValueAtTime(f*(kind==='ouch'?.68:1.08),t+.12);
   g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(kind==='swarm'?.045:.086,t+.018);g.gain.exponentialRampToValueAtTime(.001,t+.155);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.175);
  });
 }catch{}
}
function showTime(t){
 bar(ROUND-t,ROUND);
 const value=Math.max(0,t).toFixed(1)+'초';if(value!==oldTime){$('time').textContent=value;oldTime=value;}
}
function showInkScore(){
 const {saved,failed,score}=inkRecord.total;
 for(const [id,value] of [['ink-saved',saved],['ink-failed','−'+failed],['ink-score',score]]){
  const el=$(id);if(el)el.textContent=value;
 }
}
function showInk(){
 const pct=inkLeft<=1e-6?0:Math.ceil(inkLeft/level.ink*100);
 $('ink').value=pct;
 $('ink').classList.toggle('low',pct<=20);
}
function paint(){
 if(!ctx)return;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,board.width,board.height);
 ctx.setTransform(dpr*boxScale,0,0,dpr*boxScale,dpr*offsetX,dpr*offsetY);
 art(ctx,level,{strokePoints:stroke,round,time:now,react:reaction,phase,guide:idx===0&&phase==='draw'&&guide&&!stroke.length,reduced:reduce.matches});
}
function fit(){
 const r=board.getBoundingClientRect();if(r.width<1||r.height<1)return;
 dpr=Math.min(2,devicePixelRatio||1);boxScale=Math.min(r.width/W,r.height/H);
 offsetX=(r.width-W*boxScale)/2;offsetY=(r.height-H*boxScale)/2;
 board.width=Math.round(r.width*dpr);board.height=Math.round(r.height*dpr);paint();
}
function reset(retry=false){
 if(retry&&phase==='win')return;
 const abandoned=retry&&phase==='fly';
 const cost=abandoned?inkRecord.settle('fail'):0;
 if(retry&&round)metrics.retry(stage());
 if(pointer!=null&&board.hasPointerCapture(pointer))board.releasePointerCapture(pointer);
 pointer=null;round=null;phase='draw';resultShown=false;carry=0;reaction=0;level=levels[idx];stroke=[];inkLeft=level.ink;showInk();
 $('result').hidden=true;$('step').textContent=stage()+' / '+levels.length;$('stage-title').textContent=level.title;
 $('retry').disabled=false;showInkScore();
 showTime(ROUND);say(abandoned?'이번 도전을 그만둬서 잉크 '+cost+' 차감.':level.hint);paint();
}
function result(){
 if(resultShown)return;resultShown=true;
 const win=phase==='win',finished=win&&idx===levels.length-1;
 $('result').hidden=false;
 $('result-title').textContent=win?(finished?'강아지 구조 완료!':'5초 버텼어요!'):'앗, 혹 났다!';
 $('result-msg').textContent=win?(finished?'여덟 판에서 모두 지켜냈어요.':'이번 판에 남긴 잉크 +'+inkChange+'!'):'이번에 쓴 잉크 '+inkChange+' 차감. 벌이 들어온 틈을 막아 보세요.';
 const card=$('ink-finish');
 if(card){
  const {saved,failed,score,failures}=inkRecord.total;
  card.hidden=!finished;
  if(finished){
   $('ink-final').textContent=score;
   const v=document.querySelector('.release-meta b')?.textContent;
   $('ink-breakdown').textContent='남긴 '+saved+' − 실패 차감 '+failed+' · 실패/포기 '+failures+'회'+(v?' · '+v:'');
  }
 }
 $('advance').textContent=win?(finished?'한 판 더':'다음 판'):'바로 다시';
 $('more').hidden=win&&!finished;$('support').hidden=!finished;
 $('result-title').focus({preventScroll:true});
}
function frame(ts){
 raf=0;const dt=last?Math.min(.045,(ts-last)/1000):0;last=ts;now+=dt;
 if(phase==='fly'){
  carry+=dt;
  while(carry>=TICK&&round.phase==='fly'){tick(round);carry-=TICK;}
  showTime(ROUND-round.time);
  if(round.phase!=='fly'){
   phase=round.phase;reaction=reduce.matches?.8:0;
   inkChange=inkRecord.settle(phase);showInkScore();
   if(phase==='win')$('retry').disabled=true;
   if(phase==='win'){
    metrics.clear(stage());if(idx===levels.length-1)metrics.finish();sound('clear');say('시바견을 지켰어요!');
   }else{metrics.fail(stage());sound('ouch');say('벌이 틈으로 들어왔어요!');}
  }
 }else if(['win','fail'].includes(phase)){
  reaction+=dt;if(reaction>=.52)result();
 }
 paint();
 if(!document.hidden)raf=requestAnimationFrame(frame);
}
function redrawLoop(){cancelAnimationFrame(raf);raf=0;last=0;if(!document.hidden)raf=requestAnimationFrame(frame);}
function point(e){
 const r=board.getBoundingClientRect();return [(e.clientX-r.left-offsetX)/boxScale,(e.clientY-r.top-offsetY)/boxScale];
}
function draw(e){
 const [x,y]=point(e);
 if(stroke.length===0&&(x<4||x>W-4||y<4||y>H-4))return;
 const r=extend(stroke,x,y,level.dog,level.land,inkLeft);
 if(r.used){inkLeft=Math.max(0,inkLeft-r.used);showInk();}
 if(inkLeft<=1e-6)say('잉크를 다 썼어요. 손을 떼면 벌떼가 나와요.');
 else if(r.bad)say('귀와 얼굴에 닿지 않게 돌아서 그려요.');
}
board.addEventListener('pointerdown',e=>{
 if(phase!=='draw'||pointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;
 e.preventDefault();stroke=[];inkLeft=level.ink;showInk();draw(e);if(!stroke.length)return;
 pointer=e.pointerId;guide=false;board.setPointerCapture(pointer);say('손을 떼면 선이 떨어지고 벌떼가 나와요.');
});
board.addEventListener('pointermove',e=>{
 if(e.pointerId!==pointer)return;
 for(const p of e.getCoalescedEvents?.()||[])draw(p);
 draw(e);
});
board.addEventListener('pointerup',e=>{
 if(e.pointerId!==pointer)return;
 draw(e);pointer=null;
 if(stroke.length<4||length(stroke)<16){reset();say('한 번에 조금 더 길게 그려 보세요.');return;}
 const seed=4351+idx*71;
 inkRecord.launch(level.ink,inkLeft);
 round=start(level,stroke,seed);phase='fly';carry=0;metrics.attempt(stage());sound('release');
 const launched=round;setTimeout(()=>{if(round===launched&&phase==='fly')sound('swarm');},160);
 say('벌떼를 5초만 막으면 성공!');
});
function cancel(e){if(e.pointerId===pointer){pointer=null;reset();}}
board.addEventListener('pointercancel',cancel);board.addEventListener('lostpointercapture',cancel);
$('retry').addEventListener('click',()=>reset(true));
$('advance').addEventListener('click',()=>{
 if(phase==='fail'){reset(true);return;}
 if(phase!=='win')return;
 if(idx===levels.length-1){idx=0;guide=true;inkRecord.reset();metrics.replay();}else{idx++;metrics.enter(stage());}
 reset();
});
$('support').addEventListener('click',()=>metrics.donate());
$('sound').addEventListener('click',()=>{
 muted=!muted;const b=$('sound');b.textContent=muted?'🔇':'🔊';b.setAttribute('aria-pressed',String(muted));b.setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');if(!muted)sound('release');
});
new ResizeObserver(fit).observe(board);document.addEventListener('visibilitychange',redrawLoop);
reset();fit();redrawLoop();
