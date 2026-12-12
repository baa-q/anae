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
  gate(17,10,-4),barricade(22,2.52,9),crate(29,-2.65,15,'heavy'),wave(32,8,'scout',2.25),gate(39,7,'×2'),
  barricade(45,-2.44,11,'rail'),wave(54,13,'scout',-.82),barricade(62,.94,12),gate(69,'×2',18),wave(77,15,'runner',1.68),
  wave(85,10,'scout',-2.16),gate(93,-9,15),barricade(99,-2.54,15,'rail'),crate(111,2.60,24,'rapid'),
  wave(114,20,'heavy',.86),barricade(123,2.44,13),wave(130,10,'runner',-1.9),gate(136,20,'×2'),
  barricade(143,.22,16,'rail'),gate(151,14,-13),wave(156,13,'runner',2.14),wave(165,24,'scout',-1.0),barricade(174,2.48,16),finish(186,56)]},
 {name:'철교 방어선',seed:8,speed:8.15,rows:[
  gate(16,-6,12),barricade(21,-2.50,11,'rail'),crate(26,2.55,19,'rapid'),wave(31,10,'scout',-2.15),gate(37,'×2',23),
  wave(47,19,'runner',1.62),barricade(54,-2.40,16),gate(64,-14,'×2'),wave(70,12,'scout',2.16),wave(80,23,'heavy',-.91),
  barricade(88,2.50,18,'rail'),gate(95,28,'×2'),crate(104,-2.65,35,'pulse'),wave(105,12,'runner',2.04),gate(116,'÷2',19),
  barricade(121,-2.65,19),barricade(121,2.50,16),wave(132,31,'mech',-.35),wave(140,16,'heavy',2.14),gate(148,'×2',23),
  barricade(155,.43,20,'rail'),gate(163,-20,27),wave(169,18,'runner',-1.92),wave(179,14,'scout',2.1),finish(193,108)]},
 {name:'최후의 관문',seed:10,speed:9,rows:[
  gate(16,13,-8),barricade(21,2.52,13),crate(26,-2.50,20,'heavy'),wave(30,12,'scout',2.1),gate(36,'×2',24),
  wave(46,23,'runner',1.6),barricade(54,-2.4,18,'rail'),gate(64,'÷2','×2'),wave(69,14,'runner',2.0),wave(79,31,'heavy',-1.10),
  barricade(85,-2.40,20),barricade(85,2.55,15,'rail'),gate(92,32,'×2'),crate(101,2.60,45,'pulse'),wave(103,15,'runner',-2.10),
  gate(114,'×2',-21),barricade(121,.20,23,'rail'),wave(130,37,'mech',.86),wave(138,17,'heavy',-2.12),gate(145,28,'×2'),
  barricade(151,2.50,22),wave(158,38,'heavy',-1.05),gate(170,'×2',46),barricade(176,-2.42,25,'rail'),
  wave(182,20,'mech',1.7),wave(191,19,'runner',-2.10),finish(204,205)]}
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
