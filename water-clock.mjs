// Seconds per level; tutorials are untimed.
export const TIME_LIMITS=Object.freeze([0,0,85,95,105,115,120,130]);
export const LOW_TIME=15;
export const clockLabel=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');

export function makeClock(seconds){
 let left=seconds*1000,started=false,since=null,stopped=false;
 const remaining=now=>Math.max(0,left-(since===null?0:Math.max(0,now-since)));
 function pause(now){left=remaining(now);since=null;}
 return {
  get started(){return started;},
  get running(){return since!==null;},
  remaining,
  start(now,active=true){
   if(!seconds||started||stopped)return;
   started=true;if(active)since=now;
  },
  sync(now,active){
   if(!started||stopped)return;
   if(!active)pause(now);
   else if(since===null&&left>0)since=now;
  },
  stop(now){pause(now);stopped=true;},
 };
}
