// Original, quiet synthesized phrases; no external sound files.
const themes={
 bridge:[.43,'triangle',[50,57,62,64,65,null,64,62,48,55,60,62,64,null,62,60]],
 pins:[.58,'sine',[55,62,67,71,null,67,64,62,53,60,65,69,null,65,62,60]],
 ice:[.64,'sine',[62,69,74,null,76,73,69,null,59,66,71,null,74,73,66,null]],
 archer:[.49,'triangle',[48,55,60,null,62,64,62,55,45,52,57,null,60,62,60,52]],
 house:[.61,'triangle',[53,60,65,69,null,67,65,60,50,57,62,65,null,64,62,57]],
 tower:[.52,'triangle',[50,null,57,62,65,64,62,null,46,null,53,58,62,60,58,null]],
 water:[.57,'sine',[60,67,null,72,74,null,76,72,57,64,null,69,72,null,74,69]],
 dog:[.47,'sine',[60,null,64,67,69,null,67,64,55,null,62,65,67,null,65,62]],
 park:[.55,'triangle',[48,60,null,67,69,67,null,64,53,65,null,69,72,69,null,67]]
};
const volume=.16;
let engine;
export function duckMusic(seconds=.30){engine?.duck(seconds);}
export function attachMusic(game,toggle,{initiallyMuted=false}={}){
 const theme=themes[game], AC=window.AudioContext||window.webkitAudioContext;
 if(!theme||!AC||!toggle||engine)return;
 const [beat,wave,phrase]=theme;
 let audio,master,next=0,index=0,job=0,enabled=!initiallyMuted,interacted=false,silentUntil=0;
 function envelope(target,at,time){master.gain.setTargetAtTime(target,at,time);}
 function note(midi,at,level,duration,kind=wave){
  const osc=audio.createOscillator(), gain=audio.createGain();
  osc.type=kind;osc.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(level,at+.055);
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(gain);gain.connect(master);osc.start(at);osc.stop(at+duration+.02);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
 }
 function schedule(){
  if(!audio||audio.state!=='running'||document.hidden||!enabled)return;
  const now=audio.currentTime;
  if(next<now)next=now+.045;
  while(next<now+.15){
   const key=phrase[index%phrase.length];
   if(key!==null)note(key,next,.12,beat*.92);
   if(index%4===0&&key!==null)note(key-12,next,.07,beat*1.8,'sine');
   index++;next+=beat;
  }
 }
 function stop(){
  clearInterval(job);job=0;toggle.dataset.bgmPlaying='false';
  if(master){const t=audio.currentTime;master.gain.cancelScheduledValues(t);envelope(.0001,t,.012);}
 }
 function start(){
  if(!interacted||!enabled||document.hidden)return;
  try {
   if(!audio){audio=new AC();master=audio.createGain();master.gain.value=.0001;master.connect(audio.destination);}
   audio.resume().then(()=>{
    if(job||!enabled||document.hidden)return;
    const t=audio.currentTime;master.gain.cancelScheduledValues(t);envelope(volume,t,.065);
    silentUntil=t;next=t+.10;schedule();job=setInterval(schedule,75);toggle.dataset.bgmPlaying='true';
   }).catch(()=>{});
  } catch {}
 }
 function gesture(event){
  if(!event.isTrusted||!(event.target instanceof Element)||event.target.closest('a,#sound,#mute,#pin-sound,[data-bgm-toggle]'))return;
  if(event.type==='keydown'&&(!['Enter',' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(event.key)||event.repeat))return;
  if(event.type==='pointerdown'&&event.button!==0)return;
  interacted=true;start();
 }
 function sync(){if(document.hidden){stop();}else{start();}}
 function click(){
  const label=toggle.getAttribute('aria-label')||'';
  enabled=!toggle.textContent.includes('🔇');
  if(enabled)start();else stop();
  toggle.setAttribute('aria-label',label.replace(/효과음|^소리/,'게임 소리')|| (enabled?'게임 소리 끄기':'게임 소리 켜기'));
 }
 toggle.dataset.bgmPlaying='false';
 new MutationObserver(click).observe(toggle,{childList:true,characterData:true,subtree:true});
 document.addEventListener('pointerdown',gesture,{capture:true,passive:true});
 document.addEventListener('pointerup',gesture,{capture:true,passive:true});
 document.addEventListener('keydown',gesture,true);
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',sync);
 engine={duck(seconds){
  if(!job||!master)return;const t=audio.currentTime;silentUntil=Math.max(silentUntil,t+seconds);
  master.gain.cancelScheduledValues(t);envelope(volume*.25,t,.018);envelope(volume,silentUntil,.075);
 }};
}
if(typeof document!=='undefined'){
 const game=document.body.dataset.bgm;
 if(game){
  let toggle=document.querySelector('#sound,#mute,#pin-sound');
  if(!toggle&&game==='ice'){
   toggle=document.createElement('button');toggle.type='button';toggle.dataset.bgmToggle='';toggle.textContent='🔊';
   toggle.setAttribute('aria-label','게임 소리 끄기');toggle.setAttribute('aria-pressed','false');
   document.body.append(toggle);
   toggle.onclick=()=>{const mute=toggle.textContent!=='🔇';toggle.textContent=mute?'🔇':'🔊';toggle.setAttribute('aria-pressed',String(mute));toggle.setAttribute('aria-label',mute?'게임 소리 켜기':'게임 소리 끄기');};
  }
  if(toggle){const muted=toggle.textContent.includes('🔇');toggle.setAttribute('aria-label',muted?'게임 소리 켜기':'게임 소리 끄기');attachMusic(game,toggle,{initiallyMuted:muted});}
 }
}
