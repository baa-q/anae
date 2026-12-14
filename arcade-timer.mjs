export function timerState(value,total,{elapsed=false,started=true}={}){
 const ratio=total>0?Math.min(1,Math.max(0,value/total)):0;
 return {ratio,visible:total>0,urgency:elapsed||!started?'calm':value<=5?'final':value<15?'warn':'calm'};
}
export function makeTimerBar({elapsed=false}={}){
 const rail=document.createElement('div'),fill=document.createElement('i');
 rail.className='arcade-timer-rail';rail.setAttribute('aria-hidden','true');rail.hidden=true;
 rail.dataset.direction=elapsed?'fill':'drain';rail.append(fill);document.body.append(rail);
 return (value,total,started=true)=>{
  const state=timerState(value,total,{elapsed,started});rail.hidden=!state.visible;
  const pct=String(Math.round(state.ratio*1000)/10)+'%';
  if(fill.style.height!==pct)fill.style.height=pct;
  if(rail.dataset.urgency!==state.urgency)rail.dataset.urgency=state.urgency;
 };
}
