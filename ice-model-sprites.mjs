// The live renderer samples orthographic sheets baked from original 3D meshes.
export const TILE=128;
export const sheets={
 parka:{cols:8,rows:12,box:[-36,-61,72,72]},
 helper:{cols:8,rows:12,box:[-34,-59,68,68]},
 fish:{cols:8,rows:8,box:[-52,-55,104,104]},
 rod:{cols:1,rows:12,box:[-44,-80,88,91]},
};
export function direction8(dx,dy,fallback=0){
 if(Math.hypot(dx,dy)<.07)return fallback;
 return ((Math.round(Math.atan2(dx,dy*1.14)/(Math.PI/4))%8)+8)%8;
}
export const walkFrame=(distance,reduced=false)=>reduced?0:1+Math.floor(distance/8)%8;
export const swimFrame=(seconds,phase,reduced=false)=>reduced?0:Math.floor(seconds*13+phase*8)%8;
const cached=new Map();
export function modelLayer(kind,parent,fallback){
 const sheet=sheets[kind],ns='http://www.w3.org/2000/svg';
 const node=document.createElementNS(ns,'svg'),image=document.createElementNS(ns,'image');
 const [x,y,w,h]=sheet.box;
 for(const [k,v] of Object.entries({x,y,width:w,height:h,viewBox:'0 0 128 128',overflow:'hidden','pointer-events':'none',preserveAspectRatio:'none','aria-hidden':'true','data-model':kind,display:'none'}))node.setAttribute(k,v);
 const url=new URL('./ice-model-'+kind+'.webp?v=12',import.meta.url);
 let shared=cached.get(kind);
 if(!shared){
  const root=parent.ownerSVGElement;
  const defs=document.createElementNS(ns,'defs');root.prepend(defs);
  image.setAttribute('id','ice-sheet-'+kind);
  image.setAttribute('width',sheet.cols*TILE);image.setAttribute('height',sheet.rows*TILE);defs.append(image);
  shared={image,load:null};
  cached.set(kind,shared);
 }
 const reference=document.createElementNS(ns,'use');reference.setAttribute('href','#ice-sheet-'+kind);node.append(reference);parent.append(node);
 let armed=false;
 function activate(){
  if(armed)return;armed=true;
  if(!shared.load){
   shared.image.setAttribute('href',url.href);
   shared.load=Promise.resolve().then(()=>new Promise(resolve=>{
    const pre=new Image();pre.onload=()=>{pre.onload=pre.onerror=null;resolve(true);};pre.onerror=()=>{pre.onload=pre.onerror=null;resolve(false);};
    pre.src=url.href;
   }));
  }
  shared.load.then(ok=>{
   if(ok){node.setAttribute('display','inline');node.dataset.loaded='true';fallback?.setAttribute('opacity','0');}
  });
 }
 if(kind!=='helper')activate();
 let last='';
 return {
  node,
  frame(heading,row){
   activate();
   const col=sheet.cols===1?0:heading%sheet.cols;
   row=Math.max(0,Math.min(sheet.rows-1,row));
   const key=col+':'+row;
   if(key===last)return;
   last=key;node.dataset.pose=key;
   node.setAttribute('viewBox',`${col*TILE} ${row*TILE} ${TILE} ${TILE}`);
  }
 };
}
