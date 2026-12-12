export const basicIce=()=>({coins:0,sold:0,bag:[],rod:0,workers:0,packer:false});
export const upgradeCosts=s=>({rod:18+18*s.rod,worker:28+17*s.workers,packer:65});
export const capacity=s=>8+s.rod*3;
export function iceCatch(s,type){if(s.bag.length>=capacity(s))return s;
 const val={perch:5,trout:7,pike:10}[type];return val?{...s,bag:[...s.bag,val]}:s;}
export function iceSell(s){const size=s.bag.length;if(!size)return s;return {...s,coins:s.coins+s.bag.reduce((a,b)=>a+b,0),sold:s.sold+size,bag:[]};}
export function upgrade(s,kind){
 const cost=upgradeCosts(s)[kind];if(!cost||s.coins<cost)return s;
 if(kind==='rod'&&s.rod<3)return {...s,coins:s.coins-cost,rod:s.rod+1};
 if(kind==='worker'&&s.workers<3)return {...s,coins:s.coins-cost,workers:s.workers+1};
 if(kind==='packer'&&s.workers&&!s.packer)return {...s,coins:s.coins-cost,packer:true};
 return s;
}
export const fishTypes=[{id:'perch',name:'빙어',color:'#f7c87f',amp:.31,speed:1.4,phase:0},{id:'trout',name:'송어',color:'#ff9fa7',amp:.38,speed:1.65,phase:1.38},{id:'pike',name:'큰 송어',color:'#b9e7cf',amp:.42,speed:1.85,phase:4.43}];
export function fishPosition(f,seconds){return .5+f.amp*Math.sin(seconds*f.speed+f.phase);}
export function targetFish(t,rod){let nearest=null,d=Infinity;for(const f of fishTypes){const dist=Math.abs(fishPosition(f,t)-.5);if(dist<=.078+rod*.035&&dist<d){nearest=f;d=dist;}}return nearest;}
