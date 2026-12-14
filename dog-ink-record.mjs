// One score per eight-stage run. Drawing is free until a valid stroke is launched.
export function createInkRecord(){
 let saved=0,failed=0,failures=0,attempt=null;
 const units=n=>Math.round(Math.max(0,n));
 return {
  launch(limit,left){
   const cap=units(limit),remaining=Math.min(cap,units(left));
   attempt={spent:cap-remaining,remaining};
  },
  settle(outcome){
   if(!attempt)return 0;
   const n=outcome==='win'?attempt.remaining:attempt.spent;
   if(outcome==='win')saved+=n;
   else{failed+=n;failures++;}
   attempt=null;
   return n;
  },
  reset(){saved=0;failed=0;failures=0;attempt=null;},
  get total(){return {saved,failed,score:saved-failed,failures};},
 };
}
