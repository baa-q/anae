import {CUT_TOTAL} from './ice-manual-cutter.mjs?v=29';
export const SIZE={w:640,h:800};
export const stations={
 fish:{x:388,y:338,r:58,icon:'🎣',title:'얼음 물길'},
 cut:{x:302,y:536,r:34,icon:'▧',title:'손질대'},
 cashOut:{x:100,y:448,r:28,title:'판매 대금 수거'},
 cutOut:{x:252,y:523,r:22,title:'손질품 수거'},
 rodOut:{x:481,y:472,r:30,title:'낚싯대 생선 수거'},
 sell:{x:170,y:460,r:30,icon:'₩',title:'판매대'},
 rod:{x:414,y:465,r:32,icon:'🎣',title:'자동 낚싯대',cost:45},
 belt:{x:442,y:568,r:32,icon:'▤',title:'컨베이어',cost:95,requires:'rod'},
 helper:{x:274,y:387,r:27,icon:'♟',title:'낚시 동료 1',cost:155},
 helper2:{x:359,y:405,r:24,icon:'♟',title:'낚시 동료 2',cost:195,requires:'helper'},
 helper3:{x:535,y:500,r:24,icon:'♟',title:'낚시 동료 3',cost:245,requires:'helper2'},
 sellBelt:{x:172,y:502,r:25,icon:'▤',title:'판매 벨트',cost:125,requires:'belt'},
};
export const helperPosts={
 helper:{x:309,y:337,tx:326,ty:292,period:2.65,value:9},
 helper2:{x:402,y:391,tx:420,ty:343,period:2.42,value:9},
 helper3:{x:552,y:478,tx:576,ty:433,period:2.18,value:10}
};
export const buildingKeys=['rod','belt','sellBelt','helper','helper2','helper3'];
export const BUYERS_MAX=12, STOCK_MAX=24, RAW_DOCK_MAX=12, CASH_MAX=4096;
export const spots={cash:{x:105,y:437},packed:{x:263,y:516},raw:{x:481,y:470}};
export const spawn={x:307,y:416};
export const species=[
 {x:290,y:265,w:78,h:31,phase:.25,hp:2,value:5},
 {x:378,y:329,w:58,h:36,phase:2.7,hp:2,value:6},
 {x:463,y:362,w:71,h:36,phase:3.3,hp:3,value:8},
 {x:547,y:414,w:59,h:29,phase:5.2,hp:3,value:9},
 {x:207,y:224,w:60,h:33,phase:6,hp:1,value:5},
 {x:606,y:448,w:26,h:31,phase:4.7,hp:7,value:18},
 {x:119,y:184,w:53,h:43,phase:1.4,hp:2,value:5},
 {x:254,y:254,w:56,h:48,phase:2.3,hp:2,value:6},
 {x:418,y:349,w:44,h:52,phase:2.8,hp:3,value:7},
 {x:504,y:398,w:54,h:44,phase:4.5,hp:3,value:9},
 {x:575,y:426,w:52,h:39,phase:5.7,hp:4,value:10},
];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.09);
export function fishAt(f,t){
 const x=f.x+Math.sin(t*.66+f.phase)*f.w*.50;
 return {x,y:115+.56*x+Math.sin(t*1.04+f.phase)*f.h,face:Math.cos(t*.66+f.phase)>=0?1:-1};
}
export const inRiver=({x,y})=>Math.abs(y-(115+.56*x))<59&&x>=42;
export const snap=(x,y)=>({x:clamp(x,33,612),y:clamp(y,190,665)});
export function nextPoint(a,b,dt){
 const d=dist(a,b);
 if(d<.01)return a;
 const scale=Math.min(1,dt*188/d);
 return snap(a.x+(b.x-a.x)*scale,a.y+(b.y-a.y)*scale);
}
export const fresh=()=>({
 cash:0,marketCash:0,raw:[],ready:[],cutTray:[],dock:[],counter:[],
 bought:Object.fromEntries(buildingKeys.map(k=>[k,false])),sold:0,
 rodDue:0,rodHaul:0,beltDue:0,helperDue:0,helper2Due:0,helper3Due:0,sellBeltDue:0,saleDue:0,
 buyers:BUYERS_MAX,nextBuyer:0,hireTimes:{},helperHauls:{},manualCuts:[],feedTransit:null,saleTransit:null,upgrade:null
});
export function capacity(s){return 12+(s.bought.helper?8:0)+(s.bought.helper2?4:0)+(s.bought.helper3?4:0);}
export function haul(s,fish){
 if(s.raw.length>=capacity(s))return false;
 s.raw.push(fish.value);return true;
}
const reservedCutStock=s=>s.cutTray.length+(s.feedTransit?1:0)+(s.manualCuts?.length??0);
export function beginManualCut(s,t,from){
 if(!s.raw.length||reservedCutStock(s)>=STOCK_MAX)return false;
 (s.manualCuts??=[]).push({value:s.raw.shift(),born:t,arrive:t+CUT_TOTAL,from});
 return true;
}
function completeManualCuts(s,t){
 while(s.manualCuts?.length&&s.manualCuts[0].arrive<=t)s.cutTray.push(s.manualCuts.shift().value);
}
export function process(s){
 if(!s.raw.length||reservedCutStock(s)>=STOCK_MAX)return false;
 s.cutTray.push(s.raw.shift());return true;
}
export function pickUpFromCutter(s){
 const room=capacity(s)*2-s.ready.length;
 if(!s.cutTray.length||room<=0)return 0;
 const batch=s.cutTray.splice(0,room);
 s.ready.push(...batch);return batch.length;
}
export function collectCash(s){
 const amount=s.marketCash;s.cash+=amount;s.marketCash=0;return amount;
}
export function pickUpFromDock(s){
 const n=Math.min(s.dock.length,capacity(s)-s.raw.length);
 if(n<=0)return 0;
 s.raw.push(...s.dock.splice(0,n));return n;
}
export function deliver(s){
 const amount=Math.min(s.ready.length,STOCK_MAX-s.counter.length-(s.saleTransit?1:0));
 if(amount<=0)return false;
 s.counter.push(...s.ready.splice(0,amount));return true;
}
export const canBuild=(s,id)=>!!(stations[id]?.cost&&!s.bought[id]&&(!stations[id].requires||s.bought[stations[id].requires])&&s.cash>=stations[id].cost);
export function builtNow(s,id,t){
 s.bought[id]=true;
 s[id+'Due']=t+.4;
 if(helperPosts[id]){s.hireTimes[id]=t;s[id+'Due']=t+3.2;}
}
export function buy(s,id,t){
 if(!canBuild(s,id))return false;
 s.cash-=stations[id].cost;builtNow(s,id,t);return true;
}
export function machines(s,t,ev=[]){
 ev.length=0;
 completeManualCuts(s,t);
 if(s.rodHaul&&t>=s.rodHaul&&s.dock.length<RAW_DOCK_MAX){
  s.rodHaul=0;s.dock.push(7);ev.push('land:rod');
 }
 if(s.bought.rod&&!s.rodHaul&&t>=s.rodDue){
  s.rodDue=t+1.65;
  if(s.dock.length+Object.keys(s.helperHauls).length<RAW_DOCK_MAX){s.rodHaul=t+.72;ev.push('rod');}
 }
 if(s.feedTransit&&t>=s.feedTransit.arrive){
  s.cutTray.push(s.feedTransit.value);s.feedTransit=null;ev.push('cut-done');
 }
 if(s.bought.belt&&!s.feedTransit&&t>=s.beltDue&&s.dock.length>2&&reservedCutStock(s)<STOCK_MAX){
  s.beltDue=t+.72;s.feedTransit={value:s.dock.shift(),arrive:s.beltDue};ev.push('belt');
 }
 for(const id of ['helper','helper2','helper3']){
  if(!s.bought[id])continue;
  if(s.helperHauls[id]&&t>=s.helperHauls[id].until&&s.dock.length<RAW_DOCK_MAX){
   s.dock.push(s.helperHauls[id].value);delete s.helperHauls[id];ev.push('land:'+id);
  }
  if(!s.helperHauls[id]&&t>=s[id+'Due']&&s.dock.length+Object.keys(s.helperHauls).length+(s.rodHaul?1:0)<RAW_DOCK_MAX){
   const h=helperPosts[id];
   s[id+'Due']=t+h.period;
   s.helperHauls[id]={value:h.value,until:t+1.08};ev.push(id);
  }
 }
 // Only an installed, visible second belt may move stock to the counter.
 if(s.saleTransit&&t>=s.saleTransit.arrive){
  s.counter.push(s.saleTransit.value);s.saleTransit=null;ev.push('sell-done');
 }
 if(!s.reserveFillets&&s.bought.sellBelt&&!s.saleTransit&&t>=s.sellBeltDue&&s.cutTray.length&&s.counter.length<STOCK_MAX){
  s.sellBeltDue=t+.76;s.saleTransit={value:s.cutTray.shift(),arrive:s.sellBeltDue};ev.push('sellBelt');
 }
 if(s.buyers<BUYERS_MAX&&t>=s.nextBuyer){
  s.buyers++;s.nextBuyer=t+.56;ev.push('arrival');
 }
 if(!s.reserveFillets&&s.counter.length&&s.buyers>0&&t>=s.saleDue&&s.marketCash+s.counter[0]<=CASH_MAX){
  s.saleDue=t+.36;const value=s.counter.shift();s.marketCash+=value;s.sold++;s.buyers--;
  if(s.buyers===BUYERS_MAX-1)s.nextBuyer=t+.60;ev.push(['sale',value]);
 }
 return ev;
}
