// Deterministic arcade attrition independent of renderer/frame rate.
export const duelWeapons=Object.freeze({basic:Object.freeze({strength:1,duration:5.75}),rapid:Object.freeze({strength:1.30,duration:4.65}),heavy:Object.freeze({strength:1.63,duration:5.35}),pulse:Object.freeze({strength:1.86,duration:4.95})});
const ROUNDS=9,READY=.58;
const asCount=n=>Number.isFinite(n)?Math.min(1_000_000,Math.max(0,Math.floor(n))):0;
export function createDuel(own,enemy,weapon='basic'){
 const a=asCount(own),b=asCount(enemy),tier=Object.hasOwn(duelWeapons,weapon)?duelWeapons[weapon]:duelWeapons.basic;
 const margin=a*a*tier.strength-b*b,result=margin>1e-7?'win':margin< -1e-7?'loss':'draw';
 const survival=(count,other,remaining)=>other?Math.max(1,Math.min(count-1,Math.round(remaining))):count;
 const finalOwn=result==='win'?survival(a,b,Math.sqrt(Math.max(0,margin)/tier.strength)):0;
 const finalEnemy=result==='loss'?survival(b,a,Math.sqrt(Math.max(0,-margin))):0;
 return {startOwn:a,startEnemy:b,own:a,enemy:b,finalOwn,finalEnemy,result,elapsed:0,duration:(!a||!b)?0:tier.duration,round:0,outcome:(!a||!b)?result:null,ownLoss:0,enemyLoss:0};
}
function remaining(start,end,k){
 if(k===ROUNDS)return end;
 const f=k/ROUNDS,pacing=f*(.70+.30*f);
 return Math.max(start?1:0,start-Math.floor((start-end)*pacing));
}
export function stepDuel(d,seconds){
 d.ownLoss=0;d.enemyLoss=0;
 if(d.outcome||!Number.isFinite(seconds)||seconds<=0)return d;
 d.elapsed=Math.min(d.duration,d.elapsed+seconds);
 const k=Math.min(ROUNDS,Math.max(0,Math.floor(ROUNDS*(d.elapsed-READY)/(d.duration-READY)+1e-9)));
 if(k===d.round)return d;
 const own=remaining(d.startOwn,d.finalOwn,k),enemy=remaining(d.startEnemy,d.finalEnemy,k);
 d.ownLoss=d.own-own;d.enemyLoss=d.enemy-enemy;d.own=own;d.enemy=enemy;d.round=k;
 if(k===ROUNDS)d.outcome=d.result;
 return d;
}
