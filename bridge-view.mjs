import {Vector3} from './three.mjs';

export const ENGAGEMENT_LINE=.45;
export const ROUND_HEIGHT=.68;
const rayPoint=new Vector3();
export const bridgeFov=(w,h)=>w/h<.57?64:53;
export function placeBridgeCamera(camera,x,w,h){
 const shift=x*.48,narrow=w/h<.57;
 camera.position.set(shift,narrow?8.05:8.25,narrow?9.1:8.65);
 camera.lookAt(shift,0,-5.1);
 camera.updateMatrixWorld();
}
export function engagementDepth(camera){
 // Intersect the near-mid-screen ray with the horizontal projectile plane.
 rayPoint.set(0,1-2*ENGAGEMENT_LINE,.5).unproject(camera).sub(camera.position);
 const t=(ROUND_HEIGHT-camera.position.y)/rayPoint.y;
 return -(camera.position.z+t*rayPoint.z);
}
