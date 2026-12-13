const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function followAxis(value,viewport,origin,extent,anchor){
 if(extent<=viewport)return (viewport-extent)/2-origin;
 return clamp(viewport*anchor-value*extent-origin,viewport-origin-extent,-origin);
}
export function cameraTarget(hero,scene,viewport){
 const zoom=Math.min(2.65,Math.max(viewport.w/scene.w,viewport.h/scene.h)*(viewport.w/viewport.h<.8?1.24:1.34));
 return {zoom,
  x:followAxis(hero.x/640,viewport.w,scene.x,scene.w*zoom,.5),
  y:followAxis(hero.y/800,viewport.h,scene.y,scene.h*zoom,.55)};
}
export function smoothCamera(previous,target,seconds){
 if(!previous||previous.zoom!==target.zoom)return target;
 const f=1-Math.exp(-Math.max(0,seconds)*9);
 return {zoom:target.zoom,x:previous.x+(target.x-previous.x)*f,y:previous.y+(target.y-previous.y)*f};
}
export function pointOnMap(x,y,rect){
 return {x:(x-rect.left)*640/rect.width,y:(y-rect.top)*800/rect.height};
}
