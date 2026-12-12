import * as T from './three.mjs';
import {softwareRenderer} from './software.mjs?v=5';
import {renderSafety,stableViewport} from './render-safety.mjs?v=5';
import {levels,applyGate,isBad,gateName,chooseGate,weapons,foes,rowSpeed,sweepProjectile} from './rules.mjs?v=2';
const $=id=>document.getElementById(id), ui=$('game'), canvas=$('world'), labels=$('labels');
const panel=$('panel'), primary=$('primary'), retry=$('retry');
const compact=matchMedia('(pointer: coarse)').matches||/iP(?:hone|ad|od)/i.test(navigator.userAgent);
const modeRequest=new URLSearchParams(location.search).get('renderer');
let renderer,software=false,gpu;
if(modeRequest!=='software'){
 try{
  gpu=new T.WebGLRenderer({canvas,antialias:!compact,powerPreference:compact?'low-power':'default',alpha:false,stencil:false});
  gpu.outputColorSpace=T.SRGBColorSpace;gpu.toneMapping=T.ACESFilmicToneMapping;gpu.toneMappingExposure=1.22;
 }catch{}
}
const ratio=()=>Math.min(window.devicePixelRatio||1,compact?1.12:1.55);
const graphics=renderSafety({
 gpu,canvas,makeFallback:softwareRenderer,
 onSwap(next){software=true;renderer=next;ui.dataset.renderer='software';renderer.setPixelRatio(Math.min(ratio(),1));if(width>90&&height>120)renderer.setSize(width,height,false);}
});
const scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,.15,145);
scene.background=new T.Color(0x92c7dc);scene.fog=new T.FogExp2(0x9bcadd,.0095);
const light=new T.HemisphereLight(0xe7f8ff,0x4a4c61,1.83);scene.add(light);
const sun=new T.DirectionalLight(0xffefd6,2.40);sun.position.set(-12,23,7);scene.add(sun);
const box=new T.BoxGeometry(1,1,1), cylinder=new T.CylinderGeometry(.5,.5,1,12), sphere=new T.SphereGeometry(.5,compact?9:14,compact?6:9), dome=new T.SphereGeometry(.5,compact?9:14,compact?5:7,0,Math.PI*2,0,Math.PI*.55);
const material=(color,roughness=.76)=>new T.MeshStandardMaterial({color,roughness});
const road=material(0x686e72),rim=material(0xb8bdc3),line=material(0xe9e7dd),iron=material(0xb93432),dark=material(0x303846),warm=material(0xdfad60);
const neonBlue=new T.MeshBasicMaterial({color:0x47c9ff}),neonRed=new T.MeshBasicMaterial({color:0xff6467});
const glassBlue=new T.MeshBasicMaterial({color:0x54cbff,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
const glassRed=new T.MeshBasicMaterial({color:0xf64958,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide});
function brick(parent,mat,x,y,z,w,h,d,geo=box){const a=new T.Mesh(geo,mat);a.position.set(x,y,z);a.scale.set(w,h,d);parent.add(a);return a;}
const water=document.createElement('canvas');water.width=water.height=256;
const wc=water.getContext('2d');wc.fillStyle='#2c7195';wc.fillRect(0,0,256,256);
for(let i=0;i<160;i++){const a=(i*71.73)%256,b=(i*8.47)%256;wc.fillStyle=i%3?'#6eacc02f':'#143e5b3a';wc.fillRect(a,b,4+i%19,1+i%2);}
const tex=new T.CanvasTexture(water);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(42,30);tex.colorSpace=T.SRGBColorSpace;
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
 [box,[0,.771,.204],[.30,.27,.125],0,0],
 [box,[0,.594,.022],[.37,.094,.335],3,0],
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
 [box,[.235,.714,-.255],[.112,.14,.46],3,0],
 [box,[.235,.728,-.47],[.059,.054,.21],4,0]
];
const ownPalette=[0x007edc,0x263c57,0xf5bd91,0x262934,0x82bbde];
const palettes={scout:[0xe6322c,0x72322f,0xf1ae80,0x32252a,0xf48f63],runner:[0xff8935,0x902d25,0xf9ba8b,0x442536,0xffcf79],heavy:[0x96343a,0x493744,0xe1a78f,0x292831,0xed6552],mech:[0x654e9b,0x514a65,0xa68bdf,0x29283b,0xfaa0ff],finish:[0xb52728,0x5c303f,0xebb58a,0x262a3e,0xf4d16c]};
const cap=96, enemyCap=72;
function troops(palette,limit,type){
 const mats=palette.map((c,i)=>material(c,i===0?.32:.72));
 return kit.map(([geo,,,mat],part)=>{const housing=type==='mech'&&[0,2,3,6,7,12,13,14,15,16,17].includes(part)?box:geo;const m=new T.InstancedMesh(housing,mats[mat],limit);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.figure=true;scene.add(m);return m;});
}
const own=troops(ownPalette,cap), enemy=Object.fromEntries(Object.entries(palettes).map(([k,v])=>[k,troops(v,enemyCap,k)])), obj=new T.Object3D();
const shadows=new T.InstancedMesh(new T.CircleGeometry(.5,12),new T.MeshBasicMaterial({color:0x101827,transparent:true,opacity:.30,depthWrite:false}),cap+enemyCap*3);
shadows.frustumCulled=false;scene.add(shadows);
const rand=(i)=>((Math.sin(i*78.23+23.1)*48513.517)%1+1)%1;
function setTroops(parts,data,t){for(let k=0;k<kit.length;k++){const mesh=parts[k], [,[x,y,z],[w,h,d],,motion]=kit[k];mesh.count=data.length;
 for(let i=0;i<data.length;i++){const [cx,cz,s,dir,pace,phase,wide=1]=data[i],a=t*pace+phase,sw=Math.sin(a)*.155;
  const foot=motion===1?sw:motion===2?-sw:motion===3?-sw*.33:motion===4?sw*.33:0;
  obj.position.set(cx+x*s*dir*wide,y*s+(Math.abs(Math.cos(a*1.03))*.047)*s,cz+(z+foot)*s*dir);
  obj.rotation.set(motion>0&&motion<=2?foot*1.35*dir:0,dir===1?0:Math.PI,0);obj.scale.set(w*s*wide,h*s,d*s);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
 }mesh.instanceMatrix.needsUpdate=true;
}}
const pMat=new T.MeshBasicMaterial({color:0xffe8ac}), sparkMat=new T.MeshBasicMaterial({color:0x97edff});
const beamMeshes=[], sparks=[], shots=[];
const projectileMats=Object.fromEntries(Object.entries(weapons).map(([key,w])=>[key,new T.MeshBasicMaterial({color:w.color})]));
for(let i=0;i<100;i++){const m=brick(scene,pMat,0,0,0,.055,.055,.98);m.visible=false;beamMeshes.push(m);}
for(let i=0;i<52;i++){const m=brick(scene,sparkMat,0,0,0,.12,.12,.12);m.visible=false;sparks.push(m);}
const fx=[];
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
 renderer.setSize(width,height,false);camera.aspect=width/height;camera.fov=width/height<.57?64:53;camera.updateProjectionMatrix();scaleY=height*.5/Math.tan(camera.fov*Math.PI/360);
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
let rows=[],levelIndex=0,level=levels[0],progress=0,phase='loading',count=6,x=0,aim=0,elapsed=0,frameTime=0,shotT=0,beamAt=0,combat=null,toastTimer=0,finishedCount=0,weapon='basic';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function setCount(n){count=n;$('count').textContent=n;countTag.textContent=n+'명';}
function showToast(s,bad=false){const a=$('toast');a.className=bad?'bad':'';a.textContent=s;a.dataset.live='true';toastTimer=1.12;}
function phaseTo(p){phase=p;ui.dataset.phase=p;panel.hidden=p==='playing';}
function buildRows(){
 for(const r of rows){scene.remove(r.g);r.tags.forEach(x=>x.remove());}rows=[];
 for(const spec of level.rows){
  const g=new T.Group();scene.add(g);const tags=[];
  if(spec.kind==='gate')for(const [side,op] of [[-1,spec.left],[1,spec.right]]){
   const xx=side*2.38,bad=isBad(op),beam=bad?neonRed:neonBlue;
   const glow=bad?glassRed:glassBlue;
   for(const edge of [-1,1]){brick(g,beam,xx+edge*2.16,1.02,0,.083,1.98,.14);brick(g,dark,xx+edge*2.16,.085,.12,.29,.18,.47);}
   brick(g,beam,xx,2.04,0,4.36,.10,.16);brick(g,glow,xx,1.05,0,4.30,1.88,.08);
   for(let i=0;i<3;i++)brick(g,beam,xx,.04,-.26-i*.15,4.26,.023,.039);
   tags.push(tag(gateName(op),bad?'harm':''));
  }
  if(spec.kind==='crate'){
   const x=spec.x;
   brick(g,goldRim,x,.34,0,1.65,.60,1.65,cylinder);brick(g,gateGold,x,.65,0,1.63,.085,1.63,cylinder);
   const ring=new T.Mesh(new T.TorusGeometry(.83,.044,7,22),gateGold);ring.rotation.x=Math.PI/2;ring.position.set(x,.8,0);g.add(ring);
   if(spec.gun==='spread'){
    for(const z of [-.13,.13]){const barrel=brick(g,cSteel,x+.16,1.06,z,1.39,.14,.15);barrel.rotation.z=.14;brick(g,gateGold,x+.73,1.14,z,.16,.14,.16);}
    brick(g,cSteel,x-.22,.89,0,.23,.25,.25);
   }else if(spec.gun==='rapid'){
    for(let i=0;i<4;i++){const a=i*Math.PI/2;brick(g,cSteel,x+.17,1.06+Math.sin(a)*.11,Math.cos(a)*.13,1.10,.073,.074);}
    brick(g,gateGold,x+.43,1.06,0,.16,.35,.36,cylinder).rotation.z=Math.PI/2;
    brick(g,cSteel,x-.32,.94,0,.39,.38,.33);
   }else{
    brick(g,cSteel,x,1.07,0,1.47,.31,.37).rotation.z=.1;
    for(let j=0;j<3;j++)brick(g,projectileMats.pulse,x+.09+j*.16,1.245,0,.085,.049,.32);
    brick(g,projectileMats.pulse,x+.78,1.13,0,.10,.20,.25);
   }
   tags.push(tag(weapons[spec.gun].name+' '+spec.n,'crate'));
  }
  if(spec.kind==='finish'){for(const side of [-1,1]){brick(g,iron,side*4.44,1.22,0,.32,2.45,.5);brick(g,warm,side*4.44,2.57,0,.43,.32,.57);}brick(g,dark,0,2.46,0,9.1,.28,.55);for(let i=0;i<18;i++)brick(g,i%2?rim:dark,-4.24+i*.5,.012,.03,.49,.026,.40);tags.push(tag('수비대 '+spec.n,'finish'));}
  if(spec.kind==='wave')tags.push(tag(foes[spec.type].name+' '+spec.n,'enemy'));
  rows.push({...spec,g,tags,done:false,trim:0,damage:0,killed:new Set(),wounds:new Map()});
 }
}
function panelCopy(top,prefix,em,body,button,fine,action,repeat=false){
 $('overline').textContent=top;$('headline').replaceChildren(prefix);const hi=document.createElement('span');hi.textContent=em;$('headline').append(hi);
 $('description').replaceChildren();body.forEach((s,i)=>{if(i)$('description').append(document.createElement('br'));$('description').append(s);});
 primary.textContent=button;primary.disabled=false;primary.onclick=action;$('fine').textContent=fine;retry.hidden=!repeat;
}
function prepare(idx){levelIndex=idx;level=levels[idx];progress=0;x=aim=0;elapsed=0;shotT=0;combat=null;fx.length=0;shots.length=0;weapon='basic';$('loadout').textContent=weapons.basic.name;beamMeshes.forEach(m=>m.visible=false);sparks.forEach(m=>m.visible=false);$('toast').dataset.live='false';ui.dataset.moved='false';setCount(level.seed);$('stageName').textContent=(idx+1)+' / '+levels.length+' · '+level.name;buildRows(); }
function start(idx){prepare(idx);phaseTo('playing');tapTone(280,.09);}
function splash(){prepare(0);phaseTo('ready');panelCopy('01 / 03　·　해안 다리','박규','라스트워',['숫자 문을 골라 병정을 늘리고','다리 끝 수비대를 돌파하세요.'],'바로 출전','손가락 좌우 드래그 · 키보드 ← →',()=>start(0));}
function outcome(win){
 phaseTo(win?'won':'lost');
 const detail=win?('살아남은 병정 '+count+'명'):('좋은 숫자 문을 골라 병정을 더 모아보세요.');
 if(win){
  finishedCount+=count;
  if(levelIndex===levels.length-1){let best=finishedCount;try{best=Math.max(best,Number(localStorage.getItem('baaq.bridge.best')||0));localStorage.setItem('baaq.bridge.best',best);}catch{}panelCopy('전 구간 완료','전선 ','돌파!', ['세 구간 누적 생존 '+finishedCount+'명','최고 기록 '+best+'명'],'처음부터 다시 하기','한 판 더 도전해볼까요?',()=>{finishedCount=0;start(0);});}
  else panelCopy('구간 '+(levelIndex+1)+' 완료','방어선 ','돌파!', [detail,'다음은 '+levels[levelIndex+1].name+'입니다.'],'다음 구간','다음 구간은 새 부대로 시작해요.',()=>start(levelIndex+1),true);
 }else panelCopy('구간 '+(levelIndex+1)+' 실패','부대가 ','밀렸어요',[detail],'다시 도전','좋은 문을 골라도 적 부대가 병력을 깎아요.',()=>start(levelIndex));
 retry.onclick=()=>{if(win)finishedCount-=count;start(levelIndex);};
 tapTone(win?640:132,.22);
}
let sound=false,ac=null;
function tapTone(freq,dur=.12){if(!sound)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type='triangle';o.frequency.setValueAtTime(freq,n);o.frequency.exponentialRampToValueAtTime(freq*.80,n+dur);g.gain.setValueAtTime(.07,n);g.gain.exponentialRampToValueAtTime(.001,n+dur);o.connect(g).connect(ac.destination);o.start();o.stop(n+dur);}catch{}}
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'🔊':'🔇';$('sound').setAttribute('aria-pressed',sound);$('sound').setAttribute('aria-label',sound?'소리 끄기':'소리 켜기');tapTone(440);};
let pointer=null,origin=0,original=0;const keys=new Set();
ui.addEventListener('pointerdown',e=>{if(phase!=='playing'||e.target.closest('button,a')||pointer!==null)return;pointer=e.pointerId;origin=e.clientX;original=aim;try{ui.setPointerCapture(e.pointerId);}catch{}});
ui.addEventListener('pointermove',e=>{if(e.pointerId!==pointer||phase!=='playing')return;if(Math.abs(e.clientX-origin)>3)ui.dataset.moved='true';aim=clamp(original+(e.clientX-origin)*9.4/width,-3.45,3.45);});
function pointerEnd(e){if(e.pointerId===pointer)pointer=null;}
ui.addEventListener('pointerup',pointerEnd);ui.addEventListener('pointercancel',pointerEnd);ui.addEventListener('lostpointercapture',pointerEnd);
window.addEventListener('keydown',e=>{if(phase==='playing'&&['ArrowLeft','ArrowRight','a','d'].includes(e.key)){e.preventDefault();keys.add(e.key);ui.dataset.moved='true';}});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',()=>{keys.clear();pointer=null;});
function burst(xx,z,bad=false){for(let i=0;i<Math.min(17,52-fx.length);i++){fx.push({x:xx,y:.92,z,vx:(rand(i+elapsed)-.5)*6,vy:1+rand(i+1)*3.5,vz:(rand(i+31)-.5)*3,l:.38+rand(i+5)*.35,bad});}}
function collision(r){
 if(r.kind==='gate'){
  const op=chooseGate(r,x),before=count;setCount(applyGate(count,op));r.done=true;
  const bad=count<before;showToast(gateName(op)+'  ·  '+count+'명',bad);burst(x,.5,bad);tapTone(bad?180:510);
  if(!count)outcome(false);
 }else if(r.kind==='crate'){r.done=true;
 }else if(r.kind==='wave'){
  const left=Math.max(0,r.n-r.trim);
  const loss=Math.min(count,Math.ceil(left*foes[r.type].loss));
  if(loss){setCount(count-loss);showToast('교전  ·  −'+loss+'명',true);tapTone(226);}
  else{showToast('적 부대 격퇴!');tapTone(440);}
  burst(0,-1,loss>0);r.done=true;
  if(!count)outcome(false);
 }else{
  const army=Math.max(0,r.n-r.trim);
  if(!army){r.done=true;outcome(count>0);return;}
  combat={time:0,initial:count,required:army,r};showToast('마지막 수비대!');
 }
}
function layoutOwn(){const n=Math.min(count,software?37:(compact?62:cap)),data=[], cols=Math.min(n,Math.min(8,Math.max(2,Math.ceil(Math.sqrt(n)*1.12))));
 const c=Math.max(1,cols), step=c>5?.56:.63;
 const center=clamp(x,-4.13+(c-1)*step/2,4.13-(c-1)*step/2);
 for(let i=0;i<n;i++){
  const ix=i%c,iz=Math.floor(i/c),len=Math.min(c,n-iz*c);
  data.push([center+(ix-(len-1)*.5)*step+(rand(i+62)-.5)*.10,1.2+iz*.48+(rand(i+6)-.5)*.16,.70+rand(i+41)*.11,1,phase==='playing'?12:7,rand(i+5)*7]);
 }return data;
}
function drawLabels(){
 for(const r of rows){
  const z=r.g.position.z;if(!r.g.visible||z<-58){r.tags.forEach(a=>a.hidden=true);continue;}
  if(r.kind==='gate'){pin(r.tags[0],-2.38,2.14,z,1.05);pin(r.tags[1],2.38,2.14,z,1.05);}
  else if(r.kind==='crate'){r.tags[0].textContent=weapons[r.gun].name+' '+Math.max(0,r.n-r.damage);pin(r.tags[0],r.x,1.50,z,.79);}
  else{r.tags[0].textContent=(r.kind==='wave'?foes[r.type].name:'수비대')+' '+Math.max(0,r.n-r.trim);pin(r.tags[0],r.lane||0,r.kind==='wave'?1.56:2.69,z-2,.65);}
 }
 if(phase==='playing'&&count)pin(countTag,clamp(x,-2.85,2.85),1.54,1.28);else countTag.hidden=true;
}
function enemyFormation(r){
 const type=r.type||'finish',form=foes[type],targetCount=r.n-r.trim;
 const limit=software?(type==='finish'?29:21):compact?(type==='finish'?43:28):(type==='finish'?65:42);
 const result=[],cols=form.cols,step=type==='mech'?1.15:form.scale*.85;
 const lane=r.lane||0;
 for(let i=0;i<r.n&&result.length<Math.min(limit,targetCount);i++){
  if(r.killed.has(i))continue;
  const j=type==='finish'&&combat?i:result.length;
  const xx=clamp(lane+(j%cols-(cols-1)*.5)*step+(rand(i+23)-.5)*.18,-4.12,4.12);
  const d=r.d+1.85+Math.floor(j/cols)*(type==='mech'?1.1:.67)+(rand(i+128)-.5)*.28;
  result.push({x:xx,d,i,r,radius:form.scale*.35,depth:form.scale*.32});
 }
 return result;
}
function shotTargets(){
 const out=[];
 for(const r of rows){
  if(r.done||r.kind==='gate'||r.d<progress-1||r.d>progress+70)continue;
  if(r.kind==='crate')out.push({x:r.x,d:r.d,r,radius:.86,depth:.57});
  else out.push(...enemyFormation(r));
 }
 return out;
}
function shoot(){
 const w=weapons[weapon],n=Math.min(w.burst,Math.max(1,Math.ceil(Math.sqrt(count)*.92)));
 const row=layoutOwn(),body=row.filter(e=>e[1]<1.51),anchor=body.length?body:row;
 for(let i=0;i<n&&shots.length<beamMeshes.length;i++){
  const from=anchor[Math.floor(i/Math.max(1,n-1)*(anchor.length-1))];
  if(!from)continue;
  const m=beamMeshes.find(b=>!b.visible);if(!m)break;
  m.material=projectileMats[weapon];m.visible=true;const xx=clamp(from[0]+.06+(rand(beamAt++)-.5)*.14,-4.15,4.15);
  const vx=(i-(n-1)*.5)*(w.spread||0)*w.speed;
  m.position.set(xx,.66,1.0);m.scale.set(weapon==='pulse'?.11:.058,weapon==='pulse'?.11:.058,weapon==='rapid'?1.29:1.03);
  m.rotation.y=-Math.atan2(vx,w.speed);
  shots.push({m,x:xx,d:progress-1.02,vx,speed:w.speed,range:w.range,power:w.power});
 }
}
function hit(shot,h){
 const {r,i}=h.target;
 if(r.done)return;
 if(r.kind==='crate'){
  r.damage=Math.min(r.n,r.damage+shot.power);
  if(r.damage<r.n){if(rand(beamAt+13)>.72)burst(h.x,progress-h.at);return;}
  weapon=r.gun;$('loadout').textContent=weapons[weapon].name;r.done=true;
  showToast(weapons[weapon].name+' 무기 획득!');tapTone(720,.18);burst(r.x,progress-r.d);return;
 }
 if(r.killed.has(i)||combat?.r===r)return;
 const hp=(r.wounds.get(i)||0)+shot.power;
 if(hp>=foes[r.type||'finish'].armor){r.killed.add(i);r.trim++;if(rand(i+beamAt)>.53)burst(h.x,progress-h.at,true);}
 else r.wounds.set(i,hp);
 if(r.kind==='wave'&&r.trim===r.n){r.done=true;showToast(foes[r.type].name+' 격퇴!');tapTone(420,.11);}
}
function advanceShots(dt){
 if(!shots.length)return;
 const targets=phase==='playing'?shotTargets():[];
 for(let j=shots.length-1;j>=0;j--){
  const shot=shots[j],res=sweepProjectile(shot,dt,targets.filter(t=>!t.r.done&&!t.r.killed.has(t.i)&&t.r!==combat?.r));
  if(res.hit){hit(shot,res.hit);shot.m.visible=false;shots.splice(j,1);continue;}
  shot.range-=res.end-shot.d;shot.d=res.end;shot.x=res.x;
  shot.m.position.set(shot.x,.66,progress-shot.d);
  if(shot.range<=.001||Math.abs(shot.x)>5.2){shot.m.visible=false;shots.splice(j,1);}
 }
}
function update(dt){
 elapsed+=dt;
 if(phase==='playing'){
  if(keys.has('ArrowLeft')||keys.has('a'))aim-=dt*9.2;
  if(keys.has('ArrowRight')||keys.has('d'))aim+=dt*9.2;
  aim=clamp(aim,-3.45,3.45);x+=(aim-x)*Math.min(1,dt*14);
  if(combat){
   const b=combat;b.time+=dt;const part=clamp(b.time/1.75,0,1);
   b.r.trim=b.r.n-b.required+Math.floor(Math.min(b.initial,b.required)*part);
   const now=b.initial-Math.floor(Math.min(b.initial,b.required)*part);
   if(now!==count)setCount(now);
   if(b.time>=1.75){b.r.done=true;combat=null;outcome(b.initial>b.required);}
  }else{
   progress+=dt*rowSpeed(level.speed,elapsed);
   const crossed=rows.filter(r=>!r.done&&r.d<=progress);
   for(const row of crossed){if(phase!=='playing'||combat)break;collision(row);}
  }
  shotT-=dt;
  if(shotT<=0&&count){shotT=weapons[weapon].cadence;shoot();}
 }
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').dataset.live='false';}
 advanceShots(dt);
 for(let i=fx.length-1;i>=0;i--){const a=fx[i];a.l-=dt;a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.vy-=dt*11;if(a.l<=0)fx.splice(i,1);}
 sparks.forEach((m,i)=>{const a=fx[i];m.visible=!!a;if(a){m.material=a.bad?neonRed:sparkMat;m.position.set(a.x,a.y,a.z);m.scale.setScalar(Math.min(.145,a.l*.46));}});
 const loop=progress%6;segments.forEach((s,i)=>{s.position.z=loop+9-i*6;s.visible=s.position.z>-(compact?92:130)&&s.position.z<15;});
 bridgeTowers.forEach((s,i)=>{s.position.z=(progress+8)%43-i*43;s.visible=s.position.z<-2;});
 const enemies=[], groups=Object.fromEntries(Object.keys(enemy).map(k=>[k,[]]));
 for(const r of rows){
  const z=progress-r.d;r.g.position.z=z;r.g.visible=!r.done&&z<4.8&&z>-109;
  if(!r.g.visible||r.kind==='gate'||r.kind==='crate')continue;
  const type=r.type||'finish',g=groups[type], form=foes[type];
  for(const unit of enemyFormation(r)){
   if(g.length>=enemyCap)break;
   const i=unit.i;
   const node=[unit.x,progress-unit.d,form.scale*(.79+rand(i+42)*.12),-1,type==='runner'?10:5+rand(i+1)*3,rand(i+3)*7,type==='mech'?1.30:type==='heavy'?1.16:1];
   g.push(node);enemies.push(node);
  }
 }
 const army=layoutOwn();setTroops(own,army,elapsed);for(const type of Object.keys(enemy))setTroops(enemy[type],groups[type],elapsed);
 const all=army.concat(enemies);shadows.count=Math.min(all.length,cap+enemyCap*3);
 for(let i=0;i<shadows.count;i++){const [a,z,s]=all[i];obj.position.set(a+.25*s,.012,z+.10*s);obj.rotation.set(-Math.PI/2,0,0);obj.scale.set(.85*s,.64*s,1);obj.updateMatrix();shadows.setMatrixAt(i,obj.matrix);}shadows.instanceMatrix.needsUpdate=true;
 const shift=x*.48,narrow=width/height<.57;camera.position.set(shift,narrow?8.05:8.25,narrow?9.1:8.65);camera.lookAt(shift,0,-5.1);camera.updateMatrixWorld();
 drawLabels();$('prog').style.transform='scaleX('+Math.min(1,progress/level.rows.at(-1).d)+')';
 const active=graphics.now();
 try{active.render(scene,camera);}catch(e){if(software)throw e;graphics.recover().render(scene,camera);}
}
splash();function frame(now){const dt=frameTime?Math.min(.055,(now-frameTime)/1000):0;frameTime=now;update(dt);requestAnimationFrame(frame);}requestAnimationFrame(frame);
