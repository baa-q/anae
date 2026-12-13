const portrait=matchMedia('(orientation:portrait) and (max-width:600px)');
export function attachPortraitArt(root,scene,edge){
 let frame=0,src='';
 function fit(){
  frame=0;
  if(!portrait.matches)return;
  const outer=root.getBoundingClientRect(),inner=scene.getBoundingClientRect();
  const top=Math.max(0,inner.top-outer.top),bottom=Math.max(0,outer.bottom-inner.bottom);
  const styles={'top':top,'bottom':bottom,'width':inner.width,
    'stretch-top':inner.height*1.6,'sky-stretch':inner.height*8,'floor-stretch':inner.height*5,
    'stretch-bottom':inner.height*1.6};
  for(const [key,value] of Object.entries(styles))edge.style.setProperty('--edge-'+key,value+'px');
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(fit);};
 const ro=new ResizeObserver(queue);
 ro.observe(root);ro.observe(scene);
 portrait.addEventListener('change',queue);
 return {
  use(image){
   if(!image||image.src===src)return;
   src=image.src;
   edge.style.setProperty('--edge-art','url('+JSON.stringify(src)+')');
   queue();
  }
 };
}
