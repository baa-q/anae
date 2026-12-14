// In-memory record for one complete session. Restarting a stage never erases time or moves.
export function createRunRecord(readTime=()=>Date.now()){
 let start=null,end=null,moves=0,retries=0;
 return {
  start(at=readTime()){if(start===null)start=at;},
  move(){if(end===null)moves++;},
  retry(){if(start!==null&&end===null)retries++;},
  finish(at=readTime()){if(start!==null&&end===null)end=Math.max(start,at);},
  reset(){start=null;end=null;moves=0;retries=0;},
  get result(){return end===null?null:{seconds:Math.floor((end-start)/1000),moves,retries};},
 };
}
export function recordText(result,kind,release){
 const time=result.seconds;
 return {
  value:kind==='moves'?result.moves+'수':Math.floor(time/60)+'분 '+String(time%60).padStart(2,'0')+'초',
  detail:'8판 완주 · 재도전 '+result.retries+'회'+(/^v\d+$/.test(release)?' · '+release:''),
 };
}
export function showRunRecord(el,{kind,record}){
 const result=record.result;
 el.hidden=!result;
 if(!result)return;
 const v=recordText(result,kind,el.ownerDocument.querySelector('.release-meta b')?.textContent);
 el.querySelector('.run-value').textContent=v.value;
 el.querySelector('.run-detail').textContent=v.detail;
}
