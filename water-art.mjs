const colors={
 A:['#ff7868','#f75848','#b8373d','산호색'], B:['#49c5ff','#259be3','#1662ac','하늘색'],
 C:['#ffdc67','#fdbb3e','#bd751e','노란색'], D:['#c795ff','#9e66ec','#6035a6','보라색'],
 E:['#71ef91','#3ec675','#1d825f','초록색'], F:['#ff8fd6','#ee5bb2','#ac3f89','분홍색'],
};
export const colorName=c=>colors[c][3];
let paint;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const bezier=(a,b,c,d,t)=>((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d);
function linear(ctx,x0,y0,x1,y1,stops){
 const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const [offset,color] of stops)g.addColorStop(offset,color);return g;
}
function profile(ctx,w,h,i=0){
 const half=w/2-i,neck=h*.08,b=h-i;
 ctx.beginPath();ctx.moveTo(-half,i);ctx.lineTo(half,i);
 ctx.quadraticCurveTo(half*.91,neck,half*.91,neck*1.45);
 ctx.lineTo(half*.91,b-half*.91);ctx.bezierCurveTo(half*.91,b-half*.24,half*.57,b,0,b);
 ctx.bezierCurveTo(-half*.57,b,-half*.91,b-half*.24,-half*.91,b-half*.91);
 ctx.lineTo(-half*.91,neck*1.45);ctx.quadraticCurveTo(-half*.91,neck,-half,i);ctx.closePath();
}
function transforms(x,y,angle){return [Math.cos(angle),Math.sin(angle),x,y];}
function transform([c,s,x,y],a,b){return [x+a*c-b*s,y+a*s+b*c];}
function animateTube(from,to,w,h,t,W){
 const at=lerp(0,1,smooth(clamp(t/.37,0,1)))*(1-smooth(clamp((t-.74)/.26,0,1)));
 const a=to.x<h+14?-1:to.x>W-h-14?1:to.x>=from.x?1:-1;
 return {x:lerp(from.x,to.x-a*w*.14,at),y:lerp(from.y,Math.max(26,to.y-h*.26),at)-Math.sin(Math.PI*at)*12,angle:at*a*1.69};
}
function cavityPolygon(w,h,mat){
 const half=w*.37,r=half,b=h-4;
 const p=[[-half,7],[half,7],[half,b-r]];
 for(let i=1;i<=16;i++){const a=i*Math.PI/16;p.push([r*Math.cos(a),b-r+r*Math.sin(a)]);}
 return p.map(([x,y])=>transform(mat,x,y));
}
const area=p=>Math.abs(p.reduce((sum,[x,y],i)=>{const z=p[(i+1)%p.length];return sum+x*z[1]-y*z[0];},0))/2;
function clipAt(p,y){
 const out=[];
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],A=a[1]>=y,B=b[1]>=y;
  if(A)out.push(a);
  if(A!==B)out.push([lerp(a[0],b[0],(y-a[1])/(b[1]-a[1])),y]);
 }
 return out;
}
function tiltedBands(ctx,p,stack,levels,x,w){
 const low=Math.min(...p.map(v=>v[1])),high=Math.max(...p.map(v=>v[1])),total=area(p);
 let cumulative=0;
 let previous=high+1;
 for(let i=0;i<stack.length;i++){
  let lo=low,hi=previous;
  cumulative+=levels[i];
  const goal=cumulative*total*.222;
  for(let j=0;j<12;j++){const y=(lo+hi)/2;if(area(clipAt(p,y))>goal)lo=y;else hi=y;}
  const top=(lo+hi)/2;
  band(ctx,stack[i],x-w*2,top,w*4,previous-top,0);
  previous=top;
 }
}
function band(ctx,code,x,y,w,h,ripple=1){
 if(h<=.1)return;
 const [bright,mid,dark]=colors[code];
 ctx.fillStyle=linear(ctx,x,y,x+w,y+h,[[0,dark],[.21,mid],[.39,bright],[.61,mid],[.83,mid],[1,dark]]);
 ctx.beginPath();ctx.moveTo(x,y+2*ripple);
 ctx.quadraticCurveTo(x+w/2,y-2*ripple,x+w,y+2*ripple);
 ctx.lineTo(x+w,y+h+2);ctx.lineTo(x,y+h+2);ctx.closePath();ctx.fill();
 ctx.lineWidth=1;ctx.strokeStyle=bright+'ba';ctx.beginPath();ctx.moveTo(x,y+2*ripple);
 ctx.quadraticCurveTo(x+w/2,y-2*ripple,x+w,y+2*ripple);ctx.stroke();
}
function glass(ctx,w,h,mat,stack,extra=null,selected=false,complete=false){
 const [c,s,x,y]=mat,tilted=Math.abs(s)>.001;
 ctx.save();ctx.transform(c,s,-s,c,x,y);
 if(!tilted){ctx.beginPath();ctx.ellipse(1,h+4,w*.57,4,0,0,Math.PI*2);ctx.fillStyle='#283e5361';ctx.shadowColor='#31455d';ctx.shadowBlur=6;ctx.fill();ctx.shadowBlur=0;}
 profile(ctx,w,h);
 ctx.fillStyle=linear(ctx,-w/2,0,w/2,0,[[0,'#c9e4ff44'],[.15,'#ebfaff3e'],[.38,'#bce1ff0b'],[.65,'#223b530d'],[.9,'#cdefff32'],[1,'#c2e2fd37']]);ctx.fill();
 ctx.save();profile(ctx,w,h,3);ctx.clip();
 const sizes=[...stack].map(()=>1),liquid=[...stack];
 if(extra){const {count,delta,color}=extra;if(delta<0){
  for(let i=0;i<count;i++)sizes[sizes.length-count+i]=clamp(count+delta-i,0,1);
 }else if(delta>0){
  for(let i=0;i<count;i++){const fill=clamp(delta-i,0,1);if(fill>0){liquid.push(color);sizes.push(fill);}}
 }}
 const runs=[],units=[];
 for(let i=0;i<liquid.length;i++){
  if(sizes[i]<=.0001)continue;
  if(runs.at(-1)===liquid[i])units[units.length-1]+=sizes[i];
  else{runs.push(liquid[i]);units.push(sizes[i]);}
 }
 if(tilted){
  ctx.transform(c,-s,s,c,-x*c-y*s,x*s-y*c);
  tiltedBands(ctx,cavityPolygon(w,h,mat),runs,units,x,Math.max(w,h));
 }else{
  const step=(h-11)/4.55;let floor=h-3;
  for(let i=0;i<runs.length;i++){const rise=units[i]*step;band(ctx,runs[i],-w/2,floor-rise,w,rise,1);floor-=rise;}
 }
 ctx.restore();
 profile(ctx,w,h);
 ctx.lineWidth=1.4;ctx.strokeStyle=linear(ctx,-w/2,0,w/2,0,[[0,'#d9edffbd'],[.42,'#afc6df70'],[.74,'#4a6179c9'],[1,'#dbf4ffbd']]);
 ctx.stroke();
 profile(ctx,w,h,2);ctx.lineWidth=.7;ctx.strokeStyle='#e3f7ff65';ctx.stroke();
 ctx.lineCap='round';
 ctx.strokeStyle=linear(ctx,0,h*.1,0,h*.92,[[0,'#ffffff60'],[.3,'#ffffff9a'],[.75,'#f9fcff32'],[1,'#edfaff00']]);ctx.lineWidth=Math.max(1.4,w*.075);
 ctx.beginPath();ctx.moveTo(-w*.30,h*.16);ctx.lineTo(-w*.31,h*.8);ctx.stroke();
 ctx.strokeStyle='#efffff4d';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(w*.30,h*.28);ctx.lineTo(w*.30,h*.82);ctx.stroke();
 ctx.beginPath();ctx.ellipse(0,2,w*.50,Math.max(2.4,w*.104),0,0,Math.PI*2);ctx.fillStyle='#466278e8';ctx.fill();
 ctx.strokeStyle='#e1f3ffcf';ctx.lineWidth=1.25;ctx.stroke();
 ctx.beginPath();ctx.ellipse(0,2,w*.39,Math.max(1.3,w*.06),0,0,Math.PI*2);ctx.strokeStyle='#abcbe684';ctx.lineWidth=.75;ctx.stroke();
 if(selected||complete){
  const line=selected?'#fff0b6':'#b9ffd1';
  ctx.setLineDash(selected?[]:[8,60]);ctx.lineDashOffset=complete?-3:0;
  ctx.strokeStyle=line;ctx.lineWidth=selected?2:1.7;ctx.shadowColor=line;ctx.shadowBlur=selected?9:6;
  profile(ctx,w+3,h+1);ctx.stroke();ctx.setLineDash([]);ctx.shadowBlur=0;
 }
 ctx.restore();
}
const stream=(ctx,x,y,tx,ty,w,color,p)=>{
 const [bright,mid,dark]=colors[color],bend=(ty-y)*.22;
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(x,y);
 for(let i=1;i<=24;i++){const t=i/24;ctx.lineTo(bezier(x,x,tx,tx,t),bezier(y,y+bend,ty-bend,ty,t));}
 ctx.lineWidth=w;ctx.strokeStyle=mid;ctx.shadowColor=dark;ctx.shadowBlur=3;ctx.stroke();ctx.shadowBlur=0;
 ctx.lineWidth=w*.39;ctx.strokeStyle=bright;ctx.stroke();
 for(let d=0;d<5;d++){
  const t=(p*5+d*.175)%1;ctx.beginPath();
  const err=(d%2?1:-1)*(2+t*w*1.6);
  ctx.ellipse(tx+err,ty-Math.sin(t*Math.PI)*w*(d%2?2:3),w*(1-t)*.35+.5,w*(1-t)*.29+.5,0,0,Math.PI*2);
  ctx.fillStyle=bright+(t>.7?'88':'dd');ctx.fill();
 }
};
export function layout(W,H,n){
 const wide=W/H>1.7,cols=wide?n:Math.min(4,Math.ceil(n/2));
 const rows=Math.ceil(n/cols),w=clamp((W-32)/(cols*1.55),27,65);
 const h=Math.min(w*2.55,(H-(rows===1?50:64))/(rows===1?1:2.25),165);
 const pitch=Math.min(w*1.72,W/cols),dy=h+Math.min(42,Math.max(21,H*.085));
 const middle=H*.53,firstY=middle-(h+(rows-1)*dy)/2;
 const positions=Array.from({length:n},(_,i)=>{
  const row=Math.floor(i/cols),num=Math.min(cols,n-row*cols),local=i-row*cols;
  return {x:W/2+(local-(num-1)/2)*pitch,y:firstY+row*dy};
 });
 return {positions,w,h};
}
export function renderGlass(ctx,W,H,layout,board,selected,motion=null){
 const {positions,w,h}=layout;ctx.clearRect(0,0,W,H);
 for(let i=0;i<board.length;i++){
  if(motion&&motion.from===i)continue;
  const {x,y}=positions[i],b=board[i],complete=b.length===4&&[...b].every(s=>s===b[0]);
  const fill=motion?.to===i?{count:motion.count,delta:motion.count*clamp((motion.t-.38)/.35,0,1),color:motion.color}:null;
  glass(ctx,w,h,transforms(x,y,0),b,fill,i===selected&&!motion,complete&&!motion);
 }
 if(!motion)return;
 const {from,to,t,color,count}=motion,a=positions[from],b=positions[to],tilt=animateTube(a,b,w,h,t,W),mat=transforms(tilt.x,tilt.y,tilt.angle);
 const flow=clamp((t-.38)/.35,0,1);
 if(t>.37&&t<.75){
  const mouth=transform(mat,0,2);
  const surface=b.y+h-3-(board[to].length+count*flow)*(h-11)/4.55;
  stream(ctx,...mouth,b.x+Math.sin(flow*11)*w*.025,surface,Math.max(2.5,w*.10),color,flow);
 }
 glass(ctx,w,h,mat,board[from],{count,delta:-count*flow,color});
}
