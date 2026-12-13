import {occluders,behind,postMasks} from './ice-depth.mjs?v=29';
import {sheets,TILE} from './ice-model-sprites.mjs?v=20';
// All moving mesh sprites share one viewport-sized surface and one image per sheet.
export function makeIceCanvas(canvas,mobile){
 const ctx=canvas.getContext('2d',{alpha:true}), meshes=new Map(), cargoImages=new Map(),queue=[];
 let originX=0,originY=0,scaleX=1,scaleY=1,dpr=1,w=1,h=1,count=0;
 function asset(kind){
  if(!meshes.has(kind)){
   const im=new Image(), a={im,ready:false};
   im.onload=()=>{a.ready=true;im.onload=im.onerror=null;};
   im.onerror=()=>{im.onload=im.onerror=null;};
   im.src=new URL('./ice-model-'+kind+'.webp?v='+(['fish','helper'].includes(kind)?20:12),import.meta.url);
   meshes.set(kind,a);
  }
  return meshes.get(kind);
 }
 function begin(scene,viewport,cam){
  count=0;if(!ctx||!scene||!viewport||!cam)return;
  w=viewport.w;h=viewport.h;
  dpr=Math.min(devicePixelRatio||1,mobile?1.48:1.35,Math.max(1,Math.sqrt(980000/(w*h))));
  const bw=Math.round(w*dpr),bh=Math.round(h*dpr);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;canvas.dataset.renderer='canvas';}
  originX=scene.x+cam.x;originY=scene.y+cam.y;
  scaleX=scene.w*cam.zoom/640;scaleY=scene.h*cam.zoom/800;
 }
 function add(kind,x,y,scale,heading,row){
  if(!ctx)return false;
  const a=asset(kind);if(!a.ready)return false;
  const sheet=sheets[kind], [lx,ly,lw,lh]=sheet.box;
  const q=queue[count]??(queue[count]={});
  q.img=a.im;q.sx=((heading%8+8)%8)*TILE;q.sy=row*TILE;
  q.x=originX+(x+lx*scale)*scaleX;q.y=originY+(y+ly*scale)*scaleY;
  q.w=lw*scale*scaleX;q.h=lh*scale*scaleY;q.z=y;q.anchor=x;q.sprite=true;q.alpha=1;
  count++;
  return true;
 }
 function extra(kind,x,y,width,height,baseX=x,baseY=y,alpha=1){
  if(!ctx)return false;
  // Cargo fish is a single image; a swimming fish is an 8 × 8 atlas.
  let a=cargoImages.get(kind);
  if(!a){const im=new Image();a={im,ready:false};cargoImages.set(kind,a);
   im.onload=()=>{a.ready=true;im.onload=im.onerror=null;};im.onerror=()=>{im.onload=im.onerror=null;};
   im.src=new URL('./ice-cargo-'+kind+'-24.webp',import.meta.url);
  }
  if(!a.ready)return false;
  const q=queue[count]??(queue[count]={});
  q.img=a.im;q.sprite=false;q.x=originX+x*scaleX;q.y=originY+y*scaleY;
  q.w=width*scaleX;q.h=height*scaleY;q.z=baseY;q.anchor=baseX;q.alpha=alpha;count++;
  return true;
 }
 function clipBehind(x,y,other=null){
  let used=false;
  for(const feature of occluders){
   if(!behind({x,y},feature)||other&&!behind(other,feature))continue;
   if(!used){ctx.save();used=true;}
   ctx.beginPath();ctx.rect(-1,-1,w+2,h+2);
   for(let i=0;i<feature.poly.length;i++){
    const [wx,wy]=feature.poly[i],u=originX+wx*scaleX,v=originY+wy*scaleY;
    if(i)ctx.lineTo(u,v);else ctx.moveTo(u,v);
   }
   ctx.closePath();ctx.clip('evenodd');
  }
  return used;
 }
 function finish(lines){
  if(!ctx)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  // Insertion sort reuses the same fixed actor slots. Frontmost feet are drawn last.
  for(let i=1;i<count;i++){
   const a=queue[i];let j=i;
   while(j>0&&queue[j-1].z>a.z){queue[j]=queue[j-1];j--;}
   queue[j]=a;
  }
  for(let i=0;i<count;i++){
   const a=queue[i];
   let mask=clipBehind(a.anchor,a.z);
   postMasks(a.anchor,a.z,(a.x-originX)/scaleX,(a.x+a.w-originX)/scaleX,
    (a.y-originY)/scaleY,(a.y+a.h-originY)/scaleY,(px,py)=>{
     if(!mask){ctx.save();mask=true;}
     const x=originX+px*scaleX,y=originY+py*scaleY,sx=scaleX,sy=scaleY;
     ctx.beginPath();ctx.rect(-1,-1,w+2,h+2);
     ctx.moveTo(x-6.7*sx,y-15*sy);
     ctx.bezierCurveTo(x-6.7*sx,y-20.7*sy,x+6.7*sx,y-20.7*sy,x+6.7*sx,y-15*sy);
     ctx.lineTo(x+6.7*sx,y-sy);
     ctx.bezierCurveTo(x+6.7*sx,y+5*sy,x-6.7*sx,y+5*sy,x-6.7*sx,y-sy);
     ctx.closePath();ctx.clip('evenodd');
    });
   ctx.globalAlpha=a.alpha;
   if(a.sprite)ctx.drawImage(a.img,a.sx,a.sy,TILE,TILE,a.x,a.y,a.w,a.h);
   else ctx.drawImage(a.img,a.x,a.y,a.w,a.h);
   if(mask)ctx.restore();
  }
  ctx.globalAlpha=1;
  for(const [from,to,u] of lines){
   const mask=clipBehind(from.x,from.y,to);
   const x=originX+from.x*scaleX,y=originY+from.y*scaleY,tx=originX+to.x*scaleX,ty=originY+to.y*scaleY;
   const dx=tx-x,dy=ty-y,sag=(1-u)*Math.min(8,Math.hypot(dx,dy)*.083);
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.52,y+dy*.52+sag,tx,ty);
   ctx.strokeStyle='#254b62ae';ctx.lineWidth=1.9;ctx.stroke();
   ctx.strokeStyle='#e6f8f2e6';ctx.lineWidth=.85;ctx.stroke();
   ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx-2,ty+4,tx+2,ty+2);
   ctx.strokeStyle='#e5ead5';ctx.lineWidth=1;ctx.stroke();if(mask)ctx.restore();
  }
  if(canvas.dataset.activeLines!==String(lines.length))canvas.dataset.activeLines=lines.length;
  if(canvas.dataset.visibleModels!==String(count))canvas.dataset.visibleModels=count;
 }
 return {begin,add,extra,finish};
}
