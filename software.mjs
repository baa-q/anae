import * as T from './three.mjs';
const F=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
const vertices=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
const shade=[.82,1.01,.91,.73,.68,1.16];
export function softwareRenderer(old){
 const canvas=old.cloneNode();old.replaceWith(canvas);
 const ctx=canvas.getContext('2d',{alpha:false});
 const mv=new T.Matrix4(), im=new T.Matrix4(), world=new T.Matrix4(), vector=new T.Vector3();
 let W=1,H=1,pixel=1;
 const sprites=new Map();
 function sprite(color,dome,soft=false){const key=color+String(dome)+String(soft);if(sprites.has(key))return sprites.get(key);
  const c=document.createElement('canvas');c.width=c.height=64;const f=c.getContext('2d'),g=f.createRadialGradient(20,14,1,34,34,42);g.addColorStop(0,'#fff');g.addColorStop(.28,color);g.addColorStop(.75,color);g.addColorStop(1,'#16252e');
  f.fillStyle=g;f.beginPath();if(dome){f.moveTo(1,44);f.bezierCurveTo(3,2,61,2,63,44);f.quadraticCurveTo(32,58,1,44);}else if(soft&&typeof f.roundRect==='function')f.roundRect(2,2,60,60,18);else f.ellipse(32,32,31,31,0,0,Math.PI*2);f.fill();sprites.set(key,c);return c;}
 return {
  domElement:canvas,
  setPixelRatio(v){pixel=Math.min(1.25,v);},
  setSize(w,h){W=w;H=h;canvas.width=Math.round(W*pixel);canvas.height=Math.round(H*pixel);},
  render(scene,camera){
   const polygons=[];
   const sx=W*.5*camera.projectionMatrix.elements[0],sy=H*.5*camera.projectionMatrix.elements[5];
   function draw(m,wm){
    mv.multiplyMatrices(camera.matrixWorldInverse,wm);
    const z0=mv.elements[14]; if(z0>-0.2||z0<-128)return;
    if((m.userData.figure&&(m.geometry.type==='SphereGeometry'||m.geometry.userData.soft||m.geometry.type==='CylinderGeometry')||m.geometry.userData.soft&&m.parent?.userData?.reward)){
     const e=mv.elements, tx=W*.5+e[12]*(-sx/z0),ty=H*.5-e[13]*(-sy/z0),dw=Math.hypot(e[0],e[4],e[8])*sx/-z0,dh=Math.hypot(e[1],e[5],e[9])*sy/-z0;
     const dome=m.geometry.type==='SphereGeometry'&&m.geometry.parameters.thetaLength<Math.PI*.8;
     polygons.push([z0+(dome?.015:0),null,sprite('#'+m.material.color.getHexString(),dome,!!m.geometry.userData.soft),1,3,tx-dw/2,ty-dh/2,dw,dh]);return;
    }
    if(m.geometry.type==='CircleGeometry'){
     const e=mv.elements,tx=W*.5+e[12]*(-sx/z0),ty=H*.5-e[13]*(-sy/z0),dw=Math.hypot(e[0],e[4],e[8])*sx/-z0,dh=Math.hypot(e[1],e[5],e[9])*sy/-z0;
     polygons.push([z0,null,null,.33,2.5,tx-dw/2,ty-dh/2,dw,dh]);return;
    }
    const points=vertices.map(p=>{vector.set(...p).applyMatrix4(mv);return {x:W*.5+vector.x*(-sx/vector.z),y:H*.5-vector.y*(-sy/vector.z),z:vector.z};});
    const c=m.material.color, css='#'+c.getHexString(), alpha=m.material.opacity;
    for(let i=0;i<F.length;i++){const vs=F[i].map(j=>points[j]);if(vs.some(v=>v.z>-.15))continue;
     const [a,b,c]=vs; if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)>=0)continue;
     const rgb=parseInt(css.slice(1),16),s=shade[i];
     const r=Math.min(255,Math.round((rgb>>16)*s)),g=Math.min(255,Math.round(((rgb>>8)&255)*s)),b0=Math.min(255,Math.round((rgb&255)*s));
     polygons.push([vs.reduce((t,v)=>t+v.z,0)*.25,vs,'rgb('+r+','+g+','+b0+')',alpha,m.userData.floor||3]);
    }
   }
   scene.updateMatrixWorld();
   scene.traverseVisible(m=>{
    if(!m.isMesh||m.userData.ocean)return;
    if(m.isInstancedMesh){
     for(let i=0;i<m.count;i++){m.getMatrixAt(i,im);world.multiplyMatrices(m.matrixWorld,im);draw(m,world);}
    }else draw(m,m.matrixWorld);
   });
   polygons.sort((a,b)=>a[4]-b[4]||a[0]-b[0]);
   ctx.setTransform(pixel,0,0,pixel,0,0);ctx.globalAlpha=1;
   const grad=ctx.createLinearGradient(0,0,0,H);
   grad.addColorStop(0,'#9ecbdc');grad.addColorStop(.24,'#67a3c3');grad.addColorStop(.59,'#3d81a9');grad.addColorStop(1,'#276a94');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
   ctx.lineWidth=1;ctx.strokeStyle='#c7e9ff26';ctx.beginPath();for(let i=0;i<110;i++){const yy=H*(.15+((i*13.53)%80)/100),xx=(i*53.21)%W,l=(yy/H)*32+i%8;ctx.moveTo(xx,yy);ctx.lineTo(xx+l,yy+.5);}ctx.stroke();
   for(const [,p,fill,alpha,,x,y,w,h] of polygons){ctx.globalAlpha=alpha;if(!p){if(fill)ctx.drawImage(fill,x,y,w,h);else{ctx.fillStyle='#14192a';ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,Math.max(.001,w/2),Math.max(.001,h/2),-.17,0,Math.PI*2);ctx.fill();}continue;}ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);for(let j=1;j<p.length;j++)ctx.lineTo(p[j].x,p[j].y);ctx.closePath();ctx.fill();}
   ctx.globalAlpha=1;
  }
 };
}
