import * as T from './three.mjs';
import {COLS,ROWS,LANES,colors,world,center,exitZ} from './park-rules.mjs?v=1';

function texture(make,size=128){
 const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');make(ctx,size);
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
}
const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.85,...options});
const GRASS=0x597749,CURB=0xc5b796,PAINT=0xe3dfc8;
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
 const n=c.length,o=new T.Group();o.userData.paint=c.paint;scene.add(o);
 shadow??=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture((ctx,s)=>{
  const g=ctx.createRadialGradient(s*.49,s*.48,3,s*.49,s*.48,s*.5);
  g.addColorStop(0,'rgba(12,16,11,.72)');g.addColorStop(.65,'rgba(12,16,11,.35)');g.addColorStop(1,'rgba(12,16,11,0)');ctx.fillStyle=g;ctx.fillRect(0,0,s,s);
 })});
 const sh=new T.Mesh(plane,shadow);sh.position.set(.12,.016,.12);sh.scale.set(1.15,1,n+.47);o.add(sh);
 const main=new T.Mesh(bodyShape(c.shape+':'+n),materials[c.paint]);main.position.y=.16;o.add(main);
 const height=c.shape==='van'?.83:c.shape==='box'?.65:.60;
 glazing(o,n,c.shape,height);
 for(const s of [-1,1])for(const e of [-1,1]){
  const xx=s*.284,zz=e*(n*.5-.27);
  const t=new T.Mesh(tyreG,rubber);t.position.set(xx,.128,zz);o.add(t);
  const r=new T.Mesh(rimG,rim);r.position.set(s*.301,.128,zz);o.add(r);
  box(o,e===-1?pale:red,s*.222,.272,e*(n*.5-.119),.14,.055,.038);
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
function sign(parent,txt,x,z,w,d,background='#142b22',fg='#ecf6cd',size=29){
 const tex=texture((c,s)=>{
  c.fillStyle=background;c.fillRect(0,0,s,s);
  c.strokeStyle=fg+'80';c.lineWidth=3;c.strokeRect(5,5,s-10,s-10);c.fillStyle=fg;
  c.font='800 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(txt,s/2,s/2,s*.86);
 });
 const m=new T.MeshBasicMaterial({map:tex});m.userData.dispose=true;
 const o=new T.Mesh(plane,m);o.position.set(x,.024,z);o.scale.set(w,1,d);parent.add(o);
}
function surface(stage,holder){
 let seed=18691;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const asphalt=mat(0x464b4e,{map:texture((c,s)=>{
  c.fillStyle='#e6e5de';c.fillRect(0,0,s,s);
  for(let i=0;i<12500;i++){const a=155+Math.floor(rnd()*86);c.fillStyle=rnd()<.55?'rgba('+[a,a,a,.24].join(',')+')':'#fff2';c.fillRect(rnd()*s,rnd()*s,rnd()*2+.3,rnd()*2+.3);}
 },256)});
 const grass=mat(GRASS),edge=mat(CURB),mark=mat(PAINT),stripe=mat(0xe5bd5f),concrete=mat(0x989487),dark=mat(0x505c50);
 const stageMats=[asphalt,grass,edge,mark,stripe,concrete,dark];
 holder.userData.disposeSurface=()=>{asphalt.map.dispose();stageMats.forEach(m=>m.dispose());};
 const main=exitZ(stage),L=main+7;
 box(holder,grass,0,-.20,main/2,85,.22,L+54);
 box(holder,asphalt,0,-.05,main/2,2.65,.10,L+10);
 const hedge=mat(0x365438),leaf=mat(0x657846),clay=mat(0xb99771),parklet=mat(0x5a7250);
 stageMats.push(hedge,leaf,clay,parklet);
 const shrubGeo=new T.IcosahedronGeometry(.38,1);
 const tree=p=>{
  const [x,y]=p;
  box(holder,clay,x,.23,y,.13,.55,.13);
  for(const [i,dx,dz] of [[0,-.16,0],[1,.15,-.1],[2,.05,.21]]){
   const o=new T.Mesh(shrubGeo,i===1?leaf:hedge);o.position.set(x+dx,.62+(i%2)*.15,y+dz);o.scale.set(1.3,1.4,1.19);holder.add(o);
  }
 };
 for(let i=0;i<7;i++)tree([-2.95-i*.94,-1.55+(i%2)*.25]);
 for(let i=0;i<7;i++)tree([-2.9-i*.94,main+1.38+(i%2)*.25]);
 if(stage.dual){
  for(let i=0;i<7;i++)tree([2.95+i*.94,-1.55+(i%2)*.25]);
  for(let i=0;i<7;i++)tree([2.9+i*.94,main+1.38+(i%2)*.25]);
 }
 box(holder,parklet,-5.5,-.07,-2.53,8,.11,2.22);
 for(let i=0;i<27;i++){
  const x=-9+rnd()*7,z=-4.15+rnd()*1.9;
  box(holder,rnd()<.5?leaf:hedge,x,-.067,z,.11+rnd()*.20,.009,.05);
 }
 const pad=-1.47;
 box(holder,edge,pad,.045,-1.81,.18,.14,2.20);
 box(holder,edge,pad,.045,main+.91,.18,.14,1.46);
 box(holder,edge,1.46,.045,0,.18,.14,5.1);
 box(holder,edge,1.46,.045,main+1.27,.18,.14,1.25);

 for(let y=-7;y<main+7;y+=1.16){
  box(holder,stripe,0,.009,y,.066,.014,.42);
 }
 for(const h of stage.homes){
  const side=h.side,z0=h.row*(ROWS+.8),[x,z]=world(stage,h.z,3.5,2.5);
  box(holder,asphalt,x-h.side*.228,-.05,z,8.49,.10,6.02);
  for(let i=0;i<50;i++){
   const [dx,dz]=[x+(rnd()-.5)*7.5,z+(rnd()-.5)*5.5];
   if(i%9===0)box(holder,concrete,dx,.004,dz,.033,.007,.04);
  }
  for(const [a,b] of [[4,.18],[5.8,6.08]]){
   const px=side*a,pz=z0+b;
   box(holder,edge,px,.035,pz,.83,.11,.20);
  }
  for(const y of [z0+.12,z0+6.17]){
   box(holder,edge,side*5.34,.05,y,8.06,.15,.21);
   for(let n=0;n<12;n++)box(holder,concrete,side*(1.56+n*.67),.126,y,.013,.008,.22);
  }
  box(holder,edge,side*9.82,.064,z,.23,.165,6.20);
  for(let n=0;n<6;n++)box(holder,concrete,side*9.82,.15,z-2.68+n,.22,.008,.018);
  for(let i=0;i<7;i++){
   const [a]=world(stage,h.z,i+.5,0);
   for(const y of [.68,1.36,3.62,5.72])box(holder,mark,a,.009,z0+y,.025,.014,.43);
  }
  for(const y of LANES){
   const zz=z0+y+.65;
   for(let i=0;i<5;i++)box(holder,stripe,side*(1.61+i*.24),.012,zz-.44,.08,.015,.06);
   for(let i=0;i<5;i++)box(holder,stripe,side*(1.61+i*.24),.012,zz+.44,.08,.015,.06);
  }
  sign(holder,'구역 '+(h.z+1),side*5.4,z0-.20,1.55,.48,'#35383a','#f4e6af',57);
  const cone=new T.ConeGeometry(.13,.275,12);const base=mat(0x2e3332),orange=mat(0xe07a37),cream=mat(0xf0ded0);stageMats.push(base,orange,cream);
  for(const [a,b] of [[side*9.42,z0+.50],[side*9.42,z0+5.83]]){
   box(holder,base,a,.034,b,.26,.065,.26);const c=new T.Mesh(cone,orange);c.position.set(a,.19,b);holder.add(c);box(holder,cream,a,.20,b,.127,.052,.127);
  }
  for(let i=0;i<5;i++){
   const px=side*(10.5+rnd()*1.6),pz=z0+.55+i*1.25+(rnd()-.5)*.45;
   const b=new T.Mesh(new T.IcosahedronGeometry(.25+rnd()*.31,1),i%2?dark:grass);
   b.scale.set(1.22,.57,1);b.position.set(px,.14,pz);holder.add(b);
  }
 }
 sign(holder,'출구 ↓',0,main+.02,2.36,.65,'#226345','#f4f3d6',64);
 for(let n=0;n<6;n++)box(holder,mark,-.94+n*.37,.011,main+.53,.23,.012,.16);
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
 let root,stage,halo,objs=new Map(),focus=0,showAll=false,w=390,h=550,zoom=1;
 function size(cw,ch){w=cw;h=ch;renderer.setSize(cw,ch,false);setup();}
 function attach(next){
  if(root){scene.remove(root);root.userData.disposeSurface?.();root.traverse(o=>{if(o.userData.dispose){o.geometry.dispose();if(o.geometry.type==='RingGeometry')o.material.dispose()};if(o.material?.userData.dispose){o.material.map.dispose();o.material.dispose();}if(o.geometry?.type==='ConeGeometry'||o.geometry?.type==='IcosahedronGeometry')o.geometry.dispose();});}
  stage=next;root=new T.Group();scene.add(root);objs=new Map();
  surface(stage,root);
  const hg=new T.RingGeometry(.50,.55,28).rotateX(-Math.PI/2);halo=new T.Mesh(hg,new T.MeshBasicMaterial({color:0xffd77c}));
  halo.userData.dispose=true;halo.visible=false;root.add(halo);
  for(const c of stage.cars)objs.set(c.id,vehicle(root,c));
  focus=0;showAll=false;zoom=1;setup();
 }
 function setup(){
  if(!stage)return;
  const f=stage.homes[focus],ar=w/h;
  const x=showAll?(stage.dual?0:-4.45):f.side*4.55;
  const z=showAll?exitZ(stage)/2:3.20+f.row*(ROWS+.8);
  const vw=(showAll?(stage.dual?22:12.85):11.65)/zoom, vz=(showAll?exitZ(stage)+3.1:8.15)/zoom;
  const span=Math.max(vw/ar,vz*.84);
  camera.left=-span*ar*.5;camera.right=span*ar*.5;camera.top=span*.5;camera.bottom=-span*.5;
  target.set(x,0,z);camera.position.set(x,27,z+17);camera.lookAt(target);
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
  halo.visible=false;
  for(const c of cars){
   const o=objs.get(c.id),a=poses.get(c.id),[cx,cz]=center(stage,c);
   o.visible=!c.out||Boolean(a);
   if(!o.visible)continue;
   o.position.set(a?.x??cx,0,a?.z??cz);
   o.rotation.y=a?.angle??(c.axis==='x'?Math.PI*.5:0);
   if(c.id===selected&&!a){halo.visible=true;halo.position.set(cx,.026,cz);halo.scale.set(c.axis==='x'?c.length+.14:.94,1,c.axis==='y'?c.length+.14:.94);}
  }
  renderer.render(scene,camera);
 }
 return {size,attach,ground,project,frame,focus:(n,all,mag=1)=>{focus=n;showAll=all;zoom=mag;setup();}};
}
