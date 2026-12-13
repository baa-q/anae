export const SIZE={w:640,h:800};
export const stations={
 fish:{x:388,y:338,r:58,icon:'🎣',title:'얼음 물길'},
 cut:{x:282,y:525,r:34,icon:'▧',title:'손질대'},
 sell:{x:170,y:460,r:30,icon:'₩',title:'판매대'},
 rod:{x:450,y:465,r:32,icon:'🎣',title:'자동 낚싯대',cost:45},
 belt:{x:442,y:568,r:32,icon:'▤',title:'컨베이어',cost:95,requires:'rod'},
 helper:{x:258,y:351,r:31,icon:'♟',title:'낚시 동료',cost:155,requires:'belt'},
};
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
export const fresh=()=>({cash:0,raw:[],ready:[],cutTray:[],dock:[],counter:[],bought:{rod:false,belt:false,helper:false},sold:0,rodDue:0,beltDue:0,helperDue:0,saleDue:0,upgrade:null});
export function capacity(s){return s.bought.helper?20:12;}
export function haul(s,fish){
 if(s.raw.length>=capacity(s))return false;
 s.raw.push(fish.value);return true;
}
export function process(s){
 if(!s.raw.length||s.ready.length>=capacity(s)*2)return false;
 s.ready.push(s.raw.shift());return true;
}
export function pickUpFromCutter(s){
 const room=capacity(s)*2-s.ready.length;
 if(!s.cutTray.length||room<=0)return 0;
 const batch=s.cutTray.splice(0,room);
 s.ready.push(...batch);return batch.length;
}
export function deliver(s){
 if(!s.ready.length)return false;
 s.counter.push(...s.ready.splice(0));return true;
}
export const canBuild=(s,id)=>!!(stations[id]?.cost&&!s.bought[id]&&(!stations[id].requires||s.bought[stations[id].requires])&&s.cash>=stations[id].cost);
export function buy(s,id,t){
 if(!canBuild(s,id))return false;
 s.cash-=stations[id].cost;s.bought[id]=true;
 s[id+'Due']=t+.4;return true;
}
export function machines(s,t){
 const ev=[];
 if(s.bought.rod&&t>=s.rodDue){
  s.rodDue=t+1.65;
  if(s.dock.length<12){s.dock.push(7);ev.push('rod');}
 }
 if(s.bought.belt&&t>=s.beltDue){
  s.beltDue=t+.72;
  if(s.dock.length&&s.cutTray.length<24){s.cutTray.push(s.dock.shift());ev.push('belt');}
 }
 if(s.bought.helper&&t>=s.helperDue){
  s.helperDue=t+2.1;
  if(s.dock.length<12){s.dock.push(9);ev.push('helper');}
 }
 if(s.counter.length&&t>=s.saleDue){
  s.saleDue=t+.19;const value=s.counter.shift();s.cash+=value;s.sold++;ev.push(['sale',value]);
 }
 return ev;
}
