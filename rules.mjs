const gate=(d,left,right)=>({d,left,right,kind:'gate'});
const wave=(d,n,type,lane=0)=>({d,n,type,lane,kind:'wave'});
const crate=(d,x,n,gun)=>({d,x,n,gun,kind:'crate'});
const finish=(d,n)=>({d,n,kind:'finish'});
const barricade=(d,x,n,model='block')=>({d,x,n,model,kind:'barrier'});
export const barrierModels=Object.freeze({
 block:{name:'방호벽',radius:1.03,depth:.53,height:1.15},
 rail:{name:'철제 울타리',radius:1.11,depth:.48,height:1.36}
});
export function barrierHit(row,power){
 row.damage=Math.min(row.n,row.damage+power);
 if(row.damage<row.n)return false;
 row.done=true;return true;
}
export const levels=[
 {name:'해안 다리',seed:6,speed:7.3,rows:[
  gate(17,10,-4),barricade(22,2.52,9),crate(29,-2.65,15,'heavy'),wave(32,8,'scout',2.25),
  gate(39,7,'×2'),barricade(45,-2.44,11,'rail'),wave(54,13,'scout',-.82),barricade(62,.94,12),
  gate(69,'×2',18),wave(77,15,'runner',1.68),wave(85,10,'scout',-2.16),gate(93,-9,15),
  barricade(99,-2.54,15,'rail'),crate(111,2.60,24,'rapid'),wave(114,22,'heavy',.86),barricade(122,2.44,14),
  wave(129,12,'runner',-1.9),gate(136,22,'×2'),barricade(141,2.15,20,'rail'),gate(149,14,-13),
  wave(154,17,'runner',-2.14),wave(162,25,'scout',1.9),barricade(172,-2.48,18),finish(192,69)]},
 {name:'철교 방어선',seed:8,speed:8.15,rows:[
  gate(16,-6,12),barricade(21,-2.50,11,'rail'),crate(26,2.55,19,'rapid'),wave(31,10,'scout',-2.15),
  gate(37,'×2',22),wave(45,23,'runner',-1.62),barricade(52,-2.40,20),gate(62,19,'×2'),
  wave(68,17,'scout',2.16),wave(76,27,'heavy',-.91),barricade(85,2.50,21,'rail'),gate(93,25,'×2'),
  crate(102,-2.65,34,'pulse'),wave(103,16,'runner',2.04),gate(113,'÷2',19),barricade(119,-2.65,21),
  barricade(123,2.50,19),wave(131,34,'mech',-.35),wave(138,20,'heavy',2.14),gate(146,'×2',25),
  barricade(152,-2.1,28,'rail'),gate(162,-20,25),wave(168,21,'runner',1.92),wave(176,18,'scout',-2.1),
  barricade(184,1.3,19),wave(189,13,'runner',2.10),finish(208,160)]},
 {name:'최후의 관문',seed:10,speed:9,rows:[
  gate(16,13,-8),barricade(21,2.52,13),crate(26,-2.50,20,'heavy'),wave(30,12,'scout',2.1),
  gate(36,'×2',24),wave(43,26,'runner',-1.6),barricade(50,-2.4,20,'rail'),gate(60,24,'×2'),
  wave(65,19,'runner',2.0),wave(73,35,'heavy',-1.10),barricade(81,-2.40,25),barricade(86,2.55,20,'rail'),
  gate(94,28,'×2'),crate(102,2.60,46,'pulse'),wave(108,19,'runner',-2.10),gate(117,'×2',25),
  barricade(124,-2.1,21,'rail'),wave(131,34,'mech',1.52),wave(137,21,'heavy',-2.12),gate(145,26,'×2'),
  barricade(151,2.50,29),wave(157,36,'heavy',-1.30),gate(168,68,39),barricade(174,-2.42,24,'rail'),
  wave(181,22,'mech',1.9),wave(188,20,'runner',-2.19),barricade(196,-2.4,22),gate(201,37,'×2'),finish(224,320)]}
];
export function applyGate(count,op){
 const v=typeof op==='number'?count+op:op[0]==='×'?count*Number(op.slice(1)):Math.floor(count/Number(op.slice(1)));
 return Math.max(0,Math.min(999,v));
}
export const isBad=op=>typeof op==='number'?op<0:op.startsWith('÷');
export const gateName=op=>typeof op==='number'?(op>=0?'+'+op:'−'+Math.abs(op)):op;
export const chooseGate=(row,x)=>x<0?row.left:row.right;

export const SHOT_DISTANCE=76; // camera-space road distance at expiry, even while running
export const weapons={
 basic:{name:'기본',cadence:.14,speed:53,power:1,color:0xffe1a1},
 heavy:{name:'강타',cadence:.20,speed:57,power:4,color:0xffac63},
 rapid:{name:'속사',cadence:.075,speed:67,power:1,color:0xacfbfe},
 pulse:{name:'펄스',cadence:.17,speed:61,power:3,color:0xc9a6ff},
};
export function straightRound(x,progress,weapon,levelSpeed){
 const maxScroll=rowSpeed(levelSpeed,30);
 return {x,d:progress-1.02,vx:0,speed:weapon.speed,
  range:(SHOT_DISTANCE+1.02)/(1-maxScroll/weapon.speed),power:weapon.power};
}
export const foes={
 scout:{name:'정찰병',armor:1,loss:.70,scale:.86,cols:5},
 runner:{name:'돌격병',armor:1,loss:.91,scale:.73,cols:4},
 heavy:{name:'중장갑병',armor:2,loss:.82,scale:1.13,cols:4},
 mech:{name:'전투 로봇',armor:3,loss:.87,scale:1.42,cols:3},
 finish:{name:'수비대',armor:2,loss:1,scale:1.08,cols:7},
};
export const rowSpeed=(base,t)=>base*(1+Math.min(Math.max(t,0),30)*.009);
export function sweepProjectile(shot,dt,targets) {
 const end=shot.d+Math.min(shot.range,shot.speed*dt),dx=shot.vx*(end-shot.d)/shot.speed;
 let nearest=null;
 for(const target of targets){
  const at=Math.max(shot.d,target.d-(target.depth??.30));
  if(at>end||target.d+(target.depth??.30)<shot.d)continue;
  const ratio=end===shot.d?0:(at-shot.d)/(end-shot.d),xx=shot.x+dx*ratio;
  if(Math.abs(xx-target.x)<=target.radius&&(!nearest||at<nearest.at))nearest={target,at,x:xx};
 }
 return {end,x:shot.x+dx,hit:nearest};
}
