// Fixed quarter-view, like the ice-fishing board: ground axes project at ±0.56.
const sinElevation=.56;
export const angle=Object.freeze({x:13,y:Math.SQRT2*13*sinElevation/Math.sqrt(1-sinElevation**2),z:13});
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function frameSize(width,height){
 const aspect=Math.max(.27,width/Math.max(1,height));
 const h=clamp(13.6/aspect,17.5,34);
 return {w:h*aspect,h};
}
export function frameTarget({x,z}){
 // Hold a slightly wider look ahead of the archer so signs and the gate remain discoverable.
 return {x:-1.10+clamp(x*.57,-3.5,3.5),z:-2.62+clamp((z+.09)*.39,-3.6,2.7)};
}
export const followFactor=dt=>1-Math.exp(-clamp(dt,0,1)*7.4);
