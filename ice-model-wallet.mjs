import {stations} from './ice-river-rules.mjs?v=11';
export const balance=(state,key)=>Math.max(0,(stations[key]?.cost||0)-(state.paid?.[key]||0));
export const openForPayment=(s,key)=>!!(stations[key]?.cost&&!s.bought[key]&&(!stations[key].requires||s.bought[stations[key].requires]));
export const cashStackSize=(cash)=>Math.min(16,Math.ceil(Math.max(0,cash)/5));
export function contribute(s,key,t,packet=5){
 if(!openForPayment(s,key)||!s.cash||packet<=0)return {spent:0,built:false};
 const spent=Math.min(packet,s.cash,balance(s,key));
 s.cash-=spent;
 s.paid??={};
 s.paid[key]=(s.paid[key]||0)+spent;
 const built=balance(s,key)===0;
 if(built){s.bought[key]=true;s[key+'Due']=t+.4;}
 return {spent,built};
}
