import {layouts,openings} from './park-levels.mjs?v=3';
const tune=[
 ['첫 출차',4,4,4],['막힌 통로',9,5,7],['교차 주차',14,5,9],['엇갈린 바퀴',20,6,10],
 ['빈틈을 찾아라',26,7,12],['퇴근길 정체',36,9,15],['만차 주의',46,11,20],['56대 대탈출',56,12,23],
];
const names=['청록','빨강','노랑','파랑','아이보리','주황','보라','초록','남색','분홍'];
export const colors=[0x209a91,0xd94338,0xecbb3a,0x337bcc,0xe5dbc6,0xe48731,0x8c68b4,0x7ba64b,0x496276,0xc57896];
export const stages=tune.map(([title,count,w,h],i)=>({title,count,w,h,gates:openings[i]??{left:[],right:[],top:[],bottom:[]},cars:(layouts[i]||[]).map(([x,y,axis,length],id)=>{
 const paint=(id*7+Math.floor(id/10)+2*i)%colors.length;
 return {id,x,y,axis,length,paint,shape:length===3?'van':(id+i)%3===0?'box':'round',name:names[paint]};
})}));
export function cells(c,x=c.x,y=c.y){return Array.from({length:c.length},(_,j)=>[x+(c.axis==='x'?j:0),y+(c.axis==='y'?j:0)]);}
export function occupancy(s,cars,skip){
 const map=new Int16Array(s.w*s.h);map.fill(-1);
 for(const c of cars)if(!c.out&&c.id!==skip)for(const [x,y] of cells(c))map[y*s.w+x]=c.id;
 return map;
}
export const sideFor=(axis,sign)=>axis==='x'?(sign<0?'left':'right'):(sign<0?'top':'bottom');
export function hasGate(s,c,sign){return s.gates[sideFor(c.axis,sign)].includes(c.axis==='x'?c.y:c.x);}
function scan(s,c,map,sign){
 const dx=c.axis==='x'?sign:0,dy=c.axis==='y'?sign:0;
 let x=c.x+(dx>0?c.length-1:0),y=c.y+(dy>0?c.length-1:0),n=0;
 for(;;){
  x+=dx;y+=dy;
  if(x<0||y<0||x>=s.w||y>=s.h)return {n,clear:hasGate(s,c,sign),curb:!hasGate(s,c,sign)};
  if(map[y*s.w+x]>=0)return {n,clear:false};
  n++;
 }
}
export function dragLimit(s,cars,c,sign){return scan(s,c,occupancy(s,cars,c.id),sign).n;}
export function move(s,cars,id,steps){
 const c=cars.find(d=>d.id===id&&!d.out);
 if(!c||!Number.isFinite(steps)||Math.abs(steps)<1)return null;
 const sign=Math.sign(steps),wanted=Math.abs(Math.trunc(steps));
 const {n,clear,curb}=scan(s,c,occupancy(s,cars,c.id),sign);
 const d=sign*(clear?n:Math.min(n,wanted));
 return {id,x:c.x+(c.axis==='x'?d:0),y:c.y+(c.axis==='y'?d:0),exit:clear,sign,steps:d,blocked:!clear&&n<wanted,curb:Boolean(curb)};
}
export const apply=(cars,m)=>!m?cars:cars.map(c=>c.id===m.id?{...c,x:m.x,y:m.y,out:m.exit}:c);
export const center=c=>[c.x+(c.axis==='x'?(c.length-1)/2:0),c.y+(c.axis==='y'?(c.length-1)/2:0)];
export const lot=s=>({left:-.62,right:s.w-.38,top:-.62,bottom:s.h-.38});
export const GATE_HALF=.52;
export function curbSegments(s,side){
 const b=lot(s),vertical=side==='left'||side==='right';
 const low=vertical?b.top:b.left,high=vertical?b.bottom:b.right,parts=[];
 let p=low;
 for(const center of s.gates[side]){
  const a=Math.max(low,center-GATE_HALF);
  if(a-p>.025)parts.push([p,a]);
  p=Math.max(p,center+GATE_HALF);
 }
 if(high-p>.025)parts.push([p,high]);
 return parts;
}
export function exitPoint(s,c,m){
 const b=lot(s),edge=b[sideFor(c.axis,m.sign)],beyond=c.length*.5+.50;
 return c.axis==='x'?[edge+m.sign*beyond,c.y]:[c.x,edge+m.sign*beyond];
}
export function cameraBounds(s){
 const b=lot(s);return {x:(b.left+b.right)/2,z:(b.top+b.bottom)/2,w:b.right-b.left+3.25,h:b.bottom-b.top+3.48};
}
