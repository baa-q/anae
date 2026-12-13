import {layouts} from './park-levels.mjs?v=1';
// Zone-local axes: east always points toward the shared driveway.
export const COLS=8, ROWS=6, LANES=[2,4];
const k=(x,y)=>y*COLS+x;
const tune=[
 ['첫 출차',4,[4]],['막힌 통로',9,[9]],['골목 주차',14,[7,7]],['엇갈린 바퀴',20,[7,7,6]],
 ['양쪽 주차장',26,[9,9,8]],['퇴근길 정체',36,[9,9,9,9]],['만차 주의',46,[9,9,9,9,5,5]],['56대 대탈출',56,[9,9,9,9,9,7,4]]
];
const names=['청록','빨강','노랑','파랑','아이보리','주황','보라','초록','남색','분홍'];
export const colors=[0x269986,0xcb3f35,0xe9b946,0x3e77b4,0xe2d9c6,0xd78037,0x8a638d,0x739956,0x425666,0xad677e];
export const stages=tune.map(([title,count,zones],s)=>{
 const stacked=s>=4, homes=zones.map((_,i)=>({z:i,side:stacked?(i%2?1:-1):-1,row:stacked?Math.floor(i/2):i}));
 const cars=zones.flatMap((n,z)=>layouts[s][z].map(([x,y,axis,length],i)=>{
  const paint=(i+3*z+2*s)%colors.length;
  return {id:z*16+i,z,x,y,axis,length,paint,shape:length===3?'van':(i+s+z)%3===0?'box':'round',name:names[paint]};
 }));
 return {title,count,homes,cars,blocks:Math.max(...homes.map(h=>h.row))+1,dual:stacked};
});
export function cells(c,x=c.x,y=c.y){return Array.from({length:c.length},(_,j)=>[x+(c.axis==='x'?j:0),y+(c.axis==='y'?j:0)]);}
export function occupancy(cars,c){
 const map=new Map();
 for(const d of cars) if(!d.out&&d.z===c.z&&c.id!==d.id) for(const [x,y] of cells(d))map.set(k(x,y),d.id);
 return map;
}
function free(map,c,x,y){return cells(c,x,y).every(([a,b])=>a>=0&&a<COLS&&b>=0&&b<ROWS&&!map.has(k(a,b)));}
function canTurn(map,c,x,y,lane){
 if(!LANES.includes(lane))return false;
 // The bumper must enter the aisle and the entire aisle to the driveway must be clear.
 const start=x+(c.axis==='x'?c.length:1);
 for(let j=start;j<COLS;j++)if(map.has(k(j,lane)))return false;
 return true;
}
// Movement limits for live drag preview (turning and egress happen on release).
export function dragLimit(cars,c,sign){
 const map=occupancy(cars,c);
 let x=c.x,y=c.y,n=0;
 while(n<COLS){
  const nx=x+(c.axis==='x'?sign:0),ny=y+(c.axis==='y'?sign:0);
  if(!free(map,c,nx,ny))break;
  x=nx;y=ny;n++;
  if(c.axis==='y'&&canTurn(map,c,x,y,sign>0?y+c.length-1:y))break;
 }
 return n;
}
export function move(cars,id,steps){
 const c=cars.find(d=>d.id===id&&!d.out);
 if(!c||!Number.isFinite(steps)||steps===0)return null;
 const map=occupancy(cars,c),sign=Math.sign(steps),wanted=Math.min(12,Math.abs(Math.trunc(steps)));
 if(!wanted)return null;
 let x=c.x,y=c.y;
 if(c.axis==='x'&&sign>0&&canTurn(map,c,x,y,y))
  return {id,x:COLS-c.length,y,exit:true,lane:y,steps:COLS-c.length-x};
 // Don't leave during a reverse move along an aisle. Vertical cars exit on reaching a free aisle.
 for(let i=0;i<wanted;i++){
  const nx=x+(c.axis==='x'?sign:0),ny=y+(c.axis==='y'?sign:0);
  if(!free(map,c,nx,ny))break;
  x=nx;y=ny;
  if(c.axis==='y'){
   const lane=sign>0?y+c.length-1:y;
   if(canTurn(map,c,x,y,lane))return {id,x,y,exit:true,lane,steps:sign*(i+1)};
  }
 }
 return {id,x,y,exit:false,steps:(c.axis==='x'?x-c.x:y-c.y),blocked:Math.abs(c.axis==='x'?x-c.x:y-c.y)<wanted};
}
export function apply(cars,m){return !m?cars:cars.map(c=>c.id===m.id?{...c,x:m.x,y:m.y,out:m.exit}:c);}
export function homeFor(stage,z){return stage.homes[z];}
export function world(stage,z,x,y){
 const h=homeFor(stage,z);return [h.side*(COLS+1.3-x),h.row*(ROWS+.8)+y+.65];
}
export function center(stage,c){return world(stage,c.z,c.x+(c.axis==='x'?(c.length-1)/2:0),c.y+(c.axis==='y'?(c.length-1)/2:0));}
export const exitZ=stage=>stage.blocks*(ROWS+.8)+.38;
