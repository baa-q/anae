// The same projection as the atlas baker. Anchors are in image pixels, then world pixels.
function anchor(heading,point,box,bakeScale,baseline){
 const theta=heading*Math.PI/4, [x,y,z]=point;
 return {x:box[0]+(.5+(x*Math.cos(theta)+z*Math.sin(theta))*bakeScale/128)*box[2],
 y:box[1]+(baseline-(y*Math.cos(.59)-(z*Math.cos(theta)-x*Math.sin(theta))*Math.sin(.59))*bakeScale)/128*box[3]};
}
export const fishMouth=heading=>anchor(heading,[0,-.103,.851],[-52,-55,104,104],41,68);
export const rodTip=(kind,heading,row)=>anchor(heading,[.59,1.77+(row-9)*.16,.88+(row-9)*.15],
 kind==='helper'?[-34,-59,68,68]:[-36,-61,72,72],45,111);
export const castRow=u=>Math.min(11,9+Math.floor(u*6));
export const reelProgress=u=>Math.min(1,Math.max(0,(u-.26)/.74))**1.24;
