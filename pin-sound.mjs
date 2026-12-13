// Original synthesized game sounds; no microphone, downloads, or external soundtrack.
export function createPinSound(Audio=globalThis.AudioContext||globalThis.webkitAudioContext){
 let ctx,master,noise,coins,muted=false,prev={},variant=0;
 function ready(){
  if(muted||!Audio)return;
  try{
   if(!ctx||ctx.state==='closed'){
    prev={};
    ctx=new Audio();master=ctx.createGain();master.gain.value=.38;master.connect(ctx.destination);
    noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.56),ctx.sampleRate);
    const a=noise.getChannelData(0);let z=8577;
    for(let i=0;i<a.length;i++){z=(z*1664525+1013904223)>>>0;a[i]=(z/4294967296-.5)*2;}
    coins=[0.89,0.97,1.04,1.12].map((pitch,index)=>coinBuffer(pitch,index+1));
   }
   if(ctx.state!=='running'&&ctx.state!=='closed')ctx.resume().catch(()=>{});
  } catch {}
 }
 // A thin metal disk rings in uneven modes, not as a single pitched note.
 function coinBuffer(pitch,seed){
  const sr=ctx.sampleRate,buffer=ctx.createBuffer(1,Math.ceil(sr*.28),sr);
  const data=buffer.getChannelData(0);
  const modes=[[2190,.31,.051],[3127,.26,.034],[4221,.24,.028],[5713,.16,.019],[7138,.11,.011],[8917,.08,.008]]
   .filter(([f])=>f*pitch<sr*.47)
   .map(([f,g,d])=>({w:2*Math.PI*f*pitch/sr,g,d}));
  let prior=0;
  for(let i=0;i<data.length;i++){
   const t=i/sr;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const n=seed/2147483648-1;
   let value=(n-prior)*.17*Math.exp(-t/.0021);prior=n;
   for(const {w,g,d} of modes)value+=g*Math.sin(w*i)*Math.exp(-t/d);
   data[i]=value*Math.min(1,t/.0006);
  }
  return buffer;
 }
 function clink(at,gain,rate=1){
  const a=ctx.createBufferSource(),g=ctx.createGain();
  a.buffer=coins[variant++%coins.length];
  if(a.playbackRate)a.playbackRate.value=rate;
  g.gain.value=gain;a.connect(g);g.connect(master);a.start(at);
 }
 function tone(f,d,v,at,s='sine',down=1){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=s;o.frequency.setValueAtTime(f,at);
  if(down!==1)o.frequency.exponentialRampToValueAtTime(f*down,at+d);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+d);
  o.connect(g);g.connect(master);o.start(at);o.stop(at+d+.02);
 }
 function hiss(f,end,d,v,at,kind='bandpass'){
  const a=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();
  a.buffer=noise;filter.type=kind;filter.Q.value=.80;filter.frequency.setValueAtTime(f,at);filter.frequency.exponentialRampToValueAtTime(end,at+d);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v,at+.025);g.gain.exponentialRampToValueAtTime(.0001,at+d);
  a.connect(filter);filter.connect(g);g.connect(master);a.start(at);a.stop(at+d+.02);
 }
 function play(id,speed=95){
  if(muted||!ctx||!master||ctx.state==='closed')return;
  const at=ctx.currentTime+.009;
  if(at-(prev[id]??-10)<(id==='coin'?.057:id==='coin-impact'?.041:.12))return;
  prev[id]=at;
  try{
   if(id==='coin'){
    clink(at,.45);clink(at+.021,.29,1.13);clink(at+.052,.16,.92);
   }else if(id==='coin-impact'){
    const strength=Math.max(0,Math.min(1,(speed-34)/175));
    clink(at,.13+strength*.31,1+strength*.12);
    if(strength>.6)clink(at+.017,.11,.94);
   }else if(id==='pin'){
    tone(630,.057,.056,at,'triangle',.54);hiss(2300,1300,.087,.038,at);
   }else if(id==='steam'||id==='splash'){
    hiss(1800,720,.15,.035,at);tone(470,.075,.026,at,'sine',.66);
   }else if(id==='quench'){
    hiss(3300,980,.47,.12,at);hiss(780,260,.25,.069,at+.08,'lowpass');tone(382,.19,.06,at,'sine',.62);
   }else if(id==='bridge'){
    tone(133,.18,.15,at,'triangle',.55);hiss(680,290,.14,.066,at,'lowpass');tone(222,.08,.09,at+.055,'triangle',.67);
   }else if(id==='scale'||id==='latch'){
    tone(id==='scale'?174:803,.123,.10,at,'triangle',.68);tone(id==='scale'?290:1100,.08,.055,at+.025,'sine',.83);
   }else if(id==='miss'||id==='ember'){
    tone(265,.15,.077,at,'triangle',.44);hiss(470,170,.20,.047,at);
   }
  }catch{}
 }
 function mute(on){
  muted=!!on;
  if(ctx&&master){try{master.gain.setTargetAtTime(muted?0:.38,ctx.currentTime,.012);}catch{}}
  if(!muted)ready();
  return muted;
 }
 return {ready,play,mute,get muted(){return muted;}};
}
