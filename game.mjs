import {duckMusic} from './arcade-bgm.mjs?v=1';
import {gameMetrics} from './arcade-analytics.mjs?v=1';
const metrics=gameMetrics('bridge');
import * as T from './three.mjs';
import {createDuel,stepDuel} from './bridge-duel.mjs?v=25';
import {softwareRenderer} from './software.mjs?v=25';
import {renderSafety,stableViewport} from './render-safety.mjs?v=5';
import {levels,applyGate,isBad,gateName,chooseGate,weapons,foes,rowSpeed,barrierModels,barrierHit} from './rules.mjs?v=26';
import {formSquad,squadCenter,squadSize,volley,resolveTraffic} from './formation.mjs?v=10';
import {bridgeFov,placeBridgeCamera,engagementDepth,ROUND_HEIGHT} from './bridge-view.mjs?v=10';
const $=id=>document.getElementById(id), ui=$('game'), canvas=$('world'), labels=$('labels');
const panel=$('panel'), primary=$('primary'), retry=$('retry');
const compact=matchMedia('(pointer: coarse)').matches||/iP(?:hone|ad|od)/i.test(navigator.userAgent);
const modeRequest=new URLSearchParams(location.search).get('renderer');
let renderer,software=false,gpu;
if(modeRequest!=='software'){
 try{
  gpu=new T.WebGLRenderer({canvas,antialias:true,powerPreference:compact?'low-power':'default',alpha:false,stencil:false});
  gpu.outputColorSpace=T.SRGBColorSpace;gpu.toneMapping=T.ACESFilmicToneMapping;gpu.toneMappingExposure=1.22;
 }catch{}
}
const ratio=()=>Math.min(window.devicePixelRatio||1,compact?1.24:1.62);
const graphics=renderSafety({
 gpu,canvas,makeFallback:softwareRenderer,
 onSwap(next){software=true;renderer=next;ui.dataset.renderer='software';renderer.setPixelRatio(Math.min(ratio(),1));if(width>90&&height>120)renderer.setSize(width,height,false);}
});
const scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,.15,145);
scene.background=new T.Color(0x92c7dc);scene.fog=new T.FogExp2(0x9bcadd,.0095);
const light=new T.HemisphereLight(0xe1f1fd,0x6b665d,1.68);scene.add(light);
const sun=new T.DirectionalLight(0xffe9cc,2.16);sun.position.set(-12,23,7);scene.add(sun);
const box=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(.5,.5,1,12), sphere=new T.SphereGeometry(.5,compact?12:18,compact?8:12), dome=new T.SphereGeometry(.5,compact?14:20,compact?8:12,0,Math.PI*2,0,Math.PI*.55);
function roundedBox(radius=.17){
 const g=new T.BoxGeometry(1,1,1,4,4,4), a=g.attributes.position,n=g.attributes.normal;
 const v=new T.Vector3(),c=new T.Vector3(),limit=.5-radius;
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i);c.set(Math.max(-limit,Math.min(limit,v.x)),Math.max(-limit,Math.min(limit,v.y)),Math.max(-limit,Math.min(limit,v.z)));
  v.sub(c).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(radius).add(c);a.setXYZ(i,v.x,v.y,v.z);
 }
 g.userData.soft=true;return g;
}
const rounded=roundedBox(), panelGeo=roundedBox(.09);
const defaultGearSize=[1,1,1];
const gear={
 basic:{name:'기본 · 단발', color:0xffe1a1, size:[1,1,1],trace:[.063,1.09]},
 heavy:{name:'강타 · 위력 ×4', color:0xffa04d, size:[1.38,1.28,1.27],trace:[.150,1.15]},
 rapid:{name:'속사 · 발사 약 2배', color:0x83f4f3, size:[1.28,.87,1.67],trace:[.073,1.89]},
 pulse:{name:'펄스 · 위력 ×3', color:0xc18cff, size:[1.55,1.16,1.47],trace:[.129,1.61]},
};
const material=(color,roughness=.76)=>new T.MeshStandardMaterial({color,roughness});
function materialGrain(base,stone=false){
 const c=document.createElement('canvas');c.width=c.height=64;
 const q=c.getContext('2d');q.fillStyle=base;q.fillRect(0,0,64,64);
 let seed=73541;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<380;i++){
  q.globalAlpha=.035+random()*.10;q.fillStyle=i%3?'#fff0d6':'#21252c';
  q.fillRect(random()*64,random()*64,stone?random()*1.8+1:random()*4+1,random()*1.55+.6);
 }
 q.globalAlpha=1;const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 return texture;
}
const road=material(0x686e72),rim=material(0xb8bdc3),line=material(0xe9e7dd),iron=material(0xb93432),dark=material(0x303846),warm=material(0xdfad60);
const neonBlue=new T.MeshBasicMaterial({color:0x47c9ff}),neonRed=new T.MeshBasicMaterial({color:0xff6467});
const glassBlue=new T.MeshBasicMaterial({color:0x54cbff,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
const glassRed=new T.MeshBasicMaterial({color:0xf64958,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide});
function brick(parent,mat,x,y,z,w,h,d,geo=box){const a=new T.Mesh(geo,mat);a.position.set(x,y,z);a.scale.set(w,h,d);parent.add(a);return a;}
const water=document.createElement('canvas');water.width=water.height=256;
const wc=water.getContext('2d');wc.fillStyle='#2c7195';wc.fillRect(0,0,256,256);
for(let i=0;i<160;i++){const a=(i*71.73)%256,b=(i*8.47)%256;wc.fillStyle=i%3?'#6eacc02f':'#143e5b3a';wc.fillRect(a,b,4+i%19,1+i%2);}
const tex=new T.CanvasTexture(water);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(42,30);tex.colorSpace=T.SRGBColorSpace;
const barrierSteel=material(0x354656),barrierConcrete=material(0x76777e),barrierAmber=material(0xffb329),barrierRed=material(0xc64c34);
road.map=materialGrain('#c6c1b4',true);
barrierConcrete.map=materialGrain('#c4b8a7',true);
barrierSteel.map=materialGrain('#aabcc2');
const sea=new T.Mesh(new T.PlaneGeometry(420,265),new T.MeshStandardMaterial({map:tex,roughness:.88,side:T.DoubleSide}));sea.rotation.x=-Math.PI/2;sea.position.set(0,-2.9,-41);sea.userData.ocean=true;scene.add(sea);
const cableMat=material(0x9c2229), crimson=material(0xcd453c), gateGold=new T.MeshBasicMaterial({color:0xffbf62}), goldRim=material(0x9e542a), cSteel=material(0x4a4852);
function strut(g,a,b,thickness,mat){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);const mesh=brick(g,mat,...A.clone().addScaledVector(d,.5).toArray(),thickness,d.length(),thickness,cylinder);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return mesh;}
const segments=[];
for(let i=0;i<25;i++){
 const g=new T.Group();scene.add(g);segments.push(g);
 brick(g,road,0,-.21,0,9.9,.4,6.01).userData.floor=1;
 brick(g,dark,0,-.03,2.94,9.55,.022,.11).userData.floor=2;
 brick(g,line,0,0,-.8,.11,.016,2.8).userData.floor=2;
 for(const s of [-1,1]){
  brick(g,rim,s*4.9,.02,0,.27,.20,6);
  brick(g,crimson,s*5.06,.12,0,.15,.16,6);
  brick(g,iron,s*5.03,.77,0,.16,.13,6);
  brick(g,iron,s*5.03,.4,0,.12,.12,6);
  brick(g,iron,s*5.05,.45,-2.7,.22,1.15,.33);
  brick(g,warm,s*5.04,1.04,-2.7,.23,.12,.25);
  brick(g,line,s*4.48,.0,-.1,.085,.016,5.95).userData.floor=2;
 }
}
const bridgeTowers=[];
for(let i=0;i<5;i++){
 const g=new T.Group();scene.add(g);bridgeTowers.push(g);
 for(const s of [-1,1]){
  brick(g,iron,s*5.41,2.7,0,.63,7.4,.61);
  brick(g,crimson,s*5.14,2.75,0,.085,7.42,.615);
  brick(g,dark,s*5.41,1.4,0,.75,2.7,.67);
  for(const sign of [-1,1])for(let j=0;j<5;j++){const f=j/5,n=(j+1)/5,sag=t=>6.05-4.54*(2*t-t*t);const u=sign*21.5*f,v=sign*21.5*n;strut(g,[s*5.17,sag(f),u],[s*5.17,sag(n),v],.099,cableMat);if(j>0)strut(g,[s*5.12,.53,u],[s*5.12,sag(f),u],.042,iron);}
 }
 brick(g,iron,0,5.93,0,10.96,.43,.49);brick(g,warm,0,5.67,0,9.5,.057,.5);
}
const kit=[
 [dome,[0,1.02,0],[.50,.46,.52],0,0],
 [cylinder,[0,.998,-.018],[.51,.065,.54],0,0],
 [sphere,[0,.927,-.025],[.392,.356,.403],2,0],
 [sphere,[0,.772,.04],[.48,.47,.36],1,0],
 [rounded,[0,.771,.204],[.30,.27,.125],0,0],
 [rounded,[0,.594,.022],[.37,.094,.335],3,0],
 [sphere,[-.26,.85,.0],[.19,.22,.21],0,3],
 [sphere,[.26,.85,.0],[.19,.22,.21],0,4],
 [sphere,[-.278,.725,-.08],[.155,.26,.17],2,3],
 [sphere,[.278,.725,-.08],[.155,.26,.17],2,4],
 [sphere,[-.27,.68,-.23],[.142,.13,.29],2,3],
 [sphere,[.27,.68,-.23],[.142,.13,.29],2,4],
 [sphere,[-.13,.422,0],[.193,.32,.192],1,1],
 [sphere,[.13,.422,0],[.193,.32,.192],1,2],
 [sphere,[-.13,.255,-.015],[.177,.31,.193],1,1],
 [sphere,[.13,.255,-.015],[.177,.31,.193],1,2],
 [sphere,[-.13,.095,-.055],[.189,.17,.28],3,1],
 [sphere,[.13,.095,-.055],[.189,.17,.28],3,2],
 [rounded,[.235,.714,-.255],[.112,.14,.46],3,0],
 [rounded,[.235,.728,-.47],[.059,.054,.21],4,0]
];
const ownPalette=[0x007edc,0x263c57,0xf5bd91,0x262934,0x82bbde];
const palettes={scout:[0xe6322c,0x72322f,0xf1ae80,0x32252a,0xf48f63],runner:[0xff8935,0x902d25,0xf9ba8b,0x442536,0xffcf79],heavy:[0x96343a,0x493744,0xe1a78f,0x292831,0xed6552],mech:[0x654e9b,0x514a65,0xa68bdf,0x29283b,0xfaa0ff],finish:[0xb52728,0x5c303f,0xebb58a,0x262a3e,0xf4d16c]};
const cap=96, enemyCap=72;
function troops(palette,limit,type){
 const mats=palette.map((c,i)=>material(c,i===0?.32:.72));
 return kit.map(([geo,,,mat],part)=>{const housing=type==='mech'&&[0,2,3,6,7,12,13,14,15,16,17].includes(part)?rounded:geo;const m=new T.InstancedMesh(housing,mats[mat],limit);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.figure=true;scene.add(m);return m;});
}
const heldGunMats=Object.fromEntries(Object.entries(gear).map(([k,v])=>[k,[material(0x334754,.47),material(v.color,.42)]]));
const own=troops(ownPalette,cap), enemy=Object.fromEntries(Object.entries(palettes).map(([k,v])=>[k,troops(v,enemyCap,k)])), obj=new T.Object3D();
const shadows=new T.InstancedMesh(new T.CircleGeometry(.5,12),new T.MeshBasicMaterial({color:0x101827,transparent:true,opacity:.30,depthWrite:false}),cap+enemyCap*3);
shadows.frustumCulled=false;scene.add(shadows);
const rand=(i)=>((Math.sin(i*78.23+23.1)*48513.517)%1+1)%1;
function setTroops(parts,data,t){for(let k=0;k<kit.length;k++){const mesh=parts[k], [,[x,y,z],[w,h,d],,motion]=kit[k];mesh.count=data.length;
 for(let i=0;i<data.length;i++){const [cx,cz,s,dir,pace,phase,wide=1]=data[i],a=t*pace+phase,sw=Math.sin(a)*.155;
  const foot=motion===1?sw:motion===2?-sw:motion===3?-sw*.33:motion===4?sw*.33:0;
  obj.position.set(cx+x*s*dir*wide,y*s+(Math.abs(Math.cos(a*1.03))*.047)*s,cz+(z+foot)*s*dir);
  const loading=parts===own&&k>=18, kitSize=loading?gear[weapon].size:defaultGearSize;
  obj.rotation.set(motion>0&&motion<=2?foot*1.35*dir:loading?kick*.10:0,dir===1?0:Math.PI,0);obj.scale.set(w*s*wide*kitSize[0],h*s*kitSize[1],d*s*kitSize[2]);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
 }if(parts===own&&k>=18)mesh.material=heldGunMats[weapon][k-18];mesh.instanceMatrix.needsUpdate=true;
}}
const pMat=new T.MeshBasicMaterial({color:0xffe8ac}), sparkMat=new T.MeshBasicMaterial({color:0x97edff});
const beamMeshes=[], sparks=[];let shots=[];
const projectileMats=Object.fromEntries(Object.entries(weapons).map(([key,w])=>[key,new T.MeshBasicMaterial({color:w.color})]));
for(let i=0;i<(compact?112:156);i++){const m=brick(scene,pMat,0,0,0,.055,.055,.98);m.visible=false;beamMeshes.push(m);}
for(let i=0;i<52;i++){const m=brick(scene,sparkMat,0,0,0,.12,.12,.12);m.visible=false;sparks.push(m);}
const fx=[],firePool=[];
const finishBolt=new T.MeshBasicMaterial({color:0xff856c});
for(let i=0;i<36;i++){const q=brick(scene,pMat,0,0,0,.06,.06,1);q.visible=false;firePool.push(q);}
function makeGear(key){
 const g=new T.Group(), mat=heldGunMats[key][0], highlight=heldGunMats[key][1];
 brick(g,mat,-.24,0,0,.71,.31,.38,rounded);
 brick(g,mat,-.21,-.22,-.02,.16,.27,.20,rounded).rotation.z=-.32;
 if(key==='rapid'){
  for(let k=0;k<4;k++){const a=k*Math.PI/2;brick(g,mat,.38,Math.sin(a)*.125,Math.cos(a)*.13,1.07,.088,.09,rounded);}
  brick(g,highlight,.58,0,0,.16,.43,.43,cylinder).rotation.z=Math.PI/2;
 }else{
  brick(g,mat,.43,.05,0,key==='heavy'?1.18:1.04,key==='heavy'?.29:.22,key==='heavy'?.31:.25,rounded);
  brick(g,highlight,.96,.05,0,.16,key==='heavy'?.32:.23,.31,rounded);
  if(key==='pulse')for(let i=0;i<3;i++)brick(g,highlight,-.02+.20*i,.222,0,.11,.075,.29,rounded);
 }
 g.userData.reward=key;return g;
}
const flown=Object.fromEntries(['heavy','rapid','pulse'].map(key=>{const node=makeGear(key);node.visible=false;scene.add(node);return [key,node];}));
const trailBits=Array.from({length:9},()=>{const m=brick(scene,sparkMat,0,0,0,.1,.1,.1,sphere);m.visible=false;return m;});
const countEls={main:$('count'),ally:$('duel-own'),foe:$('duel-enemy'),allyMeter:$('duel-own-meter'),foeMeter:$('duel-enemy-meter'),allyLoss:$('duel-own-loss'),foeLoss:$('duel-enemy-loss')};
let kick=0,pickup=null,duel=null,duelOffset=0,duelDoneAt=0,pulseAt=-100,oldRound=0;

const countTag=document.createElement('span');countTag.className='countTag';labels.append(countTag);
let width=320,height=560,scaleY=1, viewport={width:320,height:560},sizeSeen=false, resizeJob=0;
renderer=graphics.now();
ui.dataset.renderer=software?'software':'webgl';
renderer.setPixelRatio(software?Math.min(ratio(),1):ratio());
function resize(){
 resizeJob=0;
 const r=ui.getBoundingClientRect(),next=stableViewport(r,viewport);
 if(sizeSeen&&next===viewport)return;
 viewport=next;width=next.width;height=next.height;sizeSeen=true;
 renderer.setSize(width,height,false);camera.aspect=width/height;camera.fov=bridgeFov(width,height);camera.updateProjectionMatrix();scaleY=height*.5/Math.tan(camera.fov*Math.PI/360);
}
function queueResize(){if(!resizeJob)resizeJob=requestAnimationFrame(resize);}
resize();new ResizeObserver(queueResize).observe(ui);
window.addEventListener('pageshow',()=>{graphics.now();queueResize();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){graphics.now();queueResize();}});
const temp=new T.Vector3(), camTemp=new T.Vector3();
function pin(el,x,y,z,base=0){
 temp.set(x,y,z);camTemp.copy(temp).applyMatrix4(camera.matrixWorldInverse);const depth=-camTemp.z;
 if(depth<.4){el.hidden=true;return;}
 temp.project(camera);const sx=(temp.x*.5+.5)*width,sy=(-temp.y*.5+.5)*height;
 if(sx<-110||sx>width+110||sy<-55||sy>height+52){el.hidden=true;return;}
 el.hidden=false;
 if(base)el.style.fontSize=Math.max(9,Math.min(52,base*scaleY/depth)).toFixed(1)+'px';
 el.style.transform='translate3d('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px,0) translate(-50%,-50%)';
}
function tag(text,type=''){const a=document.createElement('span');a.className='gateTag '+type;a.textContent=text;labels.append(a);return a;}
let rows=[],squad=[],levelIndex=0,level=levels[0],progress=0,phase='loading',count=6,x=0,aim=0,elapsed=0,frameTime=0,shotT=0,beamAt=0,toastTimer=0,finishedCount=0,weapon='basic';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function setCount(n){count=n;$('count').textContent=n;countTag.textContent=String(n);ui.dataset.columns=squad.map(c=>c.units.length).join(',');}
function refill(n){squad=formSquad(n);setCount(n);}
function showToast(s,bad=false){const a=$('toast');a.className=bad?'bad':'';a.textContent=s;a.dataset.live='true';toastTimer=1.12;}
function phaseTo(p){phase=p;ui.dataset.phase=p;panel.hidden=p==='playing'||p==='duel';$('duel').hidden=p!=='duel';}
function buildRows(){
 for(const r of rows){scene.remove(r.g);r.tags.forEach(x=>x.remove());}rows=[];
 for(const spec of level.rows){
  const g=new T.Group();scene.add(g);const tags=[];let reward=null;
  if(spec.kind==='gate')for(const [side,op] of [[-1,spec.left],[1,spec.right]]){
   const xx=side*2.38,bad=isBad(op),beam=bad?neonRed:neonBlue;
   const glow=bad?glassRed:glassBlue;
   for(const edge of [-1,1]){
    const gx=xx+edge*2.16;
    brick(g,barrierSteel,gx,1.02,-.077,.145,1.97,.23);
    brick(g,beam,gx,1.02,.056,.051,1.84,.065);brick(g,dark,gx,.075,.12,.34,.15,.55);
    brick(g,barrierSteel,gx,.23,.11,.23,.23,.39);
    brick(g,rim,gx,.25,.34,.052,.052,.11,cylinder).rotation.x=Math.PI/2;
   }
   brick(g,barrierSteel,xx,2.06,-.031,4.44,.14,.23);brick(g,beam,xx,2.047,.104,4.26,.041,.06);brick(g,glow,xx,1.05,0,4.30,1.88,.08);
   for(let i=0;i<3;i++)brick(g,beam,xx,.04,-.26-i*.15,4.26,.023,.039);
   tags.push(tag(gateName(op),bad?'harm':''));
  }
  if(spec.kind==='crate'){
   const x=spec.x;
   brick(g,goldRim,x,.34,0,1.64,.60,1.64,cylinder);brick(g,barrierSteel,x,.61,0,1.62,.09,1.62,cylinder);
   for(const y of [.15,.51])brick(g,barrierSteel,x,y,0,1.70,.069,1.70,cylinder);brick(g,warm,x,.665,0,1.54,.04,1.54,cylinder);
   const ring=new T.Mesh(new T.TorusGeometry(.83,.044,7,22),gateGold);ring.rotation.x=Math.PI/2;ring.position.set(x,.8,0);g.add(ring);
   reward=makeGear(spec.gun);reward.position.set(x,1.18,0);reward.rotation.z=.12;g.add(reward);
   tags.push(tag(spec.n,'crate'));
  }
  if(spec.kind==='barrier'){
   const m=barrierModels[spec.model],w=m.radius*2,xx=spec.x;
   if(spec.model==='rail'){
    for(const side of [-1,1]){
     brick(g,barrierSteel,xx+side*w*.45,.66,0,.20,1.30,.38);
     brick(g,barrierRed,xx+side*w*.45,1.32,0,.22,.09,.39);
     brick(g,dark,xx+side*w*.45,.065,0,.40,.13,m.depth*1.75);
    }
    for(let k=0;k<6;k++)brick(g,barrierSteel,xx+(k-2.5)*w*.126,.69,0,.078,.75,.12);
    brick(g,barrierSteel,xx,1.10,0,w,.17,.23);brick(g,barrierSteel,xx,.30,0,w,.18,.23);
    brick(g,barrierRed,xx,.70,.10,w*.74,.20,.13);
    for(let i=0;i<5;i++)brick(g,barrierAmber,xx+(i-2)*w*.135,.70,.193,.115,.20,.034).rotation.z=-.42;
   }else{
    brick(g,barrierSteel,xx,.105,0,w,.20,m.depth*1.95);
    brick(g,barrierConcrete,xx,.40,0,w*.95,.59,m.depth*1.73,panelGeo);
    brick(g,barrierConcrete,xx,.79,0,w*.87,.45,m.depth*1.11,panelGeo);
    brick(g,barrierRed,xx,.69,m.depth*.76,w*.90,.36,.14);
    for(let i=0;i<6;i++)brick(g,barrierAmber,xx+(i-2.5)*w*.132,.69,m.depth*.94,.14,.35,.035).rotation.z=-.42;
   }
   tags.push(tag(spec.n,'barrier'));
  }
  if(spec.kind==='finish'){for(const side of [-1,1]){brick(g,iron,side*4.44,1.22,0,.32,2.45,.5);brick(g,warm,side*4.44,2.57,0,.43,.32,.57);}brick(g,dark,0,2.46,0,9.1,.28,.55);for(let i=0;i<18;i++)brick(g,i%2?rim:dark,-4.24+i*.5,.012,.03,.49,.026,.40);}
  rows.push({...spec,g,tags,reward,done:false,trim:0,damage:0,killed:new Set(),wounds:new Map()});
 }
}
function panelCopy(top,prefix,em,body,button,fine,action,repeat=false){
 $('overline').textContent=top;$('headline').replaceChildren(prefix);const hi=document.createElement('span');hi.textContent=em;$('headline').append(hi);
 $('description').replaceChildren();body.forEach((s,i)=>{if(i)$('description').append(document.createElement('br'));$('description').append(s);});
 primary.textContent=button;primary.disabled=false;primary.onclick=action;$('fine').textContent=fine;retry.hidden=!repeat;
}
function prepare(idx){levelIndex=idx;level=levels[idx];progress=0;x=aim=0;elapsed=0;shotT=0;fx.length=0;shots=[];ui.dataset.lastVolley='0';weapon='basic';duel=null;duelDoneAt=0;oldRound=0;kick=0;pickup=null;pulseAt=-100;for(const a of [...Object.values(flown),...trailBits,...firePool])a.visible=false;loadout('basic');beamMeshes.forEach(m=>m.visible=false);sparks.forEach(m=>m.visible=false);$('toast').dataset.live='false';ui.dataset.moved='false';refill(level.seed);$('stageName').textContent=(idx+1)+' / '+levels.length+' · '+level.name;buildRows(); }
function start(idx){
 if(phase==='won'&&levelIndex===levels.length-1&&idx===0)metrics.replay();
 else if((phase==='won'||phase==='lost')&&idx===levelIndex)metrics.retry(idx+1);
 metrics.attempt(idx+1);prepare(idx);phaseTo('playing');tapTone(280,.09);}
function splash(){prepare(0);phaseTo('ready');panelCopy('01 / 03　·　해안 다리','','철교 돌파',['병정마다 앞으로 한 발씩 쏴요.','적과 장애물은 쏴서 없애거나, 옆으로 피하세요.'],'바로 출전','손가락 좌우 드래그 · 키보드 ← →',()=>start(0));}
function outcome(win,cause){
 const reason=duel?.outcome==='draw'?'draw':cause;
 if(win){metrics.clear(levelIndex+1);if(levelIndex===levels.length-1)metrics.finish();}
 else{metrics.fail(levelIndex+1,reason);if(levelIndex===levels.length-1)metrics.gameFail(reason);}
 phaseTo(win?'won':'lost');
 if(duel?.outcome==='draw'){panelCopy('양쪽 부대가 소진됨','무승부','', ['마지막 교전에서 양쪽 부대가 동시에 소진됐어요.'],'다시 도전','숫자 관문과 장비로 다음 전투를 준비하세요.',()=>start(levelIndex));return;}
 const why={gate:'숫자 문에서 인원이 0명이 됐어요.',barrier:'장애물에 닿아 마지막 열까지 잃었어요.',wave:'적 부대에 닿아 마지막 열을 잃었어요.'};
 const detail=duel?(win?'남은 인원 · 우리 '+duel.own+'명 / 상대 '+duel.enemy+'명':'부대전 진입 '+duel.startOwn+'명 대 '+duel.startEnemy+'명 · 남은 상대 '+duel.enemy+'명'):win?'살아남은 부대 '+count+'명':why[cause]||'닿을 것 같은 열은 미리 피해 보세요.';
 if(win){
  finishedCount+=count;
  if(levelIndex===levels.length-1){panelCopy('전 구간 완료','전선 ','돌파!', [detail,'이번 판 누적 생존 '+finishedCount+'명'],'처음부터 다시 하기','한 판 더 도전해볼까요?',()=>{finishedCount=0;start(0);});}
  else panelCopy('구간 '+(levelIndex+1)+' 완료','방어선 ','돌파!', [detail,'다음은 '+levels[levelIndex+1].name+'입니다.'],'다음 구간','다음 구간은 새 부대로 시작해요.',()=>start(levelIndex+1),true);
 }else panelCopy('구간 '+(levelIndex+1)+' 실패','부대가 ','밀렸어요',[detail],'다시 도전','다음 숫자 문을 통과하면 빈 열이 다시 정렬돼요.',()=>start(levelIndex));
 retry.onclick=()=>{if(win)finishedCount-=count;start(levelIndex);};
 tapTone(win?640:132,.22);
}
let sound=false,ac=null;
function tapTone(freq,dur=.12){if(!sound)return;duckMusic();try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type='triangle';o.frequency.setValueAtTime(freq,n);o.frequency.exponentialRampToValueAtTime(freq*.80,n+dur);g.gain.setValueAtTime(.07,n);g.gain.exponentialRampToValueAtTime(.001,n+dur);o.connect(g).connect(ac.destination);o.start();o.stop(n+dur);}catch{}}
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'🔊':'🔇';$('sound').setAttribute('aria-pressed',sound);$('sound').setAttribute('aria-label',sound?'소리 끄기':'소리 켜기');tapTone(440);};
let pointer=null,origin=0,original=0;const keys=new Set();
ui.addEventListener('pointerdown',e=>{if(phase!=='playing'||e.target.closest('button,a')||pointer!==null)return;pointer=e.pointerId;origin=e.clientX;original=aim;try{ui.setPointerCapture(e.pointerId);}catch{}});
ui.addEventListener('pointermove',e=>{if(e.pointerId!==pointer||phase!=='playing')return;if(Math.abs(e.clientX-origin)>3)ui.dataset.moved='true';aim=clamp(original+(e.clientX-origin)*9.4/Math.min(width,Math.max(320,height*.95)),-3.45,3.45);});
function pointerEnd(e){if(e.pointerId===pointer)pointer=null;}
ui.addEventListener('pointerup',pointerEnd);ui.addEventListener('pointercancel',pointerEnd);ui.addEventListener('lostpointercapture',pointerEnd);
window.addEventListener('keydown',e=>{if(phase==='playing'&&['ArrowLeft','ArrowRight','a','d'].includes(e.key)){e.preventDefault();keys.add(e.key);ui.dataset.moved='true';}});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>{keys.clear();pointer=null;});
function burst(xx,z,bad=false){for(let i=0;i<Math.min(17,52-fx.length);i++){fx.push({x:xx,y:.92,z,vx:(rand(i+elapsed)-.5)*6,vy:1+rand(i+1)*3.5,vz:(rand(i+31)-.5)*3,l:.38+rand(i+5)*.35,bad});}}
function passGate(r,center){
 const op=chooseGate(r,center),before=count;
 refill(applyGate(count,op));r.done=true;
 const bad=count<before;showToast(gateName(op)+'  ·  '+count+'명',bad);burst(center,.5,bad);tapTone(bad?180:510);
 if(!count)outcome(false,'gate');
}
function layoutOwn(){
 const result=[],center=squadCenter(squad,x),max=software?37:compact?62:cap;
 const rankCount=Math.max(0,...squad.map(c=>c.units.length)), stride=Math.max(1,Math.ceil(count/max));
 for(let rank=0;rank<rankCount&&result.length<max;rank+=stride)
  for(const col of squad){if(result.length>=max)break;const u=col.units[rank];if(!u)continue;const i=col.id+rank*8;
   result.push([center+col.offset,u.z,.70+rand(i+41)*.11,1,phase==='playing'?12:7,rand(i+5)*7]);}
 return result;
}
function drawLabels(){
 for(const r of rows){
  const z=r.g.position.z;if(phase==='duel'||!r.g.visible||z<-47){r.tags.forEach(a=>a.hidden=true);continue;}
  if(r.kind==='gate'){
   const nearer=phase==='playing'&&z<=0&&z>-21, left=squadCenter(squad,x)<0;
   r.tags[0].classList.toggle('selected',nearer&&left);r.tags[1].classList.toggle('selected',nearer&&!left);
   pin(r.tags[0],-2.38,2.14,z,1.05);pin(r.tags[1],2.38,2.14,z,1.05);
  }
  else if(r.kind==='crate'){r.tags[0].textContent=String(Math.max(0,r.n-r.damage));pin(r.tags[0],r.x,1.50,z,.75);}
  else if(r.kind==='barrier'){const m=barrierModels[r.model];r.tags[0].textContent=String(Math.max(0,r.n-r.damage));r.tags[0].style.setProperty('--health',100*(1-r.damage/r.n)+'%');pin(r.tags[0],r.x,m.height+.22,z,.75);}
 }
 if(phase==='playing'&&count)pin(countTag,clamp(x,-2.85,2.85),1.54,1.28);else countTag.hidden=true;
}
function enemyFormation(r){
 if(r.formation)return r.formation;
 const type=r.type||'finish',form=foes[type],cols=form.cols,step=type==='mech'?1.15:form.scale*.85;
 const lane=r.lane||0;
 r.formation=Array.from({length:r.n},(_,i)=>({
  x:clamp(lane+(i%cols-(cols-1)*.5)*step+(rand(i+23)-.5)*.18,-4.12,4.12),
  d:r.d+1.85+Math.floor(i/cols)*(type==='mech'?1.1:.67)+(rand(i+128)-.5)*.28,
  i,r,radius:form.scale*.35,depth:form.scale*.32
 }));
 return r.formation;
}
function targetAlive(t){return !t.r.done&&!t.r.killed.has(t.i);}
function roadTargets(from,to){
 const out=[];
 for(const r of rows){
  if(r.done||r.kind==='gate'||r.kind==='finish'||r.d>to)continue;
  if(r.kind==='crate'){if(r.d>=from)out.push(r.hitbox??={x:r.x,d:r.d,r,i:-1,radius:.83,depth:.57});}
  else if(r.kind==='barrier'){const m=barrierModels[r.model];if(r.d>=from)out.push(r.hitbox??={x:r.x,d:r.d,r,i:-1,radius:m.radius,depth:m.depth});}
  else for(const t of enemyFormation(r))if(t.d>=from&&t.d<=to&&targetAlive(t))out.push(t);
 }
 return out;
}
function shoot(hitDepth){
 const w={...weapons[weapon],kind:weapon};
 const born=volley(squad,squadCenter(squad,x),progress,w,rowSpeed(level.speed,30),hitDepth+1.5);
 if(born.length){kick=1;beamAt++;ui.dataset.lastVolley=String(born.length);for(const shot of born)shot.volley=beamAt;shots.push(...born);}
}
function hit(shot,target,d){
 const {r,i}=target;
 if(r.kind==='crate'){
  r.damage=Math.min(r.n,r.damage+shot.power);
  if(r.damage<r.n){if(rand(beamAt+13)>.72)burst(target.x,progress-d);return;}
  beginPickup(r);return;
 }
 if(r.kind==='barrier'){
  if(barrierHit(r,shot.power)){
   showToast('장애물 파괴!');tapTone(390,.13);burst(r.x,progress-r.d);
  }else if(rand(beamAt+13)>.78)burst(target.x,progress-d);
  return;
 }
 const hp=(r.wounds.get(i)||0)+shot.power;
 if(hp>=foes[r.type||'finish'].armor){r.killed.add(i);r.trim++;if(rand(i+beamAt)>.53)burst(target.x,progress-d,true);}
 else r.wounds.set(i,hp);
 if(r.trim===r.n){r.done=true;tapTone(420,.08);}
}
function renderRounds(){
 // Each round is simulated; only the rendered pool gets smaller on slower devices.
 const shown=software?88:beamMeshes.length, n=shots.length;
 let newest=0;
 while(newest<n&&shots[n-1-newest].volley===beamAt)newest++;
 const front=Math.min(newest,Math.ceil(shown*.68)), tail=Math.min(n-newest,shown-front);
 for(let i=0;i<beamMeshes.length;i++){
  const m=beamMeshes[i];let s=null;
  if(i<front)s=shots[n-1-Math.floor(i*newest/front)];
  else if(i<front+tail){
   const j=i-front,group=(n-newest)/tail;
   s=shots[Math.max(0,n-newest-1-Math.floor((j+rand(j+beamAt*.37)*.84)*group))];
  }
  m.visible=!!s;if(!s)continue;
  const depth=s.d-progress, scale=1+Math.max(0,Math.min(76,depth))*.028,[base,length]=gear[s.kind].trace,width=base*scale;
  m.material=projectileMats[s.kind];m.position.set(s.x,ROUND_HEIGHT,-depth);m.rotation.y=0;
  m.scale.set(width,width,length*(1+Math.max(0,depth)*.021));
 }
}
function loadout(key){
 weapon=key;const hud=$('loadout');
 hud.textContent=gear[key].name;hud.dataset.gear=key;ui.dataset.weapon=key;
}
function equip(key){
 loadout(key);shotT=0;showToast(gear[key].name+' 장착');$('loadout').classList.remove('equipped');void $('loadout').offsetWidth;$('loadout').classList.add('equipped');
 tapTone(720,.18);burst(x,.85);
}
function beginPickup(r){
 if(pickup){flown[pickup.key].visible=false;equip(pickup.key);}
 r.done=true;
 pickup={key:r.gun,born:elapsed,x:r.x,z:progress-r.d};
 tapTone(465,.08);burst(r.x,pickup.z);
}
function animatePickup(){
 if(!pickup)return;
 const q=pickup,u=clamp((elapsed-q.born)/.68,0,1),p=u*u*(3-2*u),g=flown[q.key],nextX=squadCenter(squad,x);
 if(u===1){g.visible=false;trailBits.forEach(n=>n.visible=false);equip(q.key);pickup=null;return;}
 const loc=(t)=>[q.x+(nextX-q.x)*t,1.20+Math.sin(t*Math.PI)*2.5-t*.51,q.z+(1.1-q.z)*t];
 g.visible=true;g.position.set(...loc(p));g.rotation.set(u*2.2,u*5.5,.23);g.scale.setScalar(1-u*.48);
 trailBits.forEach((n,i)=>{const z=Math.max(0,p-i*.035-.025);n.visible=u>.06&&z>0;n.material=heldGunMats[q.key][1];n.position.set(...loc(z));n.scale.setScalar(.20-i*.012);});
}
function exchangeLayout(count,base,dir,active){
 const limit=software?36:compact?54:68,visible=Math.min(count,limit),columns=Math.min(Math.max(1,visible),7),result=[];
 for(let j=0;j<visible;j++){
  const rank=Math.floor(j/columns),col=j%columns,span=Math.min(columns,visible-rank*columns);
  result.push([(col-(span-1)/2)*.77+(rand(j+23)-.5)*.13,base+dir*rank*.53,.83+.13*rand(j),dir,active?3:0,rand(j+6)*6]);
 }
 return result;
}
function beginDuel(r){
 if(pickup){flown[pickup.key].visible=false;trailBits.forEach(n=>n.visible=false);equip(pickup.key);pickup=null;}
 duel=createDuel(count,r.n,weapon);shots=[];duelOffset=x;oldRound=0;duelDoneAt=0;pulseAt=-100;
 ui.dataset.duelRound='0';
 phaseTo('duel');pointer=null;keys.clear();$('toast').dataset.live='false';paintDuelHud();
 tapTone(365,.25);
}
function paintDuelHud(){
 countEls.ally.textContent=duel.own; countEls.foe.textContent=duel.enemy;
 countEls.allyMeter.style.transform='scaleX('+duel.own/duel.startOwn+')';
 countEls.foeMeter.style.transform='scaleX('+duel.enemy/duel.startEnemy+')';
 countEls.allyLoss.textContent='−'+(duel.startOwn-duel.own);countEls.foeLoss.textContent='−'+(duel.startEnemy-duel.enemy);
}
function duelStep(dt){
 stepDuel(duel,dt);const turn=duel.round;
 if(turn!==oldRound){oldRound=turn;pulseAt=elapsed;paintDuelHud();setCount(duel.own);
  ui.dataset.duelRound=turn;
  if(duel.enemyLoss)burst((rand(turn)-.5)*4,-5,true);
  if(duel.ownLoss)burst((rand(turn+20)-.5)*4,1.8,false);
  kick=.7;tapTone(duel.ownLoss?218:490,.055);
 }
 if(duel.outcome){
  duelDoneAt ||= elapsed+.72;
  if(elapsed>=duelDoneAt)outcome(duel.outcome==='win');
 }
}
function duelShots(){
 const active=duel&&phase==='duel', t=elapsed-pulseAt;
 for(let i=0;i<firePool.length;i++){
  const q=firePool[i],ally=i<20,n=ally?duel?.own:duel?.enemy,slot=ally?i:i-20;
  q.visible=!!active&&t<.23&&slot<Math.min(n||0,ally?20:16)&&t>slot*.003;
  if(!q.visible)continue;
  const u=clamp((t-slot*.003)/.22,0,1),side=slot%7-3;
  q.material=ally?projectileMats[weapon]:finishBolt;q.position.set(side*.74+(rand(i+oldRound)-.5)*.48,.67,ally?1.65-u*6.55:-5.1+u*6.55);
  q.scale.set(ally?gear[weapon].trace[0]:.05,.065,ally?gear[weapon].trace[1]*1.2:.92);
 }
}
function cameraForPlay(){
 placeBridgeCamera(camera,x,width,height);
 if(!duel)return;
 const u=clamp(duel.elapsed/.85,0,1),smooth=u*u*(3-2*u);
 camera.position.x+=(3.15-duelOffset*.18-camera.position.x)*smooth;camera.position.y+=1.55*smooth;camera.position.z+=2.35*smooth;
 camera.lookAt(0,.05,-4.6);camera.updateMatrixWorld();
}
function update(dt){
 elapsed+=dt;kick=Math.max(0,kick-dt*14);animatePickup();
 if(phase==='playing'){
  const xBefore=x,dBefore=progress;
  if(keys.has('ArrowLeft')||keys.has('a'))aim-=dt*9.2;
  if(keys.has('ArrowRight')||keys.has('d'))aim+=dt*9.2;
  aim=clamp(aim,-3.45,3.45);x+=(aim-x)*Math.min(1,dt*14);
  progress+=dt*rowSpeed(level.speed,elapsed);
  placeBridgeCamera(camera,x,width,height);
  const hitDepth=engagementDepth(camera);
  let loss=0,columns=0,obstacle=false,lastContact;
  const targets=roadTargets(dBefore-9,progress+hitDepth+2);
  shots=resolveTraffic({shots,targets,squad,x0:squadCenter(squad,xBefore),x1:squadCenter(squad,x),d0:dBefore,d1:progress,dt,hitDepth,alive:targetAlive,onHit:hit,
   onLoss(col,n,t){loss+=n;columns++;lastContact=t.r.kind;obstacle||=lastContact==='barrier';burst(squadCenter(squad,x)+col.offset,progress-t.d,true);}
  });
  if(loss){
   setCount(squadSize(squad));showToast((obstacle?'장애물 · ':'')+columns+'열 충돌  ·  −'+loss+'명',true);tapTone(226);
   if(!count)outcome(false,lastContact);
  }
  if(phase==='playing'){
   for(const r of rows){
    if(r.done||r.kind!=='gate'||r.d>progress-1.2)continue;
    const t=dt?clamp((r.d+1.2-dBefore)/(progress-dBefore),0,1):1;
    passGate(r,squadCenter(squad,xBefore+(x-xBefore)*t));if(!count)break;
   }
   const last=rows.at(-1);
   if(phase==='playing'&&progress>=last.d-11.9)beginDuel(last);
  }
  shotT-=dt;
  if(phase==='playing'&&shotT<=0&&count){shotT+=weapons[weapon].cadence;shoot(hitDepth);}
 }else if(phase==='duel'&&duel)duelStep(dt);else if(shots.length)shots=[];
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').dataset.live='false';}
 renderRounds();duelShots();
 for(let i=fx.length-1;i>=0;i--){const a=fx[i];a.l-=dt;a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.vy-=dt*11;if(a.l<=0)fx.splice(i,1);}
 sparks.forEach((m,i)=>{const a=fx[i];m.visible=!!a;if(a){m.material=a.bad?neonRed:sparkMat;m.position.set(a.x,a.y,a.z);m.scale.setScalar(Math.min(.145,a.l*.46));}});
 const loop=progress%6;segments.forEach((s,i)=>{s.position.z=loop+9-i*6;s.visible=s.position.z>-(compact?92:130)&&s.position.z<15;});
 bridgeTowers.forEach((s,i)=>{s.position.z=(progress+8)%43-i*43;s.visible=s.position.z<-2;});
 const enemies=[], groups=Object.fromEntries(Object.keys(enemy).map(k=>[k,[]]));
 for(const r of rows){
  const z=progress-r.d;r.g.position.z=z;r.g.visible=!r.done&&z<4.8&&z>-109;
  if((duel&&phase!=='playing')||r.done||r.kind==='gate'||r.kind==='crate'||r.kind==='barrier'||z<-69)continue;
  const type=r.type||'finish',g=groups[type], form=foes[type];
  for(const unit of enemyFormation(r)){
   if(g.length>=enemyCap||(software&&enemies.length>=96))break;
   const i=unit.i,unitZ=progress-unit.d;if(r.killed.has(i)||unitZ>8.75||unitZ<-(software?51:71))continue;
   const node=[unit.x,progress-unit.d,form.scale*(.79+rand(i+42)*.12),-1,type==='runner'?10:5+rand(i+1)*3,rand(i+3)*7,type==='mech'?1.30:type==='heavy'?1.16:1];
   g.push(node);enemies.push(node);
  }
 }
 let army=layoutOwn();
 if(duel&&phase!=='playing'){
  const s=clamp(duel.elapsed/.70,0,1);
  army=exchangeLayout(duel.own,2.5-.92*s,1,phase==='duel');groups.finish=exchangeLayout(duel.enemy,-11.8+6.3*s,-1,phase==='duel');enemies.push(...groups.finish);
 }
 setTroops(own,army,elapsed);for(const type of Object.keys(enemy))setTroops(enemy[type],groups[type],elapsed);
 const all=army.concat(enemies);shadows.count=Math.min(all.length,cap+enemyCap*3);
 for(let i=0;i<shadows.count;i++){const [a,z,s]=all[i];obj.position.set(a+.25*s,.012,z+.10*s);obj.rotation.set(-Math.PI/2,0,0);obj.scale.set(.85*s,.64*s,1);obj.updateMatrix();shadows.setMatrixAt(i,obj.matrix);}shadows.instanceMatrix.needsUpdate=true;
 cameraForPlay();
 drawLabels();$('prog').style.transform='scaleX('+(duel?1:Math.min(1,progress/(rows.at(-1).d-11.9)))+')';
 const active=graphics.now();
 try{active.render(scene,camera);}catch(e){if(software)throw e;graphics.recover().render(scene,camera);}
}
splash();function frame(now){const dt=frameTime?Math.min(.055,(now-frameTime)/1000):0;frameTime=now;update(dt);requestAnimationFrame(frame);}requestAnimationFrame(frame);
