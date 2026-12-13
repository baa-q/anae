// Endpoints are on the painted steel bench: belt-side hopper and tray-side outlet.
export const CUT_INLET={x:324,y:505,z:538,bx:324};
export const CUT_OUTLET={x:265,y:484,z:511,bx:265};
export const CUT_IN=.20;
export const CUT_WORK=.16;
export const CUT_OUT=.24;
export const CUT_TOTAL=CUT_IN+CUT_WORK+CUT_OUT;
const cap01=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
export function manualCutPose(job,t,landing){
 const age=t-job.born;
 if(age<CUT_IN){
  const u=cap01(age/CUT_IN),swallow=cap01((u-.65)/.35);
  return {kind:'fish',...hop(job.from,CUT_INLET,ease(u),16),scale:1-.48*swallow,alpha:1-.9*swallow};
 }
 if(age<CUT_IN+CUT_WORK)return null; // Entirely inside the machine.
 if(age>=CUT_TOTAL)return null;
 const u=cap01((age-CUT_IN-CUT_WORK)/CUT_OUT),emerge=cap01(u/.35);
 return {kind:'fillet',...hop(CUT_OUTLET,landing,ease(u),12),scale:.56+.44*emerge,alpha:.5+.5*emerge};
}
function hop(a,b,r,h){
 const mix=(x,y)=>x+(y-x)*r;
 return {x:mix(a.x,b.x),y:mix(a.y,b.y)-h*Math.sin(r*Math.PI),
  bx:mix(a.bx??a.x,b.bx??b.x),z:mix(a.z??a.y,b.z??b.y)+.15};
}
export function cutterPhase(jobs,t){
 let phase='idle';
 for(const job of jobs){
  const age=t-job.born;
  if(age>=CUT_IN&&age<CUT_IN+CUT_WORK)return 'working';
  if(age>=CUT_IN+CUT_WORK&&age<CUT_TOTAL)phase='output';
  else if(age<CUT_IN&&phase==='idle')phase='input';
 }
 return phase;
}
