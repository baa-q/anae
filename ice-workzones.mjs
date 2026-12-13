// Footprints match the projected meshes drawn by ice-river-art.mjs.
// Measure a margin from the furniture itself, not from a single walk-to point.
export const workZones=Object.freeze({
 sell:{margin:30,points:[[103,433],[213,399],[240,415],[240,428],[129,463],[103,450]]},
 cut:{margin:30,points:[[233,472],[263,454],[363,509],[363,516],[330,536],[233,480]]}
});
function proximity2(p,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1];
 const t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.y-a[1])*dy)/(dx*dx+dy*dy||1)));
 return (p.x-a[0]-t*dx)**2+(p.y-a[1]-t*dy)**2;
}
function distanceToFootprint(p,points){
 let inside=false,nearest=Infinity;
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length];
  nearest=Math.min(nearest,proximity2(p,a,b));
  if((a[1]>p.y)!==(b[1]>p.y)&&p.x<(b[0]-a[0])*(p.y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }
 return inside?0:nearest;
}
export function nearWork(p,id){
 const region=workZones[id];if(!region||!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false;
 return distanceToFootprint(p,region.points)<=region.margin**2;
}
// The grace margins may meet, but a player must never cut and sell in one spot.
export function workAt(p){
 if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return null;
 let found=null,nearest=Infinity;
 for(const [id,region] of Object.entries(workZones)){
  const d=distanceToFootprint(p,region.points);
  if(d<=region.margin**2&&d<nearest){found=id;nearest=d;}
 }
 return found;
}
