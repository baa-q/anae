import {COLS,ROWS,LANES,colors,world,center,exitZ} from './park-rules.mjs?v=1';
// A textured, resolution-capped fallback uses the same coordinates and input rules.
export function createFallback(canvas){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 let stage,z=0,all=false,zoom=1,w=390,h=500,dpr=1,x0=0,y0=0,s=1;
 const ratio=.846;
 function setup(){
  if(!stage)return;
  const f=stage.homes[z],x=all?(stage.dual?0:-4.45):f.side*4.55,q=all?exitZ(stage)/2:3.2+f.row*(ROWS+.8);
  s=Math.min(w*zoom/(all?(stage.dual?22:12.85):11.65),h*zoom/((all?exitZ(stage)+3.1:8.15)*ratio));
  x0=w/2-x*s;y0=h/2-q*s*ratio;
 }
 const rect=(x,y,a,b,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,a,b);};
 function rounded(x,y,w,h,r,color){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();}
 function frame(cars,poses,selected){
  ctx.setTransform(dpr,0,0,dpr,0,0);rect(0,0,w,h,'#70875a');
  ctx.translate(x0,y0);ctx.scale(s,s*ratio);
  const end=exitZ(stage);
  rect(-1.33,-3,2.66,end+6,'#555a59');
  for(let y=-2;y<end+3;y+=1.16)rect(-.033,y,.066,.42,'#c8a45e');
  for(const b of stage.homes){
   const [x,z]=world(stage,b.z,3.5,2.5);
   rect(x-4-(b.side===-1?0:.49),z-3,8.49,6,'#575c5b');
   rect(x-4,z-3.07,8,.13,'#d2bf98');rect(x-4,z+2.94,8,.14,'#d2bf98');
   rect(b.side*9.76-.085,z-3,.17,6,'#d1bb97');
   for(let n=0;n<7;n++)for(const i of [.68,1.36,3.62,5.72]){
    const [xx]=world(stage,b.z,n+.5,0);rect(xx,b.row*(ROWS+.8)+i,.025,.44,'#dedac3');
   }
   for(const y of LANES)for(const q of [-1,1])rect(b.side*1.8-.34,b.row*(ROWS+.8)+y+.65+q*.44,.68,.052,'#d7b568');
   rounded(b.side*9.42-.1,z+2.45,.22,.21,.09,'#e8914f');
   rounded(b.side*9.42-.1,z-2.52,.22,.21,.09,'#e8914f');
   ctx.fillStyle='#ede2ba';ctx.font='bold .27px system-ui';ctx.textAlign='center';ctx.fillText('구역 '+(b.z+1),b.side*5.4,z-3.37);
  }
  rect(-1.10,end-.19,2.20,.47,'#1b6747');ctx.fillStyle='#eef4d9';ctx.font='bold .32px system-ui';ctx.textAlign='center';ctx.fillText('출구 ↓',0,end+.14);
  for(const c of cars){
   const a=poses.get(c.id);if(c.out&&!a)continue;
   const [x,y]=center(stage,c),n=c.length-.18,r=c.shape==='round'?.23:.085;
   ctx.save();ctx.translate(a?.x??x,a?.z??y);ctx.rotate(-(a?.angle??(c.axis==='x'?Math.PI*.5:0)));
   if(c.id===selected&&!a){ctx.beginPath();ctx.ellipse(0,0,.47,n*.57+.1,0,0,Math.PI*2);ctx.strokeStyle='#f4ce78';ctx.lineWidth=.045;ctx.stroke();}
   rounded(-.33,-n/2+.11,.84,n+.03,r,'#1c201f66');
   for(const vx of [-.39,.29])for(const vy of [-n/2+.15,n/2-.39])rounded(vx,vy,.10,.24,.024,'#232625');
   const col='#'+colors[c.paint].toString(16).padStart(6,'0'),g=ctx.createLinearGradient(-.39,0,.39,0);
   g.addColorStop(0,'#292f2e');g.addColorStop(.15,col);g.addColorStop(.72,col);g.addColorStop(1,'#30332a');
   rounded(-.38,-n/2,.76,n,r,g);
   rounded(-.293,-n*.29,.586,n*.62,r*.85,'#263b44');
   rounded(-.235,-n*.19,.47,n*.40,r*.64,col);
   for(const px of [-.25,.15]){rounded(px,-n/2+.073,.10,.048,.02,'#f4e6b6');rounded(px,n/2-.12,.1,.045,.02,'#f76050');}
   rect(-.065,n/2-.077,.13,.032,'#ecd6a9');ctx.restore();
  }
 }
 return {size:(a,b)=>{w=a;h=b;dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);setup();},
  attach:s=>{stage=s;z=0;all=false;zoom=1;setup();},focus:(n,a,t)=>{z=n;all=a;zoom=t;setup();},
  ground:(a,b)=>[(a-x0)/s,(b-y0)/(s*ratio)],project:(a,b,y=0)=>[x0+a*s,y0+(b*ratio-y*.52)*s],frame};
}
