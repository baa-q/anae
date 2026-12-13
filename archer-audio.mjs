export function makeArcherAudio(Audio=globalThis.AudioContext||globalThis.webkitAudioContext){
 let ctx,master,noise,on=true,times={};
 function unlock(){
  if(!on||!Audio)return false;
  try{
   if(!ctx||ctx.state==='closed'){
    ctx=new Audio();times={};master=ctx.createGain();master.gain.value=.54;master.connect(ctx.destination);
    noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.2),ctx.sampleRate);
    const data=noise.getChannelData(0);let z=42869;
    for(let i=0;i<data.length;i++){z=(Math.imul(z,1664525)+1013904223)>>>0;data[i]=z/2147483648-1;}
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
   return true;
  }catch{return false;}
 }
 function voice(at,f,to,len,vol,type='sine'){
  const g=ctx.createGain(),o=ctx.createOscillator();
  o.type=type;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(to,at+len);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.005);
  g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g);g.connect(master);o.start(at);o.stop(at+len+.013);
 }
 function puff(at,f,to,len,vol){
  const o=ctx.createBufferSource(),g=ctx.createGain(),b=ctx.createBiquadFilter();o.buffer=noise;b.type='bandpass';b.Q.value=.78;
  b.frequency.setValueAtTime(f,at);b.frequency.exponentialRampToValueAtTime(to,at+len);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.004);
  g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(b);b.connect(g);g.connect(master);
  o.start(at);o.stop(at+len+.012);
 }
 function play(event){
  if(!on||ctx?.state!=='running')return false;
  const now=ctx.currentTime+.003,fade={bow:.061,hit:.063,coin:.068,buy:.15,damage:.14,wave:.98}[event];
  if(fade==null||now-(times[event]??-100)<fade)return false;
  times[event]=now;
  try{
   if(event==='bow'){voice(now,360,128,.084,.15,'triangle');puff(now,2500,880,.11,.12);}
   else if(event==='hit'){voice(now,225,90,.094,.18,'triangle');puff(now,730,365,.058,.09);}
   else if(event==='coin'){voice(now,2410,2300,.087,.13);voice(now+.010,3910,3770,.061,.057);}
   else if(event==='buy'){voice(now,440,510,.11,.13,'triangle');voice(now+.061,660,760,.13,.115);voice(now+.12,1046,1000,.16,.093);}
   else if(event==='damage'){puff(now,685,155,.17,.15);voice(now,151,62,.2,.19,'triangle');}
   else {voice(now,155,103,.21,.15,'triangle');voice(now+.155,195,145,.23,.12,'triangle');}
   return true;
  }catch{return false;}
 }
 function mute(off){
  on=!off;
  if(master&&ctx)try{master.gain.setTargetAtTime(on?.54:0,ctx.currentTime,.012);}catch{}
  if(on)unlock();
  return !on;
 }
 return {unlock,play,mute,get muted(){return !on;}};
}
