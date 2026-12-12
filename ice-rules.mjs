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
export const campStations = {
 fish: {x:294,y:269,r:39},
 market: {x:476,y:303,r:44},
 rod: {x:126,y:387,r:45},
 worker: {x:360,y:438,r:43},
 packer: {x:522,y:438,r:43}
};
export const campStart={x:293,y:354};
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function stationAt(p){
 return Object.keys(campStations).find(key=>distance(p,campStations[key])<=campStations[key].r)||null;
}
export function campPoint(p){
 const x=Math.max(28,Math.min(612,p.x)),y=Math.max(188,Math.min(495,p.y));
 // The thin ice itself is not walkable. Approach the fishing platform from below.
 const a=(x-230)/171,b=(y-179)/87,len=Math.hypot(a,b);
 if(len<1){
  // Redirect a touch inside the pond to its south shore, not the mountains.
  const sx=Math.max(-.97,Math.min(.97,a));
  return {x,y:180+Math.sqrt(1-sx*sx)*87+2};
 }
 return {x,y};
}
export function campStep(p,goal,budget){
 const d=distance(p,goal);
 if(d<.01||budget<=0)return p;
 const f=Math.min(1,budget/d), q={x:p.x+(goal.x-p.x)*f,y:p.y+(goal.y-p.y)*f};
 const clean=campPoint(q);
 // Axis sliding keeps the avatar outside the thin-ice outline.
 if(distance(q,clean)>.2){
  const side=campPoint({x:q.x,y:p.y});
  return distance(side,p)>.1&&distance(side,goal)<d?side:clean;
 }
 return clean;
}
export function landingFish(casts,rod){
 const order=rod===0?['perch','trout','perch','pike','trout','perch']:rod===1?['trout','perch','pike','trout']:['pike','trout','pike','perch'];
 return order[(Math.max(1,casts)-1)%order.length];
}
export const biteTime=rod=>Math.max(.48,1.08-.17*rod);
export const workerInterval=count=>Math.max(2,6-count);

/** Require a short stationary visit, then disarm until the player has genuinely exited. */
export function zoneVisit(prev,dist,r,t,ready,dwell){
 const state=prev||{since:null,fired:false};
 if(dist>r+11)return {next:{since:null,fired:false},trigger:false};
 if(dist>r||!ready)return {next:state.fired?state:{since:null,fired:false},trigger:false};
 if(state.fired)return {next:state,trigger:false};
 const since=state.since??t,trigger=t-since>=dwell;
 return {next:{since,fired:trigger},trigger};
}
