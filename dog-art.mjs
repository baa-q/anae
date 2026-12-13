import {W,H} from './dog-physics.mjs?v=3';
const dark='#2c211b';
function ellipse(c,x,y,rx,ry,fill,stroke=null,lw=2){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
}
function form(c,ops,fill,line=dark,lw=3){
 c.beginPath();
 for(const [cmd,...p] of ops)c[cmd](...p);
 c.closePath();c.fillStyle=fill;c.fill();
 if(line){c.lineWidth=lw;c.strokeStyle=line;c.lineJoin='round';c.stroke();}
}
function line(c,ops,color=dark,lw=2.9){
 c.beginPath();for(const [cmd,...p] of ops)c[cmd](...p);c.strokeStyle=color;c.lineWidth=lw;c.lineJoin=c.lineCap='round';c.stroke();
}
const M='moveTo',Q='quadraticCurveTo',L='lineTo',B='bezierCurveTo';
function land(c,z,i){
 const {x,y,w,h}=z;
 form(c,[[M,x+1,y+4],[Q,x+w*.23,y+1,x+w*.48,y+3],[Q,x+w*.75,y-1,x+w-1,y+3],[L,x+w-2,y+h-4],[Q,x+w*.48,y+h+3,x+3,y+h-2],[Q,x-1,y+h*.58,x+1,y+4]],'#d79847',dark,3.2);
 form(c,[[M,x,y+2],[Q,x+w*.16,y-2,x+w*.36,y+1],[Q,x+w*.55,y+3,x+w*.78,y],[Q,x+w-9,y+2,x+w-2,y+1],[Q,x+w+1,y+5,x+w-2,y+9],[Q,x+w*.52,y+13,x+2,y+9],[Q,x-2,y+7,x,y+2]],'#9db947',dark,2.6);
 for(let j=0;j<Math.floor(w/28);j++){
  const py=y+13+((j*13+i*7)%Math.max(3,h-18));
  ellipse(c,x+12+j*27,py,1.2+(j%3)*.5,.9,'#875831');
 }
}
// Fixed rock faces share the same positions as the physics boxes. The very small
// outline irregularities are visual ink, not additional protruding collision.
function stone(c,z,i){
 const {x,y,w,h}=z, base=i%2===0?'#c4a07b':'#c9a684';
 form(c,[[M,x+.7,y+2],[Q,x+w*.3,y-.8,x+w*.58,y+1.1],[Q,x+w*.83,y+2,x+w-1,y+.9],[Q,x+w+.8,y+h*.49,x+w-1,y+h-1],[Q,x+w*.61,y+h+.8,x+w*.42,y+h-1],[L,x+1,y+h-1],[Q,x-1,y+h*.6,x+.7,y+2]],base,dark,2.9);
 line(c,[[M,x+4,y+5],[Q,x+w*.57,y+3,x+w-5,y+5]],'#e4c59c',1.5);
 for(let n=11;n<w-12;n+=26){
  const yy=y+Math.min(h-6,13+(n*i%13));
  line(c,[[M,x+n,yy],[L,x+n+4,yy-1],[L,x+n+7,yy+1]],'#997554',1.25);
 }
 if(h>95){for(let yy=y+35;yy<y+h-15;yy+=34){
  line(c,[[M,x+5,yy],[L,x+w*.42,yy+1],[L,x+w*.54,yy-2],[L,x+w-6,yy-1]],'#a5805c',1.4);
 }}
}
function water(c,y,t,overlay=false){
 if(y===null)return;
 c.save();
 if(overlay)c.globalAlpha=.27;
 c.fillStyle=overlay?'#449cc4':'#76c4e2';
 c.beginPath();c.moveTo(0,y);
 for(let x=0;x<=W;x+=4)c.lineTo(x,y+Math.sin(x/13+(overlay?1:0)-t*2.8)*2.1);
 c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fill();
 if(!overlay){
  for(let j=0;j<4;j++){
   const xx=(j*97+19+Math.sin(t*1.8+j)*8)%W,yy=y+11+j%3*8;
   line(c,[[M,xx,yy],[Q,xx+11,yy-2,xx+25,yy]],'#c1e9ed',1.6);
  }
 }
 c.restore();
}
function hive(c,x,y,i,t){
 c.save();c.translate(x,y);c.rotate(Math.sin(t*2+i)*.023);
 form(c,[[M,-18,12],[Q,-24,2,-19,-10],[Q,-18,-19,-8,-21],[Q,-7,-26,1,-25],[Q,12,-24,14,-18],[Q,20,-15,21,-5],[Q,25,8,18,14],[Q,4,22,-14,16]],'#efb746',dark,3.6);
 line(c,[[M,-17,-11],[Q,0,-5,17,-12],[M,-20,0],[Q,-5,6,20,0],[M,-17,10],[Q,-8,15,1,12]],'#87501f',2.1);
 ellipse(c,4,12,7,5.7,'#382920');
 c.restore();
}
function face(c,x,y,phase,t,hit){
 const fail=phase==='fail',ok=phase==='win',bob=fail?0:Math.sin(t*3.15)*1.7;
 c.save();c.translate(x,y+bob);c.lineCap='round';
 const swell=fail?Math.min(1,t*8):0,jump=fail?Math.sin(swell*Math.PI)*.15:0;
 if(fail){c.translate((hit?.dx||1)*Math.sin(t*42)*Math.max(0,.19-t)*22,0);c.rotate(-.1*hit.dx*swell);c.scale(1+jump,1-jump*.65);}
 c.scale(fail?.9+.15*swell:.92,fail?.9+.13*swell:.92);
 for(const s of [-1,1]){
  c.save();c.scale(s,1);
  form(c,[[M,10,-17],[Q,18,-27,22,-34],[Q,25,-38,27,-31],[Q,31,-18,26,-9]],'#dc7939',dark,3.4);
  form(c,[[M,16,-18],[L,24,-28],[Q,27,-19,25,-14]],'#ffd08b',null);
  c.restore();
 }
 const bulge=(hit?.dx||1)*swell;
 if(fail&&swell){
  const s=hit?.dx||1; c.save();c.scale(s,1);
  ellipse(c,22,-28,6+swell*4.5,7+swell*5.2,'#dd763d',dark,3);
  ellipse(c,27,4,6+swell*6.8,7+swell*6.7,'#ed985b',dark,3.1);
  ellipse(c,19,19,3+swell*4,5+swell*3.2,'#f8bb8e',dark,2.8);
  c.restore();
 }
 const profile=[[M,-28,1],[Q,-28,-16,-16,-22],[Q,-2,-28,15,-22],[Q,27,-18,29,-3],[Q,32,13,21,20],[Q,9,30,-9,27],[Q,-29,24,-28,1]];
 form(c,profile,'#df8141',dark,3.7);
 // Cream muzzle is deliberately a chunky two-lobed colour patch.
 form(c,[[M,-26,3],[Q,-20,-4,-13,1],[Q,-6,3,-1,8],[Q,7,1,15,1],[Q,24,-2,28,5],[Q,29,19,14,23],[Q,1,29,-11,25],[Q,-26,21,-26,3]],'#fff2cc',null);
 if(fail&&swell){ellipse(c,bulge*24,8,7.4*swell,5.8*swell,'#f0a170');ellipse(c,bulge*15,-20,4.3*swell,3.2*swell,'#ec9c63');}
 ellipse(c,-10,-17,4.1,2.5,'#fff2cc');ellipse(c,10,-17,4.1,2.5,'#fff2cc');
 if(fail){
  ellipse(c,-12,-5,7.4,8.1,'#fff9e3',dark,2.4);ellipse(c,9,-6,7.8,7.4,'#fff9e3',dark,2.4);
  ellipse(c,-10,-6,1.45,1.45,dark);ellipse(c,11,-3,1.38,1.44,dark);
  ellipse(c,2,16,3.9,5.2,'#d66767',dark,2.4);
 }else if(ok){
  line(c,[[M,-18,-4],[Q,-11,-13,-5,-5],[M,4,-5],[Q,11,-13,17,-5]],dark,2.4);
  form(c,[[M,-7,12],[Q,0,15,8,11],[Q,4,23,-2,20],[Q,-6,18,-7,12]],'#d67167',dark,2.2);
 }else{
  ellipse(c,-12,-5,7.7,4.4,'#fff9e3',dark,2.4);ellipse(c,10,-7,7.6,4.4,'#fff9e3',dark,2.4);
  ellipse(c,-8,-5,3.0,3.5,dark);ellipse(c,14,-7,2.8,3.4,dark);
  line(c,[[M,-4,14],[Q,3,17,7,11]],dark,2.5);
 }
 ellipse(c,0,5,4,2.8,dark);
 c.restore();
}
function bee(c,e,t,i){
 const {x,y,vx}=e,wing=1+Math.sin(t*74+e.phase)*.36;
 c.save();c.translate(x,y);c.rotate(Math.sin(t*19+i)*.13);c.scale(vx>1?-1:1,1);
 ellipse(c,-1,-4.6,2.15,3.0*wing,'#fff8de',dark,1);
 ellipse(c,2.7,-3.9,2.12,2.7*wing,'#fff8de',dark,1);
 ellipse(c,0,0,5.8,4.0,'#ffd04b',dark,1.5);
 line(c,[[M,.4,-3.5],[Q,1,0,.4,3.5],[M,2.9,-2.9],[Q,3.6,0,2.9,2.9]],dark,1.35);
 ellipse(c,-3.5,-.5,.7,.75,dark);
 c.restore();
}
function stroke(c,pts,t=0,wobble=0){
 if(!pts?.length)return;
 c.beginPath();c.moveTo(pts[0].x,pts[0].y);
 for(let i=1;i<pts.length;i++){
  const p=pts[i];c.lineTo(p.x+Math.sin(i*.65+t*33)*wobble*.55,p.y+Math.cos(i*.78+t*31)*wobble*.3);
 }
 if(pts.length===1)c.lineTo(pts[0].x+.001,pts[0].y);
 c.strokeStyle='#30231e';c.lineCap=c.lineJoin='round';c.lineWidth=8;c.stroke();
 c.globalAlpha=.12;c.strokeStyle='#856752';c.lineWidth=2;c.stroke();c.globalAlpha=1;
}
export function art(c,level,{strokePoints,round,time=0,react=0,phase='draw',guide=false,reduced=false}){
 c.clearRect(0,0,W,H);
 water(c,level.water,reduced?0:time);
 for(const [i,z] of level.land.entries())(z.material==='stone'?stone:land)(c,z,i);
 for(const [i,h] of level.hives.entries())hive(c,...h,i,reduced?0:time);
 const [x,y]=level.dog;
 ellipse(c,x,y+36,16,3,'#78604026');
 if(guide){
  c.save();c.globalAlpha=.29;c.setLineDash([3,7]);
  const z=level.land[0],f=z.y-4;line(c,[[M,x-45,f],[B,x-45,y-64,x+45,y-64,x+45,f]],'#765b4c',2.4);c.restore();
 }
 if(phase!=='fail')face(c,x,y,phase,reduced?0:time,round?.hit);
 stroke(c,round?.shield.world??strokePoints,time,reduced?0:(round?.shield.kick||0));
 if(phase==='fail')face(c,x,y,phase,react,round?.hit);
 if(round&&level.water!==null)water(c,level.water,reduced?0:time,true);
 for(const [i,e] of (round?.bees||[]).entries())bee(c,e,reduced?0:time,i);
}
