import * as T from './three.mjs';
import {fresh,play,step,paths,pads,ally,roadTower,WAVE_COUNT} from './archer-rules.mjs?v=3';
import {makeArcherAudio} from './archer-audio.mjs?v=3';
import {angle,frameTarget,frameSize,followFactor} from './archer-view.mjs?v=2';
const $=id=>document.getElementById(id),game=$('game'),canvas=$('field'),vr=(x,y,z)=>new T.Vector3(x,y,z);
const view=new T.OrthographicCamera(-8,8,14,-14,.1,130);
const target=vr(0,0,-3.25),origin=vr(angle.x,angle.y,angle.z),proj=vr(0,0,0),right=vr(0,0,0),down=vr(0,0,0);
let s=fresh(),width=390,height=800,renderer=null,ctx=null,moving={x:0,z:0};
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
box(scene,colors.grass,0,-.31,-4,50,.58,54);
for(const p of paths){const curves=new T.CatmullRomCurve3(p.map(([x,z])=>vr(x,0,z)));const pts=curves.getPoints(28);ribbon(pts,1.36,colors.border,.014);ribbon(pts,1.24,colors.dirt,.02);}
box(scene,colors.sand,0,.016,3.25,7.1,.065,5.65);
function fence(x,z,rot,len){
 const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=rot;
 box(g,colors.darkwood,0,.49,0,len,.18,.16);
 for(let i=0;i<=Math.floor(len/.37);i++){
  const x=(i*.37)-len*.5,h=.81+Math.sin(i*3.1)*.07;
  round(g,colors.wood,x,h*.5,0,.15,h,.15);mesh(taper,colors.sand,g,x,h+.08,0,.149,.16,.149);
 }
}
fence(-3.6,3.1,Math.PI/2,5.85);fence(3.6,3.1,Math.PI/2,5.85);fence(0,6,0,7.15);
fence(-2.36,.27,0,2.38);fence(2.36,.27,0,2.38);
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
 const g=new T.Group();scene.add(g);g.position.set(0,0,3.33);shadow(g,0,.09,1.33,.98);
 box(g,colors.stone,0,.58,0,1.55,1.05,1.26);
 const a=roof(g,0,1.42,0,1.25,.87,colors.redroof);a.scale.z=.86;
 box(g,colors.darkwood,0,.32,.65,.31,.62,.08);
 for(const x of [-.48,.48])box(g,colors.goldLight,x,.72,.65,.19,.2,.065);
 box(g,colors.stoneDark,.53,1.48,-.25,.24,.7,.24);
}
let seed=61823;const rand=()=>{seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296;};
const specks=new T.InstancedMesh(new T.DodecahedronGeometry(.11,0),mat('#82b767'),245),dummy=new T.Object3D();
for(let i=0;i<245;i++){
 const x=rand()*31-15.5,z=rand()*31-18;
 dummy.position.set(x,-.015,z);dummy.scale.set(.75+rand()*.9,.2+rand()*.6,.55+rand());dummy.rotation.y=rand()*6.28;dummy.updateMatrix();specks.setMatrixAt(i,dummy.matrix);
}
scene.add(specks);
function pine(x,z,h){
 const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.scale.setScalar(h);
 shadow(g,.18,.09,.65,.49);round(g,colors.darkwood,0,.4,0,.10,.8,.10);
 for(let k=0;k<3;k++)mesh(taper,k===1?colors.leafLight:colors.leaf,g,0,.74+k*.40,0,.65-k*.14,.74,.65-k*.14);
}
for(const [x,z,h] of [[-9,-4,1.2],[-8,-1,.87],[-7,3,1],[-7,5,1.12],[8.4,3,1],[7,5,.95],[9,-2,1.1],[6,-11.9,.89],[-5,-11,1.08],[-7,-11,.85],[9,-10,1.2],[5,-13,.8],[-10,3,1.2],[-9,6,1],[5,7,1.05],[6,8,.67]])pine(x,z,h);
for(const [x,z] of [[-6.2,-3.6],[5.1,-4],[3.2,-8.8],[-2.5,-10.5],[-7,3.2],[5.6,4],[-4.8,6.1],[7.5,-9],[7,-.5]]){shadow(scene,x,z,.37,.27);blob(scene,colors.stone,x,.14,z,.34,.27,.29);blob(scene,colors.stoneDark,x+.29,.09,z+.09,.18,.16,.17);}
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
 const d=document.createElement('span');d.className='landmark'+(p.road?'':' home-pad-label');d.hidden=!!renderer;$('markers').append(d);padViews.set(p.id,{d,lit,ink,texture,key:''});
}
function bow(p,x,y,z,m=colors.wood){
 const pts=[];for(let k=0;k<12;k++){const t=(k/11-.5)*Math.PI;pts.push(vr(x+.22*Math.cos(t),y+.38*Math.sin(t),z));}
 const m2=new T.TubeGeometry(new T.CatmullRomCurve3(pts),12,.026,5,false);mesh(m2,m,p,0,0,0);box(p,colors.white,x,y,z,.012,.75,.012);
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
function batchScenery(){
 const groups=new Map(),pool=new Set([sphere,cube,cyl,taper,shadowGeo]);
 scene.updateMatrixWorld(true);
 scene.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!pool.has(o.geometry))return;
  for(let n=o;n&&n!==scene;n=n.parent)if(n.userData.dynamic)return;
  const key=o.geometry.id+':'+o.material.id;
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
 });
 for(const list of groups.values()){
  if(list.length<3)continue;
  const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);m.frustumCulled=false;
  list.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld);o.removeFromParent();});
  scene.add(m);m.instanceMatrix.needsUpdate=true;
 }
}
batchScenery();
const hero=person(0,true);scene.add(hero);
const mobs=new Map(),hauls=new Map(),shots=new Map(),marks=new Map();const posts=[];
const roadPosts=new Map();
const greenRoof=mat('#416c62'),ochreRoof=mat('#946745'),bands=mat('#d0ad69');
function tower(road=false){
 const g=new T.Group(),top=new T.Group();
 const archer=person(0);archer.position.y=1.55;archer.scale.setScalar(.82);g.add(archer);shadow(g,0,0,.72,.57);
 if(road)box(g,colors.stoneDark,0,.087,0,1.32,.17,1.16);
 for(const x of [-.42,.42])for(const z of [-.39,.39]){
  box(g,colors.wood,x,.72,z,.15,1.44,.15);
  if(road)box(g,bands,x,.23,z,.171,.12,.17);
 }
 for(const i of [-1,1]){const a=box(g,colors.darkwood,i*.41,.68,0,.12,1.12,.08);a.rotation.x=.64;}
 box(g,colors.wood,0,1.43,0,1.19,.19,1.05);box(g,colors.darkwood,0,1.61,-.45,1.15,.24,.12);
 g.add(top);g.userData.cher=archer;g.userData.grades=[];
 if(road){
  round(g,colors.darkwood,.52,1.81,-.42,.038,.79,.038);
  const pennant=box(g,bands,.38,2.14,-.42,.27,.15,.034);
  const braces=new T.Group();g.add(braces);
  for(const x of [-.51,.51])box(braces,colors.stone,x,.26,.06,.24,.39,1.03);
  for(const z of [-.46,.46])box(braces,colors.stoneDark,0,.2,z,1.13,.29,.21);
  const crenels=new T.Group();g.add(crenels);
  for(const x of [-.51,.51]){box(crenels,greenRoof,x,1.64,0,.11,.22,1);box(crenels,greenRoof,x,1.78,-.27,.17,.17,.19);box(crenels,greenRoof,x,1.78,.3,.17,.17,.19);}
  box(crenels,ochreRoof,.16,2.23,-.42,.36,.17,.035);
  g.userData.grades=[braces,crenels];g.userData.pennant=pennant;
 }
 return g;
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
 const p=frameTarget(s.hero),f=camFresh||reducedMotion?1:followFactor(dt);
 target.x+=(p.x-target.x)*f;target.z+=(p.z-target.z)*f;camFresh=false;
 view.position.copy(target).add(origin);view.lookAt(target);view.updateMatrixWorld(true);
 right.setFromMatrixColumn(view.matrixWorld,0);right.y=0;right.normalize();
 down.setFromMatrixColumn(view.matrixWorld,1).negate();down.y=0;down.normalize();
}
function paint3d(t){
 const h=s.hero;hero.position.set(h.x,0,h.z);hero.rotation.y=h.angle;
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
  a.position.set(p.x,-.72*(1-grow)**2,p.z);a.rotation.y=Math.PI;
 }
 for(let i=0;i<gateBraces.length;i++)gateBraces[i].visible=s.level.gate>i;
 for(const p of roadPads){
  const t0=roadTower(s,p.id),g=roadPosts.get(p.id);g.visible=!!t0;
  if(!t0)continue;
  const buildAge=(s.elapsed??s.time??0)-(s.paidAt[p.id]??-10);
  const newBuild=buildAge>=0&&buildAge<.46;
  g.position.set(t0.x,newBuild&&!reducedMotion?-.28*(1-buildAge/.46):0,t0.z);
  g.userData.grades.forEach((mesh,i)=>mesh.visible=t0.grade>=i+2);
  const shoot=s.shots.find(a=>a.source==='road'&&(a.towerId===p.id||(!a.towerId&&Math.hypot(a.fromX-t0.x,a.fromZ-t0.z)<.22)));
  const u=g.userData.cher;
  if(shoot)u.rotation.y=Math.atan2(shoot.to.x-t0.x,shoot.to.z-t0.z);
  if(!reducedMotion)g.userData.pennant.rotation.y=.15*Math.sin(t*9+t0.x);
 }
 gateObject.rotation.z=s.status==='lost'?.16:0;
 sync(s.foes,mobs,a=>{const g=person(a.kind+1);g.scale.setScalar([.80,1.12,1.68][a.kind]);return g;},(g,a)=>{
  g.position.set(a.x,0,a.z);g.rotation.y=a.angle+(a.hit>0?Math.sin(a.hit*70)*.15:0);animatePerson(g,t*13+a.id,true);
  g.userData.shape.scale.setScalar(a.hit>0?.94:1);
 });
 sync(s.coins,hauls,()=>{const g=new T.Group();mesh(coinGeo,colors.gold,g,0,0,0);round(g,colors.goldLight,0,.044,0,.106,.012,.106);return g;},(g,a)=>{
  g.position.set(a.x,.15+Math.sin(t*5+a.id)*.036+(a.age<.25?Math.sin(a.age/.25*Math.PI)*.31:0),a.z);g.rotation.y=t*1.9+a.id;
 });
 sync(s.shots,shots,()=>{const g=new T.Group();box(g,colors.wood,0,.0,0,.05,.045,.39);box(g,colors.goldLight,0,0,.18,.09,.065,.1);return g;},(g,a)=>{
  const u=Math.min(1,a.age/a.life),x=a.fromX+(a.to.x-a.fromX)*u,z=a.fromZ+(a.to.z-a.fromZ)*u,hi=a.source==='tower'||a.source==='road'?2.13:1.03;
  const spread=(a.spread??0)*2.05*Math.sin(u*Math.PI);
  const heading=Math.atan2(a.to.x-a.fromX,a.to.z-a.fromZ);
  g.position.set(x+Math.cos(heading)*spread,hi+((a.to.kind===2?1.13:.6)-hi)*u+Math.sin(u*Math.PI)*(.38+(a.burstIndex??0)*.095),z-Math.sin(heading)*spread);g.rotation.y=heading;
 });
 sync(s.fx,marks,a=>{const m=new T.MeshBasicMaterial({color:{buy:0xffdf67,hit:0xffc785,coin:0xffe48a,damage:0xe0704e}[a.type],transparent:true,depthWrite:false});const g=new T.Mesh(ringGeo,m);g.rotation.x=-Math.PI/2;return g;},(g,a)=>{
  g.position.set(a.x,a.type==='hit'?.49:.10,a.z);g.scale.setScalar(.58+a.age*3.4);g.material.opacity=Math.max(0,.95-a.age*1.7);
 });
 renderer.render(scene,view);
}
function paint2d(){
 if(!ctx)return;
 ctx.fillStyle='#79a960';ctx.fillRect(0,0,width,height);
 function line(points,w,color){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();}
 function spot(x,z,r,col,y=0,ratio=.72){const [X,Y]=project(x,y,z);ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(X,Y,r,r*ratio,0,0,6.284);ctx.fill();}
 const scale=width/(view.right-view.left);
 for(const p of paths){const pts=p.map(([x,z])=>project(x,0,z));line(pts,scale*1.29,'#b7a669');line(pts,scale*1.14,'#eed9a0');}
 const yard=[[-3.6,.27],[-3.6,6],[3.6,6],[3.6,.27]].map(([x,z])=>project(x,0,z));ctx.fillStyle='#cfb681';ctx.beginPath();yard.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();line([...yard,yard[0]],scale*.26,'#774d3b');
 for(let i=0;i<40;i++){const x=Math.sin(i*31.94)*9,z=Math.cos(i*27.23)*14-4;spot(x,z,.13*scale,'#8ab769');}
 for(const x of [-.93,.93]){spot(x,.6,.44*scale,'#b6ad8a',.52);spot(x,.6,.45*scale,'#57798a',1.32);}
 for(const p of roadPads){const a=roadTower(s,p.id);if(!a)continue;
  const corners=[[-.45,-.4],[.45,-.4],[.45,.4],[-.45,.4]].map(([x,z])=>[x+a.x,z+a.z]);
  const foot=corners.map(([x,z])=>project(x,.06,z)),cap=corners.map(([x,z])=>project(x,1.42,z));
  for(const i of [0,1,2,3])line([foot[i],cap[i]],.11*scale,'#815e42');
  ctx.fillStyle=a.grade>1?'#788c78':'#bd8d5c';ctx.beginPath();cap.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();
  spot(a.x,a.z,.23*scale,'#457394',1.78);spot(a.x,a.z,.14*scale,'#f3bf8b',2.02);
 }
 for(const a of s.coins)spot(a.x,a.z,.16*scale,'#ffe05a',.12);
 const people=[...s.foes.map(a=>({...a,col:'#ab453f'})),...Array.from({length:s.level.archers+s.level.tower},(_,i)=>({...ally(s,i),col:'#5079a6'})),{...s.hero,col:'#2c4e86',hero:true}];
 people.sort((a,b)=>a.z-b.z);
 for(const a of people){const r=scale*(a.kind===2?.39:.26);spot(a.x,a.z,r,'#476541');spot(a.x,a.z,r,a.col,.45);spot(a.x,a.z,r*.78,'#f3b18c',.88);spot(a.x,a.z,r*.74,a.hero?'#f6d061':a.col,1.025);}
 for(const a of s.shots){const u=Math.min(1,a.age/a.life),x=a.fromX+(a.to.x-a.fromX)*u,z=a.fromZ+(a.to.z-a.fromZ)*u;line([project(x,.75,z),project(x+.14,.74,z+.14)],2,'#ffe5a2');}
}
let uiKey='';
function paint(t,dt){
 poseCamera(dt);
 if(renderer)paint3d(t);else paint2d();
 for(const p of pads){
  const label=padViews.get(p.id),{d,lit,ink,texture}=label,cost=p.cost[s.level[p.id]],ok=cost!=null&&s.wallet>=cost;
  const [x,y]=project(p.x,p.road?.43:.52,p.z);
  d.hidden=!!renderer&&(p.road||Math.hypot(s.hero.x-p.x,s.hero.z-p.z)>4.7);
  d.style.left=x.toFixed(1)+'px';d.style.top=y.toFixed(1)+'px';d.classList.toggle('buyable',ok);
  const words=p.road?'길목 초소':homeWords[p.id],rank=s.level[p.id]||0;
  const caption=words+' '+(cost??'완료');
  const overlay=renderer?words:caption;if(d.textContent!==overlay)d.textContent=overlay;
  lit.color.set(ok?'#8b864b':p.road?'#526c4d':p.id==='gate'?'#665743':p.id==='tower'?'#525e73':'#496a59');
  const key=caption+'/'+rank;
  if(ink&&label.key!==key){
   label.key=key;ink.clearRect(0,0,192,174);ink.textAlign='center';ink.lineJoin='round';ink.strokeStyle='#18261f';ink.lineWidth=5;
   ink.font='900 33px system-ui, sans-serif';ink.fillStyle='#fff3bf';ink.strokeText(words,96,45,186);ink.fillText(words,96,45,186);
   const price=String(cost??'완료');ink.font='950 60px system-ui';ink.strokeText(price,96,113,176);ink.fillText(price,96,113,176);
   const label2=p.road?(rank?'화살 '+rank+'발':'설치'):(rank?'Lv. '+rank:'');
   ink.font='850 30px system-ui, sans-serif';ink.fillStyle='#fbdc88';ink.strokeText(label2,96,150,174);ink.fillText(label2,96,150,174);texture.needsUpdate=true;
  }
 }
 const stage=s.wave?(s.hold>0?s.wave+' / '+WAVE_COUNT+' 준비':s.wave+' / '+WAVE_COUNT+' 공격'):'준비';
 const nearest=pads.find(p=>Math.hypot(s.hero.x-p.x,s.hero.z-p.z)<1.28);
 const rank=nearest?s.level[nearest.id]:0;
 const cue=nearest?(nearest.road?'화살 '+Math.min(rank+1,3)+'발':{archers:'궁수 +1명',tower:'아군 초소 +1개',gate:'최대 내구도 +5 · 수리 +10'}[nearest.id]):'';
 const tip=nearest?(nearest.cost[rank]==null?nearest.label+' · 강화 완료'+(nearest.road?' · '+cue:''):(homeWords[nearest.id]??nearest.label)+' · '+cue+' · '+nearest.cost[rank]+'코인'):
  s.elapsed<7?'드래그로 이동하면 궁수가 알아서 쏴요.':s.wave>3?'여러 길에서 동시에 와요. 길목 초소를 강화하세요.':'코인을 주워 길목이나 성 앞 발판에 써요.';
 if($('tip').textContent!==tip)$('tip').textContent=tip;
 const k=[stage,s.wallet,s.life,s.maxLife].join('/');
 if(k!==uiKey){uiKey=k;$('wave').textContent=stage;$('wallet').textContent=s.wallet;$('hp').textContent=s.life;$('life').max=s.maxLife;$('life').value=s.life;}
}
function cover(status){
 const c=$('cover');
 if(status==='playing'){c.hidden=true;return;}
 c.hidden=false;
 if(status==='ready')return;
 $('cover-note').textContent=status==='won'?'DEFENDED':'GAME OVER';
 $('cover-title').textContent=status==='won'?'성문을 지켜냈어요!':'성문이 무너졌어요';
 $('cover-copy').textContent=`막은 적 ${s.total}명 · 해금한 강화 ${Object.values(s.level).reduce((a,b)=>a+b,0)}개`;
 $('go').textContent='다시 하기';$('exit').hidden=false;
 $('go').focus({preventScroll:true});
}
const sfx=makeArcherAudio();
function unlock(){sfx.unlock();}
$('sound').onclick=()=>{
 const muted=sfx.mute(!sfx.muted);$('sound').textContent=muted?'🔇':'🔊';$('sound').setAttribute('aria-pressed',String(!muted));$('sound').setAttribute('aria-label',muted?'효과음 켜기':'효과음 끄기');if(!muted)sfx.play('coin');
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
window.addEventListener('keydown',e=>{if(s.status==='playing'&&keyMap[e.key]){unlock();keys.add(e.key);e.preventDefault();}});
window.addEventListener('keyup',e=>keys.delete(e.key));
game.addEventListener('pointerdown',unlock,{capture:true,passive:true});
canvas.addEventListener('pointerdown',e=>{
 if(s.status!=='playing'||e.button!==0||touch)return;
 unlock();const x=e.clientX,y=e.clientY;touch={id:e.pointerId,x,y,dx:0,dy:0};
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
$('go').onclick=()=>{unlock();s=fresh();camFresh=true;seen=0;shotSeen=0;waveSeen=0;descriptions={};toastUntil=0;release();play(s);cover('playing');};
let last=0,anim=0,seen=0,shotSeen=0,waveSeen=0;
function frame(now){
 const dt=last?Math.min(.048,(now-last)/1000):0;last=now;
 if(!document.hidden){
  anim+=dt;const before=s.status,d=input();moving={...d};step(s,dt,d);
  for(const e of s.fx)if(e.id>seen){seen=e.id;sfx.play(e.type);}
  for(const e of s.shots)if(e.id>shotSeen){shotSeen=e.id;if(!e.burstIndex)sfx.play('bow');}
  if(s.wave>waveSeen&&s.hold===0){waveSeen=s.wave;if(waveSeen>3)sfx.play('wave');}
  checkUpgrades();
  if(before!==s.status){release();cover(s.status);}
  paint(anim,dt);
 }
 requestAnimationFrame(frame);
}
play(s);cover('playing');poseCamera();paint(0);requestAnimationFrame(frame);
