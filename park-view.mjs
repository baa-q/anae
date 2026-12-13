import * as T from './three.mjs';
import {colors,center,lot,cameraBounds} from './park-rules.mjs?v=2';

function texture(make,size=128){
 const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');make(ctx,size);
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
}
const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.85,...options});
const GRASS=0x697e52,CURB=0xd3c5a9,PAINT=0xefeee5;
const tilt=.90374;
const boxGeo=new T.BoxGeometry(1,1,1);
function box(parent,m,x,y,z,w,h,d){
 const o=new T.Mesh(boxGeo,m);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;
}
function roundedGeo(w,l,r,depth,bevel){
 const a=w/2,b=l/2,s=new T.Shape();
 s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);
 s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
 return new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:4,steps:1}).rotateX(-Math.PI/2);
}
function cacheBy(fn){const m=new Map();return key=>{if(!m.has(key))m.set(key,fn(key));return m.get(key);};}
const bodyShape=cacheBy(key=>{const [shape,len]=key.split(':');return roundedGeo(.66,+len-.28,shape==='round'?.22:.067,.22,shape==='round'?.052:.028);});
const materials=colors.map(color=>mat(color,{roughness:.27,metalness:.16}));
const accent=colors.map(color=>mat(new T.Color(color).lerp(new T.Color(0xffffff),.14),{roughness:.32}));
const rubber=mat(0x14191a),rim=mat(0xaeb0ac,{metalness:.48,roughness:.35}),bumper=mat(0x343b3b),glass=mat(0x2c4855,{metalness:.25,roughness:.26,side:T.DoubleSide});
const pale=mat(0xffefd2,{emissive:0xf1d3af,emissiveIntensity:.30}),red=mat(0xba2825,{emissive:0xa51015,emissiveIntensity:.24}),plate=mat(0xe1ddc8);
const amber=new T.MeshBasicMaterial({color:0xffc04f});
const tyreG=new T.CylinderGeometry(.124,.124,.113,14).rotateZ(Math.PI/2),rimG=new T.CylinderGeometry(.072,.072,.118,12).rotateZ(Math.PI/2);
function glazing(o,n,model,h){
 const w=model==='round'?.35:.435, v=Math.min(n*.32,.82),height=h-.40;
 const bottom=[[ -.278,.38,-v-.14],[.278,.38,-v-.14],[.278,.38,v+.075],[-.278,.38,v+.075]];
 const top=[[-w/2,h,-v+.22],[w/2,h,-v+.22],[w/2,h,v-.12],[-w/2,h,v-.12]];
 const positions=[];
 for(let i=0;i<4;i++){
  const j=(i+1)%4,p=(f,m)=>({x:f[0]+(m[0]-f[0])*.045,y:f[1]+(m[1]-f[1])*.045,z:f[2]+(m[2]-f[2])*.045});
  const q=[p(bottom[i],bottom[j]),p(bottom[j],bottom[i]),p(top[j],top[i]),p(top[i],top[j])];
  q[0].y+=.025;q[1].y+=.025;q[2].y-=.024;q[3].y-=.024;
  for(const k of [0,1,2,0,2,3])positions.push(q[k].x,q[k].y,q[k].z);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
 const pane=new T.Mesh(g,glass);pane.userData.dispose=true;o.add(pane);
 const roof=cacheRoof(w+':'+(2*v-.27)+':'+model), rr=new T.Mesh(roof,accent[o.userData.paint]);rr.position.set(0,h-.01,.045);o.add(rr);
 for(const x of [-1,1])box(o,accent[o.userData.paint],x*(w/2+.035),.39,.055,.025,height*.68,.038).rotation.z=x*.24;
}
const cacheRoof=cacheBy(key=>{const [w,l,shape]=key.split(':');return roundedGeo(+w,+l,shape==='round'?.13:.044,.034,.016);});
const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
let shadow;
function vehicle(scene,c){
 const n=c.length,o=new T.Group();o.userData.paint=c.paint;o.scale.x=1.10;scene.add(o);
 shadow??=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture((ctx,s)=>{
  const g=ctx.createRadialGradient(s*.49,s*.48,3,s*.49,s*.48,s*.5);
  g.addColorStop(0,'rgba(12,16,11,.72)');g.addColorStop(.65,'rgba(12,16,11,.35)');g.addColorStop(1,'rgba(12,16,11,0)');ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
 })});
 const sh=new T.Mesh(plane,shadow);sh.position.set(.12,.016,.12);sh.scale.set(1.15,1,n+.47);o.add(sh);
 const main=new T.Mesh(bodyShape(c.shape+':'+n),materials[c.paint]);main.position.y=.16;o.add(main);
 const height=c.shape==='van'?.83:c.shape==='box'?.65:.60;
 glazing(o,n,c.shape,height);
 o.userData.hazards=[];
 for(const s of [-1,1])for(const e of [-1,1]){
  const xx=s*.284,zz=e*(n*.5-.27);
  const t=new T.Mesh(tyreG,rubber);t.position.set(xx,.128,zz);o.add(t);
  const r=new T.Mesh(rimG,rim);r.position.set(s*.301,.128,zz);o.add(r);
  box(o,e===-1?pale:red,s*.222,.272,e*(n*.5-.119),.14,.055,.038);
  const signal=box(o,amber,s*.284,.281,e*(n*.5-.102),.071,.073,.068);signal.visible=false;o.userData.hazards.push(signal);
 }
 for(const e of [-1,1]){
  box(o,bumper,0,.175,e*(n*.5-.116),.44,.075,.045);box(o,plate,0,.187,e*(n*.5-.086),.125,.048,.012);
 }
 for(const s of [-1,1]){
  box(o,accent[c.paint],s*.355,.363,-Math.min(.27,n*.22),.12,.052,.115);
  box(o,bumper,s*.364,.30,n*.15,.015,.03,.10);
 }
 return o;
}
function surface(stage,holder){
 let seed=18691;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const grit=texture((ctx,s)=>{
  ctx.fillStyle='#e0dedb';ctx.fillRect(0,0,s,s);
  for(let i=0;i<6300;i++){
   ctx.fillStyle=rnd()<.56?'#0b0c1013':'#fff2';
   ctx.fillRect(rnd()*s,rnd()*s,.25+rnd()*1.35,.25+rnd()*1.4);
  }
 },256);
 grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.repeat.set(Math.ceil(stage.w/4),Math.ceil(stage.h/4));
 const grass=mat(GRASS),asphalt=mat(0x545660,{map:grit}),street=mat(0x4b4c55),edge=mat(CURB),mark=mat(PAINT),sidewalk=mat(0xb8b3a0),seam=mat(0x98917d),leafA=mat(0x536e35),leafB=mat(0x80944a);
 const b=lot(stage),w=b.right-b.left,h=b.bottom-b.top,mid=(b.top+b.bottom)/2;
 holder.userData.disposeSurface=()=>{grit.dispose();[grass,asphalt,street,edge,mark,sidewalk,seam,leafA,leafB].forEach(m=>m.dispose());};
 box(holder,grass,b.exit,-.16,mid,w+120,.23,h+100);
 box(holder,street,b.exit,-.054,b.bottom+2.65,w+80,.104,3.98);
 box(holder,asphalt,b.exit,-.05,mid,w,.10,h);
 const gate=2.24,side=(w-gate)/2;
 box(holder,asphalt,b.exit,-.046,b.bottom+.38,gate,.086,.85);
 box(holder,sidewalk,b.left+side/2-10,.006,b.bottom+.37,side+20,.075,.63);
 box(holder,sidewalk,b.right-side/2+10,.006,b.bottom+.37,side+20,.075,.63);
 function curb(x0,z0,x1,z1){
  const len=Math.hypot(x1-x0,z1-z0),n=Math.ceil(len/1.07);
  for(let i=0;i<n;i++){
   const f=(i+.5)/n,span=len/n-.017;
   box(holder,edge,x0+(x1-x0)*f,.087,z0+(z1-z0)*f,x0===x1?.21:span,.175,z0===z1?.21:span);
  }
 }
 curb(b.left,b.top,b.right,b.top);
 curb(b.left,b.top,b.left,b.bottom);curb(b.right,b.top,b.right,b.bottom);
 curb(b.left,b.bottom,b.exit-gate/2,b.bottom);curb(b.exit+gate/2,b.bottom,b.right,b.bottom);
 for(let j=0;j<=stage.w;j+=2){
  const x=j-.45;
  if(x>b.right-.55)continue;
  for(const z of [b.top+.29,b.bottom-.34]){
   if(z>b.bottom-1&&Math.abs(x-b.exit)<gate/2+.34)continue;
   box(holder,mark,x,.012,z,.041,.012,.35);
   box(holder,mark,x,.012,z+(z<mid?.18:-.18),.25,.012,.041);
  }
 }
 for(let k=-4;k<=4;k++)box(holder,mark,b.exit+k*2.08,.006,b.bottom+2.02,1.12,.012,.048);
 const shrub=new T.IcosahedronGeometry(.32,1);
 for(const x of [b.left-.39,b.right+.39])for(const z of [b.top+.49,b.bottom-1.17])for(let i=0;i<3;i++){
  const o=new T.Mesh(shrub,i===1?leafB:leafA);o.position.set(x+(i%2)*.17,.18+i*.035,z+(i-1)*.33);
  o.scale.set(1+.22*rnd(),.82+.20*rnd(),1+.35*rnd());holder.add(o);
 }
}
export function createView(canvas){
 const scene=new T.Scene();scene.background=new T.Color(GRASS);
 let renderer;
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});}catch{return null;}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23;
 scene.add(new T.HemisphereLight(0xe9f0ff,0x6a5c3a,2.25));
 const lamp=new T.DirectionalLight(0xffe7c8,2.6);lamp.position.set(-9,16,-12);scene.add(lamp);
 const camera=new T.OrthographicCamera(-1,1,1,-1,.05,180);
 const target=new T.Vector3(),ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0)),p=new T.Vector3();
 let root,stage,objs=new Map(),w=390,h=550,zoom=1,panX=0,panZ=0;
 function size(cw,ch){w=cw;h=ch;renderer.setSize(cw,ch,false);setup();}
 function attach(next){
  if(root){
   scene.remove(root);root.userData.disposeSurface?.();
   const gs=new Set();root.traverse(o=>{if(o.userData.dispose||o.geometry?.type==='IcosahedronGeometry')gs.add(o.geometry);});gs.forEach(g=>g.dispose());
  }
  stage=next;root=new T.Group();scene.add(root);objs=new Map();
  surface(stage,root);
  for(const c of stage.cars)objs.set(c.id,vehicle(root,c));
  zoom=1;panX=0;panZ=0;setup();
 }
 function setup(){
  if(!stage)return;
  const b=cameraBounds(stage),ar=w/h;
  const span=Math.max(b.w/ar,b.h*tilt*h/Math.max(h-105,h*.64))/zoom;
  camera.left=-span*ar*.5;camera.right=span*ar*.5;camera.top=span*.5;camera.bottom=-span*.5;
  target.set(b.x+panX,0,b.z+panZ);camera.position.set(target.x,29,target.z+13.72);camera.lookAt(target);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 function ground(sx,sy){
  ray.setFromCamera({x:sx/w*2-1,y:1-sy/h*2},camera);
  ray.ray.intersectPlane(floor,p);return [p.x,p.z];
 }
 function project(x,z,y=0){
  p.set(x,y,z).project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2];
 }
 function frame(cars,poses,selected,now){
  for(const c of cars){
   const o=objs.get(c.id),a=poses.get(c.id),[cx,cz]=center(c);
   o.visible=!c.out||Boolean(a);
   if(!o.visible)continue;
   o.position.set(a?.x??cx,0,a?.z??cz);
   o.rotation.y=a?.angle??(c.axis==='x'?Math.PI*.5:0);
   for(const sig of o.userData.hazards)sig.visible=c.id===selected;
  }
  renderer.render(scene,camera);
 }
 return {size,attach,ground,project,frame,focus:(m,x,z)=>{zoom=m;panX=x;panZ=z;setup();}};
}
