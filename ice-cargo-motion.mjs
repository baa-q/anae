export const cargoStyle=Object.freeze({
 fish:{w:31,h:19.5,dy:4.4,dx:24,rows:7,arc:19},
 fillet:{w:23,h:17,dy:4.3,dx:19,rows:8,arc:17},
 cash:{w:24,h:18,dy:4,dx:20,rows:7,arc:22}
});
export const actorScale=.64;
export function cargoSlot(kind,anchor,i){
 const {rows,dx,dy}=cargoStyle[kind],column=Math.floor(i/rows);
 const lane=column?Math.ceil(column/2)*(column%2?1:-1):0;
 return {x:anchor.x+lane*dx,y:anchor.y+lane*dx*(anchor.slope??.26)-(i%rows)*dy};
}
export function handAnchors(p,heading){
 const theta=heading*Math.PI/4,side=Math.sin(theta),front=Math.cos(theta),right=side>.3?-1:1;
 const back=heading>=3&&heading<=5? .24:-.24;
 return {
  bag:{x:p.x-side*10,y:p.y-18-front*5,z:p.y+back,bx:p.x},
  ready:{x:p.x+right*13,y:p.y-14,z:p.y+.45,bx:p.x},
  wallet:{x:p.x-right*15,y:p.y-14-front*3,z:p.y+.65,bx:p.x}
 };
}
export function makeCargoMotion(cap=64){
 const items=Array.from({length:cap},()=>({end:-Infinity}));
 function add(kind,from,to,now,index,{key=null,slot=-1,wait=index*.04,life=.31}={}){
  const o=items.find(a=>a.end<=now);
  if(!o)return false;
  Object.assign(o,{from,to,key,slot,kind,born:now+wait,end:now+wait+life,life});return true;
 }
 function hidden(key,slot,t){return items.some(o=>o.key===key&&o.slot===slot&&t<o.end);}
 function render(now,dest,draw){
  for(const o of items){
   if(now>=o.end)continue;
   const to=dest(o)??o.to;
   const u=Math.max(0,(now-o.born)/o.life),r=u*u*(3-2*u);
   const x=o.from.x+(to.x-o.from.x)*r;
   const y=o.from.y+(to.y-o.from.y)*r-Math.sin(u*Math.PI)*cargoStyle[o.kind].arc;
   draw(o.kind,x,y,(o.from.bx??o.from.x)+((to.bx??to.x)-(o.from.bx??o.from.x))*r,(o.from.z??o.from.y)+((to.z??to.y)-(o.from.z??o.from.y))*r+.15);
  }
 }
 function reset(){for(const item of items)item.end=-Infinity;}
 return {add,hidden,render,reset};
}
