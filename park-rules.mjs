import {layouts} from './park-levels.mjs?v=2';
const tune=[
 ['첫 출차',4,4,4],['막힌 통로',9,5,7],['교차 주차',14,5,9],['엇갈린 바퀴',20,6,10],
 ['빈틈을 찾아라',26,7,12],['퇴근길 정체',36,8,14],['만차 주의',46,9,15],['56대 대탈출',56,10,17],
];
const names=['청록','빨강','노랑','파랑','아이보리','주황','보라','초록','남색','분홍'];
export const colors=[0x209a91,0xd94338,0xecbb3a,0x337bcc,0xe5dbc6,0xe48731,0x8c68b4,0x7ba64b,0x496276,0xc57896];
export const stages=tune.map(([title,count,w,h],i)=>({title,count,w,h,cars:(layouts[i]||[]).map(([x,y,axis,length],id)=>{
 const paint=(id*7+Math.floor(id/10)+2*i)%colors.length;
 return {id,x,y,axis,length,paint,shape:length===3?'van':(id+i)%3===0?'box':'round',name:names[paint]};
})}));
export function cells(c,x=c.x,y=c.y){return Array.from({length:c.length},(_,j)=>[x+(c.axis==='x'?j:0),y+(c.axis==='y'?j:0)]);}
export function occupancy(s,cars,skip){
 const map=new Int16Array(s.w*s.h);map.fill(-1);
 for(const c of cars)if(!c.out&&c.id!==skip)for(const [x,y] of cells(c))map[y*s.w+x]=c.id;
 return map;
}
function scan(s,c,map,sign){
 const dx=c.axis==='x'?sign:0,dy=c.axis==='y'?sign:0;
 let x=c.x+(dx>0?c.length-1:0),y=c.y+(dy>0?c.length-1:0),n=0;
 for(;;){
  x+=dx;y+=dy;
  if(x<0||y<0||x>=s.w||y>=s.h)return {n,clear:true};
  if(map[y*s.w+x]>=0)return {n,clear:false};
  n++;
 }
}
export function dragLimit(s,cars,c,sign){return scan(s,c,occupancy(s,cars,c.id),sign).n;}
export function move(s,cars,id,steps){
 const c=cars.find(d=>d.id===id&&!d.out);
 if(!c||!Number.isFinite(steps)||Math.abs(steps)<1)return null;
 const sign=Math.sign(steps),wanted=Math.abs(Math.trunc(steps));
 const {n,clear}=scan(s,c,occupancy(s,cars,c.id),sign);
 const d=sign*(clear?n:Math.min(n,wanted));
 return {id,x:c.x+(c.axis==='x'?d:0),y:c.y+(c.axis==='y'?d:0),exit:clear,sign,steps:d,blocked:!clear&&n<wanted};
}
export const apply=(cars,m)=>!m?cars:cars.map(c=>c.id===m.id?{...c,x:m.x,y:m.y,out:m.exit}:c);
export const center=c=>[c.x+(c.axis==='x'?(c.length-1)/2:0),c.y+(c.axis==='y'?(c.length-1)/2:0)];
export const lot=s=>({left:-3.62,right:s.w+2.62,top:-3.62,bottom:s.h+2.62,exit:(s.w-1)/2});
export function exitPoints(s,c,m){
 const b=lot(s),l=b.left+1.67,r=b.right-1.67,t=b.top+1.67,d=b.bottom-1.67;
 const [x,y]=center({...c,x:m.x,y:m.y});
 if(c.axis==='x'){
  const side=m.sign<0?l:r;
  return [[side,y],[side,d],[b.exit,d],[b.exit,b.bottom+1.45]];
 }
 if(m.sign>0)return [[x,d],[b.exit,d],[b.exit,b.bottom+1.45]];
 const side=x<b.exit?l:r;
 return [[x,t],[side,t],[side,d],[b.exit,d],[b.exit,b.bottom+1.45]];
}
export function cameraBounds(s){
 const b=lot(s);return {x:b.exit,z:(b.top+b.bottom+1)/2,w:b.right-b.left+.85,h:b.bottom-b.top+2.05};
}
