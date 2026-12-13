export const BULK_ORDER=Object.freeze({target:72,seconds:66,batch:8,gap:.20});
export function startBulkOrder(){
 return {phase:'active',delivered:0,remaining:BULK_ORDER.seconds,nextHandOff:0};
}
export function tickBulkOrder(order,dt){
 if(order.phase!=='active'||!Number.isFinite(dt)||dt<=0)return order.phase;
 order.remaining=Math.max(0,order.remaining-dt);
 if(order.remaining<=1e-7){order.remaining=0;order.phase='lost';}
 return order.phase;
}
// Only boxed fish currently carried by the player can fill this contract.
export function handOffBulkOrder(order,packed,t){
 if(order.phase!=='active'||order.remaining<=0||t<order.nextHandOff)return 0;
 const n=Math.min(packed.length,BULK_ORDER.batch,BULK_ORDER.target-order.delivered);
 if(!n)return 0;
 packed.splice(0,n);
 order.delivered+=n;order.nextHandOff=t+BULK_ORDER.gap;
 if(order.delivered===BULK_ORDER.target)order.phase='won';
 return n;
}
const stock=['raw','ready','cutTray','dock','counter'];
const schedules=['rodDue','beltDue','sellBeltDue','saleDue','helperDue','helper2Due','helper3Due','nextBuyer'];
const crossing=['feedTransit','saleTransit'];
export function stashMarketStock(s,t){
 return {t,stock:Object.fromEntries(stock.map(k=>[k,s[k]])),
  due:Object.fromEntries(schedules.map(k=>[k,s[k]])),
  transits:Object.fromEntries(crossing.map(k=>[k,s[k]])),
  marketCash:s.marketCash,manualCuts:s.manualCuts,buyers:s.buyers};
}
export function openOrderStock(s,t){
 for(const key of stock)s[key]=[];
 for(const key of schedules)s[key]=t;
 s.reserveFillets=true;
 s.marketCash=0;s.manualCuts=[];s.feedTransit=s.saleTransit=null;
 s.rodHaul=0;s.helperHauls={};
}
export function restoreMarketStock(s,saved,t){
 const elapsed=t-saved.t;
 Object.assign(s,saved.stock);
 for(const key of schedules)s[key]=(saved.due[key]??saved.t)+elapsed;
 for(const key of crossing){const old=saved.transits[key];s[key]=old?{...old,arrive:old.arrive+elapsed}:null;}
 s.manualCuts=saved.manualCuts.map(old=>({...old,born:old.born+elapsed,arrive:old.arrive+elapsed}));
 s.marketCash=saved.marketCash;s.buyers=saved.buyers;
 s.reserveFillets=false;s.rodHaul=0;s.helperHauls={};
}
