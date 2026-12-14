export const capacity=4;
export function amount(board,from,to){
 if(from===to||!board[from]?.length||typeof board[to]!=="string")return 0;
 const a=board[from],b=board[to],color=a.at(-1);
 if(b.length>=capacity||(b.length&&b.at(-1)!==color))return 0;
 let run=0;for(let i=a.length-1;i>=0&&a[i]===color;i--)run++;
 return Math.min(run,capacity-b.length);
}
export function poured(board,from,to,count=amount(board,from,to)){
 if(!count)return null;
 const copy=board.slice(),a=board[from];copy[from]=a.slice(0,-count);copy[to]=board[to]+a.slice(-count);return copy;
}
export const full=tube=>tube.length===capacity&&[...tube].every(c=>c===tube[0]);
export const solved=board=>board.every(s=>!s.length||full(s));
const key=board=>board.slice().sort().join('|');
export function search(board,{limit=220000}={}){
 const queue=[{b:board,parent:-1,m:null}],seen=new Set([key(board)]);
 for(let k=0;k<queue.length;k++){
  const {b}=queue[k];
  if(solved(b)){
   const path=[];for(let i=k;queue[i].m;i=queue[i].parent)path.push(queue[i].m);
   return {path:path.reverse(),complete:true};
  }
  for(let a=0;a<b.length;a++)for(let z=0;z<b.length;z++){
   if(full(b[a])&&!b[z])continue;
   const c=poured(b,a,z);if(!c)continue;
   const id=key(c);if(seen.has(id))continue;
   if(queue.length>=limit)return {path:null,complete:false};
   seen.add(id);queue.push({b:c,parent:k,m:[a,z]});
  }
 }
 return {path:null,complete:true};
}
const level=(title,hint,...tubes)=>({title,hint,tubes:Object.freeze(tubes)});
export const levels=Object.freeze([
 level('처음 한 병','병을 고른 다음, 빈 병이나 같은 색 위에 부으세요.','BBBA','ACBC','CCAA','',''),
 level('같은 색끼리','같은 색이 붙어 있으면 빈자리만큼 한꺼번에 흘러요.','CCCB','BDDD','AADA','BABC','',''),
 level('빈 병은 하나','비어 있는 병에는 어떤 색이든 부을 수 있어요.','BBBC','ABCA','CCAA',''),
 level('두 수 앞','붓고 나서 어떤 색이 드러날지 먼저 살펴보세요.','DDAB','BCAC','ADBA','CCDB',''),
 level('병목','한 병에 같은 색 네 칸을 모으면 그 병은 완성이에요.','BEBE','CCCA','EDDA','ECDA','DBBA',''),
 level('빈 병 함정','지금 되는 수가 꼭 좋은 수는 아니에요.','ECAC','BBBC','DDCD','BEAE','DAAE',''),
 level('섣불리 붓지 마','빈 병이 사라지고 나면 어떤 수가 남을까요?','ABDB','BAED','CEBE','DACA','DCCE',''),
 level('마지막 한 색','같은 색을 합치는 순서까지 생각해 보세요.','DDAD','CEFC','EFCC','BAFE','FABE','ABDB','')
]);
export function attemptTracker(metrics){
 let moved=false,reportedFail=false;
 return {
  enter(stage){metrics.enter(stage);},
  move(stage){if(!moved){moved=true;metrics.attempt(stage);}},
  fail(stage,reason){if(moved&&!reportedFail){reportedFail=true;metrics.fail(stage,reason);}},
  clear(stage){if(moved)metrics.clear(stage);},
  reset(stage,restart=false){if(restart&&moved)metrics.retry(stage);moved=false;reportedFail=false;},
 };
}
