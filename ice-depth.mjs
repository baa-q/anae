// World-space silhouettes of visible furniture. Actor depth is evaluated at its own x.
export const occluders=[
 {poly:[[203,289],[230,248],[250,246],[294,271],[291,330],[251,356],[202,330]],depth:x=>Math.min(354,Math.max(330,352-.35*Math.abs(x-251)))},
 {poly:[[109,435],[200,384],[232,402],[232,415],[141,466],[109,448]],depth:x=>466-.56*(x-141)},
 {poly:[[239,475],[263,462],[357,514],[357,524],[332,538],[239,485]],depth:x=>485+.56*(x-239)}
];
export const pathPoints=p=>p.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join('')+'Z';
export function behind(point,feature,pad=22){
 const xs=feature.xs??(feature.xs=[Math.min(...feature.poly.map(v=>v[0])),Math.max(...feature.poly.map(v=>v[0]))]);
 return point.x>xs[0]-pad&&point.x<xs[1]+pad&&point.y<feature.depth(Math.max(xs[0],Math.min(xs[1],point.x)))-.75;
}
export const buyerDoor=[
 {x:118,y:423},{x:91,y:436},{x:75,y:459},{x:59,y:478},{x:37,y:500},{x:15,y:521}
];
export function exitStep(u,lane=0){
 const i=Math.min(buyerDoor.length-2,Math.floor(u*(buyerDoor.length-1))),a=buyerDoor[i],b=buyerDoor[i+1],t=u*(buyerDoor.length-1)-i;
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t+lane*4,dx:b.x-a.x,dy:b.y-a.y};
}
