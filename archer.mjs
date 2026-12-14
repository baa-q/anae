import {createRunRecord,showRunRecord,bindRunHud} from './run-record.mjs?v=2';
import {duckMusic} from './arcade-bgm.mjs?v=1';
import {gameMetrics} from './arcade-analytics.mjs?v=1';
const metrics=gameMetrics('archer');
import * as T from './three.mjs';
import {fresh,play,step,paths,pads,ally,roadTower,WAVE_COUNT} from './archer-rules.mjs?v=6';
import {makeArcherAudio} from './archer-audio.mjs?v=4';
import {angle,frameTarget,frameSize,fieldZoom,followFactor} from './archer-view.mjs?v=5';
const $=id=>document.getElementById(id),game=$('game'),canvas=$('field'),vr=(x,y,z)=>new T.Vector3(x,y,z);
const runRecord=createRunRecord(),syncRun=bindRunHud(runRecord,$('run-clock'));
const view=new T.OrthographicCamera(-8,8,14,-14,.1,130);
const target=vr(0,0,-3.25),origin=vr(angle.x,angle.y,angle.z),proj=vr(0,0,0),right=vr(0,0,0),down=vr(0,0,0);
let s=fresh(),width=390,height=800,renderer=null,ctx=null,moving={x:0,z:0},zoomNow=1;
try{renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});renderer.setClearColor('#729653');renderer.outputColorSpace=T.SRGBColorSpace;}catch{ctx=canvas.getContext('2d');}
const scene=new T.Scene();
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const roadPads=pads.filter(p=>p.road);
let camFresh=true;
scene.add(new T.HemisphereLight(0xfff3d8,0x53815e,2.15));
const sun=new T.DirectionalLight(0xffe8be,2.2);sun.position.set(-7,15,5);scene.add(sun);
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.85});
const colors={grass:mat('#5aa673'),dirt:mat('#e8d4a9'),border:mat('#b8a875'),wood:mat('#9c633f'),darkwood:mat('#674a36'),sand:mat('#baa06b'),stone:mat('#c0b493'),stoneDark:mat('#827961'),roof:mat('#476f81'),redroof:mat('#638497'),blue:mat('#40679b'),deep:mat('#24344a'),blueLight:mat('#6596bc'),enemy:mat('#a83e36'),plate:mat('#776d60'),face:mat('#f6bb88'),gold:mat('#efad31'),goldLight:mat('#ffe690'),leaf:mat('#4b8650'),leafLight:mat('#76a762'),white:mat('#faf0d0')};
const sphere=new T.SphereGeometry(1,14,10),cube=new T.BoxGeometry(1,1,1),coinGeo=new T.CylinderGeometry(.16,.16,.08,20);
const bodyGeo=new T.CapsuleGeometry(.35,.46,5,12),cyl=new T.CylinderGeometry(1,1,1,12),taper=new T.CylinderGeometry(.55,1,1,13);
const shadowMat=new T.MeshBasicMaterial({color:0x273020,transparent:true,opacity:.23,depthWrite:false});
const shadowGeo=new T.CircleGeometry(1,20);shadowGeo.rotateX(-Math.PI/2);
function mesh(geo,m,p,x,y,z,a=1,b=1,c=1){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o;
}
const box=(p,m,x,y,z,a,b,c)=>mesh(cube,m,p,x,y,z,a,b,c);
const blob=(p,m,x,y,z,a,b,c)=>mesh(sphere,m,p,x,y,z,a,b,c);
const round=(p,m,x,y,z,a,b,c)=>mesh(cyl,m,p,x,y,z,a,b,c);
function shadow(p,x,z,w,d){return mesh(shadowGeo,shadowMat,p,x,.025,z,w,1,d);}
function ribbon(points,w,m,y){
 const pos=[],ind=[];
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(i-1,0)],b=points[Math.min(i+1,points.length-1)],p=points[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
  const off=w*.5*(1+.075*Math.sin(i*1.65));
  pos.push(p.x-dz/l*off,y,p.z+dx/l*off,p.x+dz/l*off,y,p.z-dx/l*off);
  if(i){const j=(i-1)*2;ind.push(j,j+2,j+1,j+1,j+2,j+3);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();
 const o=new T.Mesh(g,m);o.material.side=T.DoubleSide;scene.add(o);
}
box(scene,colors.grass,0,-.31,-7,63,.58,61);
for(const p of paths){const curves=new T.CatmullRomCurve3(p.map(([x,z])=>vr(x,0,z)));const pts=curves.getPoints(28);ribbon(pts,1.36,colors.border,.014);ribbon(pts,1.24,colors.dirt,.02);}
const CASTLE_X=4.6, CASTLE_FRONT=.27, CASTLE_BACK=7.5;
box(scene,colors.sand,0,.016,(CASTLE_FRONT+CASTLE_BACK)/2,CASTLE_X*2,.065,CASTLE_BACK-CASTLE_FRONT);
const timberWall=mat('#946248'),brickWall=mat('#a79d84'),brickLight=mat('#d5c7a3'),ironTrim=mat('#48627a'),bannerBlue=mat('#38689c');
const wallTiers=Array.from({length:3},()=>{const g=new T.Group();g.userData.dynamic=true;scene.add(g);return g;});
function wall(x,z,rot,len){
 for(let tier=0;tier<wallTiers.length;tier++){
  const g=new T.Group();wallTiers[tier].add(g);g.position.set(x,0,z);g.rotation.y=rot;
  if(tier===0){
   box(g,colors.darkwood,0,.38,0,len,.16,.18);
   const n=Math.ceil(len/.34);
   for(let i=0;i<n;i++){const x=((i+.5)/n-.5)*len,h=.62+Math.sin(i*3.1)*.055;
    round(g,timberWall,x,h*.5,0,.148,h,.148);mesh(taper,colors.sand,g,x,h+.04,0,.148,.084,.148);
   }
   continue;
  }
  const h=tier===1?.77:1.08,segments=Math.ceil(len/.61),bw=len/segments;
  box(g,colors.stoneDark,0,.12,0,len,.20,.34);
  for(let row=0;row<=tier;row++)for(let i=0;i<segments;i++){
   box(g,(row+i)%3===0?brickLight:brickWall,(i+.5)*bw-len/2,.24+(row+.5)*(h-.27)/(tier+1),0,bw-.020,(h-.27)/(tier+1)-.015,.26);
  }
  box(g,tier===1?brickLight:ironTrim,0,h-.03,0,len,.105,tier===1?.31:.36);
  if(tier===2){
   const n=Math.ceil(len/.84);
   for(let i=0;i<n;i++)box(g,brickLight,((i+.5)/n-.5)*len,h+.085,0,.29,.25,.29);
   for(let i=0;i<Math.floor(len/2.3);i++){
    const x=((i+.5)/Math.floor(len/2.3)-.5)*len;
    box(g,ironTrim,x,.44,0,.18,.86,.41);
    box(g,bannerBlue,x+.24,.6,.196,.3,.46,.04);box(g,colors.gold,x+.24,.55,.223,.12,.10,.019);
   }
  }
 }
}
const sideLen=CASTLE_BACK-CASTLE_FRONT, frontLen=CASTLE_X-1.18;
wall(-CASTLE_X,CASTLE_FRONT+sideLen/2,Math.PI/2,sideLen);wall(CASTLE_X,CASTLE_FRONT+sideLen/2,Math.PI/2,sideLen);
wall(0,CASTLE_BACK,0,CASTLE_X*2);
wall(-(CASTLE_X+1.18)/2,CASTLE_FRONT,0,frontLen);wall((CASTLE_X+1.18)/2,CASTLE_FRONT,0,frontLen);
function roof(p,x,y,z,r,h,mat){
 const g=new T.ConeGeometry(r,h,4,1);const a=mesh(g,mat,p,x,y,z);a.rotation.y=Math.PI*.25;return a;
}
function gate(){
 const g=new T.Group();scene.add(g);g.position.set(0,0,.6);shadow(g,0,.04,1.58,.78);
 for(const x of [-.96,.96]){
  box(g,colors.stoneDark,x,.16,0,.8,.28,.83);
  for(let k=0;k<5;k++){const y=.32+k*.246;box(g,k%2?colors.stone:colors.stoneDark,x,y,0,.68,.235,.68);}
  box(g,colors.stone,x,1.46,0,.83,.25,.82);roof(g,x,1.81,0,.66,.49,colors.roof);
 }
 box(g,colors.darkwood,0,.97,0,1.46,.13,.18);box(g,colors.wood,0,1.12,.03,1.46,.22,.39);
 box(g,colors.gold,0,1.09,.24,.41,.23,.06);
 return g;
}
const gateObject=gate();gateObject.userData.dynamic=true;
const gateBraces=[new T.Group(),new T.Group()];
for(const part of gateBraces)gateObject.add(part);
for(const x of [-.96,.96]){
 box(gateBraces[0],colors.darkwood,x,.82,.34,.82,.16,.12);
 box(gateBraces[0],colors.wood,x+Math.sign(x)*.18,.53,.33,.14,.99,.14);
 box(gateBraces[1],colors.plate,x,1.18,.36,.81,.17,.13);
 box(gateBraces[1],colors.plate,x,.45,.37,.81,.18,.14);
 for(const k of [-.26,.26])blob(gateBraces[1],colors.gold,x+k,.45,.435,.058,.057,.035);
}
box(gateBraces[1],colors.plate,0,1.13,.25,.82,.25,.095);

{
 const g=new T.Group();scene.add(g);g.position.set(-.78,0,6.19);shadow(g,0,.09,1.33,.98);
 box(g,colors.stone,0,.58,0,1.55,1.05,1.26);
 const a=roof(g,0,1.42,0,1.25,.87,colors.redroof);a.scale.z=.86;
 box(g,colors.darkwood,0,.32,.65,.31,.62,.08);
 for(const x of [-.48,.48])box(g,colors.goldLight,x,.72,.65,.19,.2,.065);
 box(g,colors.stoneDark,.53,1.48,-.25,.24,.7,.24);
}
let seed=61823;const rand=()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296;};
const specks=new T.InstancedMesh(new T.DodecahedronGeometry(.11,0),mat('#82b767'),316),dummy=new T.Object3D();
for(let i=0;i<316;i++){
 const x=rand()*38-19,z=rand()*39-26;
 dummy.position.set(x,-.015,z);dummy.scale.set(.75+rand()*.9,.2+rand()*.6,.55+rand());dummy.rotation.y=rand()*6.28;dummy.updateMatrix();specks.setMatrixAt(i,dummy.matrix);
}
scene.add(specks);
function pine(x,z,h){
 const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.scale.setScalar(h);
 shadow(g,.18,.09,.65,.49);round(g,colors.darkwood,0,.4,0,.10,.8,.10);
 for(let k=0;k<3;k++)mesh(taper,k===1?colors.leafLight:colors.leaf,g,0,.74+k*.40,0,.65-k*.14,.74,.65-k*.14);
}
for(const [x,z,h] of [[-9,-4,1.2],[-8,-1,.87],[-7,3,1],[-7,5,1.12],[8.4,3,1],[7,5,.95],[9,-2,1.1],[6,-11.9,.89],[-5,-11,1.08],[-7,-11,.85],[9,-10,1.2],[5,-13,.8],[-10,3,1.2],[-9,6,1],[5,7,1.05],[6,8,.67],[-11.8,-10,1.08],[-12.7,-7.6,.84],[-9,-13.9,1.1],[-7.6,-16.6,.91],[-3.8,-18.2,1.1],[3.5,-19.2,.9],[5,-17.1,1.25],[11.3,-13.9,.93],[13.7,-7.1,.9],[14.4,-9.3,1.16]])pine(x,z,h);
for(const [x,z] of [[-6.2,-3.6],[3.2,-8.8],[-2.5,-10.5],[-7,3.2],[5.6,4],[-4.8,6.1],[7.5,-9],[7,-.5]]){
 if(pads.some(p=>Math.hypot(p.x-x,p.z-z)<1.35))continue;shadow(scene,x,z,.37,.27);blob(scene,colors.stone,x,.14,z,.34,.27,.29);blob(scene,colors.stoneDark,x+.29,.09,z+.09,.18,.16,.17);}
const padViews=new Map();
const homeWords={archers:'궁수 추가',tower:'성 앞 초소',gate:'성문 내구도'};
for(const p of pads){
 const g=new T.Group();g.userData.dynamic=true;scene.add(g);g.position.set(p.x,0,p.z);
 if(!p.road)g.scale.set(1.19,1,1.12);
 box(g,colors.darkwood,0,.062,0,1.48,.13,1.33);
 const lit=new T.MeshStandardMaterial({color:p.road?'#61785b':'#778375',roughness:.7});box(g,lit,0,.134,0,1.36,.044,1.22);
 for(let i of [-1,1]){box(g,colors.sand,0,.17,i*.56,1.25,.035,.045);box(g,colors.sand,i*.62,.17,0,.045,.035,1.11);}
 const label=document.createElement('canvas');label.width=192;label.height=174;const ink=label.getContext('2d');
 const texture=new T.CanvasTexture(label);texture.colorSpace=T.SRGBColorSpace;
 const printed=new T.Mesh(new T.PlaneGeometry(1.22,1.10),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 printed.rotation.x=-Math.PI/2;printed.position.y=.181;g.add(printed);
 padViews.set(p.id,{lit,ink,label,texture,key:''});
}
const bowPts=Array.from({length:12},(_,k)=>{const t=(k/11-.5)*Math.PI;return vr(.22*Math.cos(t),.38*Math.sin(t),0);});
const bowGeo=new T.TubeGeometry(new T.CatmullRomCurve3(bowPts),12,.026,5,false);
function bow(p,x,y,z,m=colors.wood){
 mesh(bowGeo,m,p,x,y,z);box(p,colors.white,x,y,z,.012,.75,.012);
}
function person(kind,leader=false){
 const g=new T.Group(),shape=new T.Group();g.add(shape);shadow(g,0,0,.38,.29);
 const suit=kind===0?colors.blue:colors.enemy;
 const feet=[-.145,.145].map(x=>{const leg=new T.Group();leg.position.set(x,.39,0);shape.add(leg);blob(leg,colors.deep,0,-.16,.025,.10,.21,.117);blob(leg,colors.deep,0,-.30,.055,.115,.074,.153);return leg;});
 mesh(bodyGeo,suit,shape,0,.55,0,.86,.58,.79);
 blob(shape,suit,0,1.03,0,.30,.293,.26);
 blob(shape,colors.face,0,.98,.124,.222,.176,.17);
 for(const x of [-.075,.075])blob(shape,colors.deep,x,.993,.274,.019,.025,.018);
 blob(shape,kind===0?colors.blueLight:colors.plate,0,1.15,-.014,.29,.165,.257);
 const arm1=blob(shape,suit,-.30,.54,0,.11,.24,.15),arm2=blob(shape,suit,.29,.59,.085,.11,.24,.14);
 if(!kind)bow(shape,.34,.63,.29);else if(kind>1){const sh=blob(shape,colors.plate,.32,.67,.21,.18,.31,.08);sh.rotation.z=-.12;}
 if(leader){
  const cape=box(shape,colors.blueLight,0,.59,-.212,.55,.65,.11);cape.rotation.x=.16;
  round(shape,colors.gold,0,1.278,0,.23,.10,.23);
  for(let k=0;k<5;k++){const a=k*6.283/5;mesh(taper,colors.gold,shape,Math.cos(a)*.197,1.34,Math.sin(a)*.197,.047,.14,.047);}
 }
 g.userData={shape,feet,arm1,arm2};return g;
}
// Flatten repeated scenery to instanced draws; this keeps the mobile GPU free for moving characters.
function batchScenery(root=scene){
 const groups=new Map(),pool=new Set([sphere,cube,cyl,taper,shadowGeo]);
 scene.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!pool.has(o.geometry))return;
  for(let n=o;n&&n!==root;n=n.parent)if(n.userData.dynamic)return;
  const key=o.geometry.id+':'+o.material.id;
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
 });
 for(const list of groups.values()){
  if(list.length<3)continue;
  const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);m.frustumCulled=false;
  const inverse=root.matrixWorld.clone().invert();
  list.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld.clone().premultiply(inverse));o.removeFromParent();});
  root.add(m);m.instanceMatrix.needsUpdate=true;
 }
}
batchScenery();wallTiers.forEach(g=>batchScenery(g));
const HERO_SCALE=.85;const hero=person(0,true);hero.scale.setScalar(HERO_SCALE);scene.add(hero);
const mobs=new Map(),hauls=new Map(),shots=new Map(),marks=new Map();const posts=[];
const roadPosts=new Map();
const greenRoof=mat('#416c62'),oakRail=mat('#b27a4c'),bands=mat('#d0ad69');
function tower(){
 const g=new T.Group(),top=new T.Group(),archer=person(0),versions=[];
 archer.scale.setScalar(.77);g.add(archer);
 const floor=[1.18,1.65,2.08];
 for(let i=0;i<3;i++){
  const h=floor[i],grade=new T.Group();g.add(grade);versions.push(grade);
  // The plinth replaces flat decals: no ground-facing shadow mesh competes
  // with the road surface while the orthographic camera moves.
  const pw=1.29+.16*i,pd=1.18+.15*i;
  box(grade,colors.stoneDark,0,.066,0,pw,.116,pd);
  box(grade,i?colors.stone:colors.sand,0,.155,0,pw-.12,.079,pd-.12);
  for(const x of [-.43,.43])for(const z of [-.39,.39]){
   box(grade,i===2?colors.stone:colors.wood,x,h*.5,z,.16+.03*i,h,.16+.03*i);
   if(i)box(grade,i===1?bands:ironTrim,x,.33,z,.22,.22,.22);
  }
  for(const x of [-.42,.42]){const a=box(grade,colors.darkwood,x,h*.45,0,.105,h*.83,.095);a.rotation.x=.54;}
  box(grade,i===2?colors.stoneDark:oakRail,0,h,0,1.17+.11*i,.19,1.05+.10*i);
  box(grade,i===2?ironTrim:colors.darkwood,0,h+.17,-.47,1.22,.25,.11);
  if(i>0){
   for(const x of [-.57,.57])box(grade,i===1?oakRail:brickLight,x,h+.19,0,.11,.34,1.12);
   box(grade,bannerBlue,.46,h-.11,.58,.31,.42,.04);box(grade,colors.gold,.46,h-.09,.61,.16,.11,.015);
  }
  if(i===2){
   for(const x of [-.56,.56])for(const z of [-.48,.48])box(grade,colors.darkwood,x,h+.72,z,.10,1.28,.10);
   roof(grade,0,h+1.42,0,1.08,.72,greenRoof);
   box(grade,bands,0,h+1.09,0,1.57,.10,1.53);
   round(grade,colors.gold,0,h+1.80,0,.085,.14,.085);
  }
 }
 g.add(top);round(top,colors.darkwood,.56,0,-.39,.030,.74,.030);
 const pennant=box(top,bands,.43,.23,-.39,.26,.15,.04);
 g.userData={...g.userData,cher:archer,grades:versions,pole:top,pennant,floor,grade:-1};return g;
}
function towerGrade(g,grade){
 const u=g.userData,idx=Math.max(0,Math.min(2,grade-1));if(u.grade===idx)return;
 u.grade=idx;u.grades.forEach((m,i)=>m.visible===idx);u.cher.position.y=u.floor[idx]+.12;
 u.pole.visible=idx===1;u.pole.position.y=u.floor[idx]+.6;
}
for(let i=0;i<3;i++){const a=person(0);scene.add(a);posts.push(a);}
for(let i=0;i<2;i++){const a=tower();scene.add(a);posts.push(a);}
for(const p of roadPads){const g=tower(true);scene.add(g);roadPosts.set(p.id,g);}
function animatePerson(g,phase,walking){
 const {feet,shape}=g.userData;const kick=walking?.51:0;
 feet[0].rotation.x=Math.sin(phase)*kick;feet[1].rotation.x=-feet[0].rotation.x;
 shape.position.y=walking?Math.abs(Math.sin(phase))*.044:0;
}
const ringGeo=new T.TorusGeometry(.31,.035,6,20);
function sync(list,pool,create,update){
 for(const a of list){if(!pool.has(a.id)){const n=create(a);scene.add(n);pool.set(a.id,n);}const n=pool.get(a.id);n.userData.active=true;update(n,a);}
 for(const [id,n] of pool){if(!n.userData.active){scene.remove(n);if(pool===marks)n.material.dispose();pool.delete(id);}else n.userData.active=false;}
}
function project(x,y,z){proj.set(x,y,z).project(view);return [(proj.x*.5+.5)*width,(-proj.y*.5+.5)*height];}
function resize(){
 ({width,height}=game.getBoundingClientRect());const ratio=width/height;
 const dims=frameSize(width,height);
 view.left=-dims.w/2;view.right=-view.left;view.top=dims.h/2;view.bottom=-view.top;
 view.updateProjectionMatrix();if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.48,Math.max(1,Math.sqrt(1300000/(width*height)))));renderer.setSize(width,height,false);}
 else if(ctx){canvas.width=width;canvas.height=height;}
}
new ResizeObserver(resize).observe(game);resize();
function poseCamera(dt=1){
 const p=frameTarget(s.hero),baseFocus=Math.max(0,1-Math.abs(s.hero.x)/5)*Math.min(1,Math.max(0,(s.hero.z+3)/3));p.x-=.43*baseFocus;p.z+=.52*baseFocus;
 const f=camFresh||reducedMotion?1:followFactor(dt);
 const zoom=fieldZoom(s.hero);zoomNow+=(zoom-zoomNow)*f;
 if(Math.abs(view.zoom-zoomNow)>.002){view.zoom=zoomNow;view.updateProjectionMatrix();}
 target.x+=(p.x-target.x)*f;target.z+=(p.z-target.z)*f;camFresh=false;
 view.position.copy(target).add(origin);view.lookAt(target);view.updateMatrixWorld(true);
 right.setFromMatrixColumn(view.matrixWorld,0);right.y=0;right.normalize();
 down.setFromMatrixColumn(view.matrixWorld,1).negate();down.y=0;down.normalize();
}
function paint3d(t){
 const h=s.hero;hero.position.set(h.x,0,h.z);hero.rotation.y=h.angle;
 hero.userData.shape.visible=reducedMotion||h.hurt<=0||Math.floor(h.hurt*14)%2===0;
 animatePerson(hero,t*15,Math.hypot(moving.x,moving.z)>.08);
 const draw=Math.max(0,(h.cd-.20)/.17);hero.userData.arm2.rotation.x=-draw*.74;hero.userData.arm2.position.z=.085+draw*.095;
 for(let i=0;i<3;i++){
  const a=posts[i];a.visible=i<s.level.archers;if(!a.visible)continue;
  const p=ally(s,i),age=(s.elapsed??0)-(s.paidAt.archers??-10);
  const progress=i===s.level.archers-1&&!reducedMotion?Math.min(1,Math.max(0,age/.68)):1;
  const x=Math.sign(p.x)*1.12+(p.x-Math.sign(p.x)*1.12)*progress,z=2.03+(p.z-2.03)*progress;
  a.position.set(x,0,z);a.rotation.y=Math.PI+Math.sin(t*1.8+i)*.25;animatePerson(a,t*17,progress<1);
 }
 for(let i=0;i<2;i++){
  const a=posts[3+i];a.visible=i<s.level.tower;if(!a.visible)continue;
  const p=ally(s,s.level.archers+i),age=(s.elapsed??0)-(s.paidAt.tower??-10);
  const grow=i===s.level.tower-1&&!reducedMotion?Math.min(1,Math.max(0,age/.56)):1;
  a.position.set(p.x,-.72*(1-grow)**2,p.z);a.rotation.y=Math.PI;towerGrade(a,s.level.tower===2?3:1);
 }
 for(let i=0;i<gateBraces.length;i++)gateBraces[i].visible=s.level.gate>i;
 wallTiers.forEach((g,i)=>{g.visible=i===s.level.gate;});
 for(const p of roadPads){
  const t0=roadTower(s,p.id),g=roadPosts.get(p.id);g.visible=!!t0;
  if(!t0)continue;
  const buildAge=(s.elapsed??s.time??0)-(s.paidAt[p.id]??-10);
  const newBuild=buildAge>=0&&buildAge<.46;
  g.position.set(t0.x,newBuild&&!reducedMotion?-.28*(1-buildAge/.46):0,t0.z);
  towerGrade(g,t0.grade);
  const shoot=s.shots.find(a=>a.source==='road'&&(a.towerId===p.id||(!a.towerId&&Math.hypot(a.fromX-t0.x,a.fromZ-t0.z)<.22)));
  const u=g.userData.cher;
  if(shoot)u.rotation.y=Math.atan2(shoot.to.x-t0.x,shoot.to.z-t0.z);
  if(!reducedMotion)g.userData.pennant.rotation.y=.15*Math.sin(t*9+t0.x);
 }
 gateObject.rotation.z=s.lossReason==='gate'?.16:0;
 sync(s.foes,mobs,a=>{const g=person(a.kind+1);g.scale.setScalar([.80,1.12,1.68][a.kind]);return g;},(g,a)=>{
  g.position.set(a.x,0,a.z);g.rotation.y=a.angle+(a.hit>0?Math.sin(a.hit*70)*.15:0);animatePerson(g,t*13+a.id,true);
  g.userData.shape.scale.setScalar(a.hit>0?.94:1);
 });
 sync(s.coins,hauls,()=>{const g=new T.Group();mesh(coinGeo,colors.gold,g,0,0,0);round(g,colors.goldLight,0,.044,0,.106,.012,.106);return g;},(g,a)=>{
  g.position.set(a.x,a.flying?.15+.56*Math.min(1,a.air/.19)+a.y:.15+Math.sin(t*5+a.id)*.036+(a.age<.25?Math.sin(a.age/.25*Math.PI)*.31:0),a.z);g.rotation.y=t*(a.flying?9:1.9)+a.id;g.rotation.x=a.flying?Math.sin(t*10+a.id)*.87:0;
 });
 sync(s.shots,shots,()=>{const g=new T.Group();box(g,colors.wood,0,.0,0,.05,.045,.39);box(g,colors.goldLight,0,0,.18,.09,.065,.1);return g;},(g,a)=>{
  const u=Math.min(1,a.age/a.life),x=a.fromX+(a.to.x-a.fromX)*u,z=a.fromZ+(a.to.z-a.fromZ)*u,hi=a.source==='tower'||a.source==='road'?2.13:1.03;
  const spread=(a.spread??0)*2.05*Math.sin(u*Math.PI);
  const heading=Math.atan2(a.to.x-a.fromX,a.to.z-a.fromZ);
  g.position.set(x+Math.cos(heading)*spread,hi+((a.to.kind===2?1.13:.6)-hi)*u+Math.sin(u*Math.PI)*(.38+(a.burstIndex??0)*.095),z-Math.sin(heading)*spread);g.rotation.y=heading;
 });
 sync(s.fx,marks,a=>{const m=new T.MeshBasicMaterial({color:{buy:0xffdf67,hit:0xffc785,coin:0xffe48a,damage:0xe0704e,heroHit:0xff5b42}[a.type],transparent:true,depthWrite:false});const g=new T.Mesh(ringGeo,m);g.rotation.x=-Math.PI/2;return g;},(g,a)=>{
  g.position.set(a.x,a.type==='hit'?.49:.10,a.z);g.scale.setScalar(.58+a.age*3.4);g.material.opacity=Math.max(0,.95-a.age*1.7);
 });
 renderer.render(scene,view);
}
function paint2d(){
 if(!ctx)return;
 ctx.fillStyle='#79a960';ctx.fillRect(0,0,width,height);
 function line(points,w,color){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
 function spot(x,z,r,col,y=0,ratio=.72){const [X,Y]=project(x,y,z);ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(X,Y,r,r*ratio,0,0,6.284);ctx.fill();}
 const scale=width*view.zoom/(view.right-view.left);
 for(const p of paths){const pts=p.map(([x,z])=>project(x,0,z));line(pts,scale*1.29,'#b7a669');line(pts,scale*1.14,'#eed9a0');}
 const yard=[[-CASTLE_X,CASTLE_FRONT],[-CASTLE_X,CASTLE_BACK],[CASTLE_X,CASTLE_BACK],[CASTLE_X,CASTLE_FRONT]].map(([x,z])=>project(x,0,z));ctx.fillStyle='#cfb681';ctx.beginPath();yard.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();line([...yard,yard[0]],scale*[.26,.39,.55][s.level.gate],['#774d3b','#93866f','#52667a'][s.level.gate]);
 for(let i=0;i<40;i++){const x=Math.sin(i*31.94)*9,z=Math.cos(i*27.23)*14-4;spot(x,z,.13*scale,'#8ab769');}
 for(const x of [-.93,.93]){spot(x,.6,.44*scale,'#b6ad8a',.52);spot(x,.6,.45*scale,'#57798a',1.32);}
 for(const p of roadPads){const a=roadTower(s,p.id);if(!a)continue;
  const corners=[[-.45,-.4],[.45,-.4],[.45,.4],[-.45,.4]].map(([x,z])=>[x+a.x,z+a.z]);
  const foot=corners.map(([x,z])=>project(x,.06,z)),cap=corners.map(([x,z])=>project(x,1.42,z));
  for(const i of [0,1,2,3])line([foot[i],cap[i]],.11*scale,'#815e42');
  ctx.fillStyle=a.grade>1?'#788c78':'#bd8d5c';ctx.beginPath();cap.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  spot(a.x,a.z,.23*scale,'#457394',1.78);spot(a.x,a.z,.14*scale,'#f3bf8b',2.02);
 }
 for(const p of pads){const [x,y]=project(p.x,.10,p.z),w=scale*(p.road?1.27:1.58),pic=padViews.get(p.id).label;ctx.fillStyle='#495748';ctx.beginPath();ctx.ellipse(x,y,w*.65,w*.47,0,0,6.284);ctx.fill();ctx.drawImage(pic,x-w/2,y-w*.38,w,w*.76);}
 for(const a of s.coins)spot(a.x,a.z,.16*scale,'#ffe05a',a.flying?.15+.56*Math.min(1,a.air/.19)+a.y:.12);
 const people=[...s.foes.map(a=>({...a,col:'#ab453f'})),...Array.from({length:s.level.archers+s.level.tower},(_,i)=>({...ally(s,i),col:'#5079a6'})),{...s.hero,col:'#2c4e86',hero:true}];
 people.sort((a,b)=>a.z-b.z);
 for(const a of people){const r=scale*(a.kind===2?.39:.26)*(a.hero?HERO_SCALE:1);spot(a.x,a.z,r,'#476541');spot(a.x,a.z,r,a.col,.45);spot(a.x,a.z,r*.78,'#f3b18c',.88);spot(a.x,a.z,r*.74,a.hero?'#f6d061':a.col,1.025);}
 for(const a of s.shots){const u=Math.min(1,a.age/a.life),x=a.fromX+(a.to.x-a.fromX)*u,z=a.fromZ+(a.to.z-a.fromZ)*u;line([project(x,.75,z),project(x+.14,.74,z+.14)],2,'#ffe5a2');}
}
function paintPadIcon(ink,kind){
 ink.save();ink.translate(96,54);ink.lineJoin='round';ink.lineCap='round';
 const gold=ink.createLinearGradient(0,-46,0,54);gold.addColorStop(0,'#fff5ba');gold.addColorStop(.56,'#e8bb70');gold.addColorStop(1,'#aa6a35');
 ink.strokeStyle='#273023';ink.lineWidth=8;ink.fillStyle=gold;
 function silhouette(points){ink.beginPath();points.forEach(([x,y],i)=>i?ink.lineTo(x,y):ink.moveTo(x,y));ink.closePath();ink.stroke();ink.fill();}
 if(kind==='gate'){
  silhouette([[-31,-29],[0,-40],[31,-29],[26,10],[13,31],[0,41],[-13,31],[-26,10]]);
  ink.fillStyle='#477280';ink.beginPath();ink.moveTo(0,-27);ink.lineTo(19,-21);ink.lineTo(16,10);ink.lineTo(0,26);ink.lineTo(-16,10);ink.lineTo(-19,-21);ink.closePath();ink.fill();
  ink.fillStyle='#eaca7a';ink.fillRect(-4,-16,8,29);ink.fillRect(-11,-8,22,7);
 }else if(kind==='tower'){
  silhouette([[-35,-34],[-21,-34],[-21,-23],[-8,-23],[-8,-34],[8,-34],[8,-23],[21,-23],[21,-34],[35,-34],[35,-10],[23,-4],[24,35],[-24,35],[-23,-4],[-35,-10]]);
  ink.fillStyle='#433d28';ink.beginPath();ink.rect(-5,-7,10,21);ink.fill();ink.fillRect(-24,25,48,4);
 }else{
  ink.beginPath();ink.moveTo(-21,-37);ink.quadraticCurveTo(56,-1,-21,39);ink.stroke();ink.strokeStyle=gold;ink.lineWidth=10;ink.stroke();
  ink.strokeStyle='#f5daa0';ink.lineWidth=3;ink.beginPath();ink.moveTo(-20,-32);ink.lineTo(-20,34);ink.stroke();
  silhouette([[-41,-6],[22,-6],[22,-16],[44,0],[22,16],[22,6],[-41,6]]);
 }
 ink.restore();
}
let uiKey='';
function paint(t,dt){
 poseCamera(dt);
 if(renderer)paint3d(t);else paint2d();
 for(const p of pads){
  const pad=padViews.get(p.id),{lit,ink,texture}=pad,rank=s.level[p.id]||0,cost=p.cost[rank],ok=cost!=null&&s.wallet>=cost;
  const key=[cost,rank,ok].join('/');
  if(pad.key!==key&&ink){
   pad.key=key;lit.color.set(ok?'#8b864b':p.road?'#526c4d':p.id==='gate'?'#665743':p.id==='tower'?'#525e73':'#496a59');
   ink.clearRect(0,0,192,174);paintPadIcon(ink,p.road?'tower':p.id);
   ink.textAlign='center';ink.lineJoin='round';ink.strokeStyle='#18261f';ink.lineWidth=5;
   const price=cost==null?'✓':String(cost);
   ink.font='950 60px system-ui';ink.fillStyle='#fff0b5';ink.strokeText(price,96,151,170);ink.fillText(price,96,151,170);
   texture.needsUpdate=true;
  }
 }
 const stage=s.wave?(s.hold>0?s.wave+' / '+WAVE_COUNT+' 준비':s.wave+' / '+WAVE_COUNT+' 공격'):'준비';
 const nearest=pads.find(p=>Math.hypot(s.hero.x-p.x,s.hero.z-p.z)<1.28);
 const rank=nearest?s.level[nearest.id]:0;
 const cue=nearest?(nearest.road?'화살 '+Math.min(rank+1,3)+'발':{archers:'궁수 +1명',tower:'아군 초소 +1개',gate:'최대 내구도 +5 · 수리 +10'}[nearest.id]):'';
 const tip=nearest?(nearest.cost[rank]==null?nearest.label+' · 강화 완료'+(nearest.road?' · '+cue:''):(homeWords[nearest.id]??nearest.label)+' · '+cue+' · '+nearest.cost[rank]+'코인'):
  s.elapsed<7?'드래그로 이동하면 궁수가 알아서 쏴요.':s.wave>=3?'세 길에서 겹쳐 와요. 먼 길목에도 초소를 세워요.':'코인을 주워 길목이나 성 앞 발판에 써요.';
 if($('tip').textContent!==tip)$('tip').textContent=tip;
 const k=[stage,s.wallet,s.life,s.maxLife,s.hero.hp].join('/');
 if(k!==uiKey){uiKey=k;$('wave').textContent=stage;$('wallet').textContent=s.wallet;$('hp').textContent=s.life;$('life').max=s.maxLife;$('life').value=s.life;const hud=$('hero-life');hud.dataset.hp=s.hero.hp;hud.setAttribute('aria-label',`내 체력 ${s.hero.hp} / ${s.hero.maxHp}`);}
}
function cover(status){
 const c=$('cover');
 if(status==='playing'){c.hidden=true;return;}
 c.hidden=false;
 if(status==='ready')return;
 $('cover-note').textContent=status==='won'?'DEFENDED':'GAME OVER';
 $('cover-title').textContent=status==='won'?'방어 성공!':s.lossReason==='hero'?'궁수가 쓰러졌어요':'성문이 무너졌어요';
 const pathName=['왼쪽','가운데','오른쪽'][s.lossReason==='hero'?s.lastHitLane:s.lastGateLane];
 const recap=status==='won'?'7차 모두 방어':(s.wave||1)+'차 '+(pathName?pathName+' 길 · ':'')+(s.lossReason==='hero'?'궁수 체력 소진':'성문 내구도 소진');
 $('cover-copy').textContent=`${recap} · 막은 적 ${s.total}명`;
 if(status==='won')showRunRecord($('run-record'),{kind:'time',record:runRecord,summary:'7차 방어 완료'});
 else $('run-record').hidden=true;
 $('go').textContent='다시 하기';$('exit').hidden=false;
 $('go').focus({preventScroll:true});
}
const sfx=makeArcherAudio();
function playEffect(kind){if(!sfx.muted)duckMusic();sfx.play(kind);}
function unlock(){sfx.unlock();}
$('sound').onclick=()=>{
 const muted=sfx.mute(!sfx.muted);$('sound').textContent=muted?'🔇':'🔊';$('sound').setAttribute('aria-pressed',String(!muted));$('sound').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');if(!muted)playEffect('coin');
};
let descriptions={},toastUntil=0;
function checkUpgrades(){
 for(const p of pads){
  const rank=s.level[p.id]??0,prev=descriptions[p.id]??0;
  if(rank>prev){
   const what=p.road?p.label+' 초소 · 화살 '+rank+'발':{archers:'궁수 한 명 합류!',tower:'성 앞에 새 초소 설치!',gate:'성문 보강 · 최대 내구도 +5'}[p.id];
   $('upgrade-toast').textContent=what;$('upgrade-toast').hidden=false;toastUntil=s.elapsed+1.65;
  }
  descriptions[p.id]=rank;
 }
 if(s.elapsed>=toastUntil)$('upgrade-toast').hidden=true;
}
const keys=new Set(),vector={x:0,z:0};let touch=null;
const keyMap={ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]};
function input(){
 let x=touch?.dx??0,z=touch?.dy??0;
 for(const k of keys){x+=keyMap[k][0];z+=keyMap[k][1];}
 vector.x=right.x*x+down.x*z;vector.z=right.z*x+down.z*z;
 return vector;
}
window.addEventListener('keydown',e=>{if(s.status==='playing'&&keyMap[e.key]){unlock();trackArcher();keys.add(e.key);e.preventDefault();}});
window.addEventListener('keyup',e=>keys.delete(e.key));
game.addEventListener('pointerdown',unlock,{capture:true,passive:true});
canvas.addEventListener('pointerdown',e=>{
 if(s.status!=='playing'||e.button!==0||touch)return;
 unlock();trackArcher();const x=e.clientX,y=e.clientY;touch={id:e.pointerId,x,y,dx:0,dy:0};
 $('stick').style.left=x+'px';$('stick').style.top=y+'px';$('stick').hidden=false;
 canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(touch?.id!==e.pointerId)return;
 const x=e.clientX-touch.x,y=e.clientY-touch.y,n=Math.max(27,Math.hypot(x,y));touch.dx=x/n;touch.dy=y/n;
 $('stick').firstElementChild.style.transform=`translate(${touch.dx*17}px,${touch.dy*17}px)`;
});
function release(){touch=null;keys.clear();$('stick').hidden=true;$('stick').firstElementChild.style.transform='';}
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(touch?.id===e.pointerId)release();});
window.addEventListener('blur',release);
document.addEventListener('visibilitychange',release);
$('go').onclick=()=>{unlock();metrics.replay();trackWave=0;s=fresh();camFresh=true;seen=0;shotSeen=0;waveSeen=0;descriptions={};toastUntil=0;release();startRound();};
let last=0,anim=0,seen=0,shotSeen=0,waveSeen=0,trackWave=0;
function trackArcher(){
 const wave=s.wave||1;if(trackWave!==0)return;
 trackWave=wave;metrics.attempt(wave);
}
function frame(now){
 const dt=last?Math.min(.048,(now-last)/1000):0;last=now;
 if(!document.hidden){
  anim+=dt;const before=s.status,d=input();moving={...d};step(s,dt,d);
  for(const e of s.fx)if(e.id>seen){seen=e.id;playEffect(e.type==='heroHit'?'hero-damage':e.type);}
  for(const e of s.shots)if(e.id>shotSeen){shotSeen=e.id;if(!e.burstIndex)playEffect('bow');}
  if(s.wave>waveSeen&&s.hold===0){waveSeen=s.wave;if(waveSeen>3)playEffect('wave');}
  if(trackWave&&s.wave>trackWave){
   metrics.clear(trackWave);trackWave=s.wave;metrics.attempt(trackWave);
  }
  if(trackWave&&before!==s.status&&s.status==='won'){metrics.clear(trackWave);metrics.finish();}
  if(trackWave&&before!==s.status&&s.status==='lost'){metrics.fail(trackWave,s.lossReason);metrics.gameFail(s.lossReason);}
  if(before!==s.status&&(s.status==='won'||s.status==='lost')){runRecord.finish();syncRun();}
  checkUpgrades();
  if(before!==s.status){release();cover(s.status);}
  paint(anim,dt);
 }
 requestAnimationFrame(frame);
}
function startRound(){runRecord.reset();runRecord.start();syncRun();play(s);cover('playing');}
startRound();poseCamera();paint(0);requestAnimationFrame(frame);
