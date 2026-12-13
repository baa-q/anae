// Positions are percentages of the scene. The art's floor ledges and hit zones stay fixed.
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(x,y,t)=>x+(y-x)*t;
export function makeMotion(from,to,{retreat=false}={}){
 const jump=Math.abs(to.y-from.y)>.5;
 const dx=to.x-from.x;
 const duration=jump?cap(425+Math.abs(to.y-from.y)*2.65,460,625):cap(155+Math.abs(dx)*(retreat?3.5:6),175,377);
 return {from,to,jump,retreat,duration,direction:dx<-.25?-1:1,lift:jump?cap(7+Math.abs(to.y-from.y)*.10,8,14):0};
}
export function motionFrame(m,progress){
 const t=cap(progress,0,1),{from,to}=m;
 if(t===1)return {...to,pose:'idle',phase:'end'};
 if(!m.jump){
  const gait=Math.floor(t*(m.retreat?3:4));
  return {x:mix(from.x,to.x,t),y:from.y-(Math.sin(t*Math.PI*4)**2)*.65,pose:gait%2?'run-b':'run-a',phase:'run'};
 }
 if(t<.13)return {x:mix(from.x,to.x,t*.25),y:from.y,pose:'land',phase:'push'};
 if(t>=.84)return {...to,pose:'land',phase:'land'};
 const a=(t-.13)/.71, ground=mix(from.y,to.y,a);
 return {x:mix(from.x,to.x,a),y:ground-m.lift*4*a*(1-a),pose:'jump',phase:'air'};
}
