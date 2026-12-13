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
 const front=clamp((-z-1)/8,0,1),side=clamp((Math.abs(x)-3)/8,0,1),field=Math.max(front,side);
 return {
  x:-1.10+clamp(x*(.57+.29*field),-11,11),
  z:-2.62+clamp((z+.09)*(.39+.47*field),-16.5,2.7)
 };
}
// Keep the courtyard less cropped than the forward paths on narrow screens.
export const fieldZoom=({x,z})=>1.045+.055*clamp(Math.max(-z/4,Math.abs(x)/5),0,1);
export const followFactor=dt=>1-Math.exp(-clamp(dt,0,1)*7.4);
