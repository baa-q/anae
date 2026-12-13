import {sheets,TILE} from './ice-model-sprites.mjs?v=17';
// All moving mesh sprites share one viewport-sized surface and one image per sheet.
export function makeIceCanvas(canvas,mobile){
 const ctx=canvas.getContext('2d',{alpha:true}), resources=new Map(),queue=[];
 let originX=0,originY=0,scaleX=1,scaleY=1,dpr=1,w=1,h=1,count=0;
 function asset(kind){
  if(!resources.has(kind)){
   const im=new Image(), a={im,ready:false};
   im.onload=()=>{a.ready=true;im.onload=im.onerror=null;};
   im.onerror=()=>{im.onload=im.onerror=null;};
   im.src=new URL('./ice-model-'+kind+'.webp?v=12',import.meta.url);
   resources.set(kind,a);
  }
  return resources.get(kind);
 }
 function begin(scene,viewport,cam){
  count=0;if(!ctx||!scene||!viewport||!cam)return;
  w=viewport.w;h=viewport.h;
  dpr=Math.min(devicePixelRatio||1,mobile?1:1.35);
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
  q.w=lw*scale*scaleX;q.h=lh*scale*scaleY;q.z=y;
  count++;
  return true;
 }
 function finish(){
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
   ctx.drawImage(a.img,a.sx,a.sy,TILE,TILE,a.x,a.y,a.w,a.h);
  }
  if(canvas.dataset.visibleModels!==String(count))canvas.dataset.visibleModels=count;
 }
 return {begin,add,finish};
}
