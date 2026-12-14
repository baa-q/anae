// In-memory record for one complete session. Restarting a stage never erases time or moves.
export function createRunRecord(readTime=()=>Date.now()){
 let start=null,end=null,moves=0,retries=0;
 return {
  start(at=readTime()){if(start===null)start=at;},
  move(){if(end===null)moves++;},
  retry(){if(start!==null&&end===null)retries++;},
  finish(at=readTime()){if(start!==null&&end===null)end=Math.max(start,at);},
  reset(){start=null;end=null;moves=0;retries=0;},
  get active(){return start!==null&&end===null;},
  get elapsed(){return start===null?0:Math.max(0,Math.floor(((end??readTime())-start)/1000));},
  get moves(){return moves;},
  get result(){return end===null?null:{seconds:this.elapsed,moves,retries};},
 };
}
export function recordText(result,kind,release,summary){
 const time=result.seconds;
 return {
  value:kind==='moves'?result.moves+'수':Math.floor(time/60)+'분 '+String(time%60).padStart(2,'0')+'초',
  detail:(summary??('8판 완주 · '+(kind==='parking'?'이동 '+result.moves+'회 · ':'')+'재도전 '+result.retries+'회'))+(/^v\d+$/.test(release)?' · '+release:''),
 };
}
export function showRunRecord(el,{kind,record,summary}){
 if(!el)return;
 const result=record.result;
 el.hidden=!result;
 if(!result)return;
 const v=recordText(result,kind,el.ownerDocument.querySelector('.release-meta b')?.textContent,summary);
 el.querySelector('.run-value').textContent=v.value;
 el.querySelector('.run-detail').textContent=v.detail;
}

export function clockText(seconds){
 return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
// Does not start a record or publish analytics. The game calls sync at its own transitions.
export function bindRunHud(record,clock,moves){
 if(!clock)return ()=>{};
 let timer=0;
 function sync(){
  clearTimeout(timer);
  const time=clockText(record.elapsed);
  if(clock.textContent!==time)clock.textContent=time;
  if(moves&&moves.textContent!==String(record.moves))moves.textContent=record.moves;
  if(record.active&&!clock.ownerDocument.hidden)timer=setTimeout(sync,200);
 }
 clock.ownerDocument.addEventListener('visibilitychange',sync);
 sync();
 return sync;
}
