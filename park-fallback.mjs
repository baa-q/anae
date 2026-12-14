import {colors,center,lot,cameraBounds,curbSegments,GATE_HALF} from './park-rules.mjs?v=3';
// A textured, resolution-capped fallback uses the same coordinates and input rules.
export function createFallback(canvas){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 let stage,zoom=1,panX=0,panZ=0,w=390,h=500,dpr=1,x0=0,y0=0,s=1;
 const ratio=.90374;
 function setup(){
  if(!stage)return;
  const b=cameraBounds(stage);
  s=Math.min(w/b.w,Math.max(h-105,h*.64)/(b.h*ratio))*zoom;
  x0=w/2-(b.x+panX)*s;y0=h/2-(b.z+panZ)*s*ratio;
 }
 const rect=(x,y,a,b,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,a,b);};
 function rounded(x,y,w,h,r,color){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();}
 function frame(cars,poses,selected){
  ctx.setTransform(dpr,0,0,dpr,0,0);rect(0,0,w,h,'#75885f');
  ctx.translate(x0,y0);ctx.scale(s,s*ratio);
  const b=lot(stage),lotW=b.right-b.left,lotH=b.bottom-b.top;
  rect(b.left-1.22,b.top-1.22,lotW+2.44,lotH+2.44,'#595d65');
  rect(b.left,b.top,lotW,lotH,'#666874');
  const edge='#d5c6aa',paint='#e9e6db';
  for(const side of ['left','right','top','bottom']){
   const vertical=side==='left'||side==='right',sign=side==='left'||side==='top'?-1:1,q=b[side];
   for(const [a,z] of curbSegments(stage,side)){
    if(vertical)rect(q-.07,a,.14,z-a,edge);
    else rect(a,q-.07,z-a,.14,edge);
   }
   for(const g of stage.gates[side])for(const offset of [-GATE_HALF+.042,GATE_HALF-.042]){
    const near=q+sign*.62-.25;
    if(vertical)rect(near,g+offset-.013,.50,.026,paint);else rect(g+offset-.013,near,.026,.50,paint);
   }
  }
  for(const c of cars){
   const a=poses.get(c.id);if(c.out&&!a)continue;
   const [x,y]=center(c),n=c.length-.18,r=c.shape==='round'?.23:.085;
   ctx.save();ctx.translate(a?.x??x,a?.z??y);ctx.rotate(c.axis==='x'?-Math.PI*.5:0);ctx.scale(1.1,1);

   rounded(-.33,-n/2+.11,.84,n+.03,r,'#1c201f66');
   for(const vx of [-.39,.29])for(const vy of [-n/2+.15,n/2-.39])rounded(vx,vy,.10,.24,.024,'#232625');
   const col='#'+colors[c.paint].toString(16).padStart(6,'0'),g=ctx.createLinearGradient(-.39,0,.39,0);
   g.addColorStop(0,'#292f2e');g.addColorStop(.15,col);g.addColorStop(.72,col);g.addColorStop(1,'#30332a');
   rounded(-.38,-n/2,.76,n,r,g);
   rounded(-.293,-n*.29,.586,n*.62,r*.85,'#263b44');
   rounded(-.235,-n*.19,.47,n*.40,r*.64,col);
   for(const px of [-.25,.15]){rounded(px,-n/2+.073,.10,.048,.02,'#f4e6b6');rounded(px,n/2-.12,.1,.045,.02,'#f76050');}
   if(c.id===selected)for(const vx of [-.33,.244])for(const vy of [-n/2+.095,n/2-.145])rounded(vx,vy,.086,.071,.014,'#ffbd42');
   rect(-.065,n/2-.077,.13,.032,'#ecd6a9');ctx.restore();
  }
 }
 return {size:(a,b)=>{w=a;h=b;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);setup();},
  attach:t=>{stage=t;panX=0;panZ=0;zoom=1;setup();},focus:(m,x,z)=>{zoom=m;panX=x;panZ=z;setup();},
  ground:(a,b)=>[(a-x0)/s,(b-y0)/(s*ratio)],project:(a,b,y=0)=>[x0+a*s,y0+(b*ratio-y*.427)*s],frame};
}
