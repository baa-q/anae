import {colors,center,lot,cameraBounds} from './park-rules.mjs?v=2';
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
  const b=lot(stage),gate=2.24,lotW=b.right-b.left,lotH=b.bottom-b.top,side=(lotW-gate)/2;
  rect(b.left-20,b.bottom+.69,lotW+40,4,'#545562');
  rect(b.left,b.top,lotW,lotH,'#62646e');
  rect(b.exit-gate/2,b.bottom,gate,.83,'#62646e');
  rect(b.left-20,b.bottom,side+20,.68,'#aeaa9b');rect(b.exit+gate/2,b.bottom,side+20,.68,'#aeaa9b');
  const edge='#d5c6aa',paint='#e9e6db';
  rect(b.left-.1,b.top-.1,lotW+.2,.21,edge);
  rect(b.left-.1,b.top,.21,lotH,edge);rect(b.right-.1,b.top,.21,lotH,edge);
  rect(b.left-.1,b.bottom-.1,side+.1,.21,edge);rect(b.exit+gate/2,b.bottom-.1,side+.1,.21,edge);
  for(let i=0;i<=stage.w;i+=2)for(const q of [-1,1]){
   const x=i-.45,y=q<0?b.top+.23:b.bottom-.44;
   if(q>0&&Math.abs(x-b.exit)<gate/2+.34)continue;
   rect(x,y,.042,.35,paint);rect(x-.10,y+.18,.25,.042,paint);
  }
  for(let i=-4;i<=4;i++)rect(b.exit+i*2.08-.56,b.bottom+2.02,1.12,.05,paint);
  for(const c of cars){
   const a=poses.get(c.id);if(c.out&&!a)continue;
   const [x,y]=center(c),n=c.length-.18,r=c.shape==='round'?.23:.085;
   ctx.save();ctx.translate(a?.x??x,a?.z??y);ctx.rotate(-(a?.angle??(c.axis==='x'?Math.PI*.5:0)));ctx.scale(1.1,1);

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
