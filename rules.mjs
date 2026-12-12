const gate=(d,left,right)=>({d,left,right,kind:'gate'});
const wave=(d,n,type,lane=0)=>({d,n,type,lane,kind:'wave'});
const crate=(d,x,n,gun)=>({d,x,n,gun,kind:'crate'});
const finish=(d,n)=>({d,n,kind:'finish'});
export const levels=[
 {name:'해안 다리',seed:6,speed:7.3,rows:[gate(17,10,-4),crate(29,-2.65,15,'heavy'),gate(39,7,'×2'),wave(55,12,'scout',-.8),gate(69,'×2',18),wave(80,14,'runner',1.5),gate(93,-9,15),crate(111,2.60,24,'rapid'),wave(120,20,'heavy',.8),gate(134,20,'×2'),gate(149,14,-13),wave(164,24,'scout',-.8),finish(182,56)]},
 {name:'철교 방어선',seed:8,speed:8.15,rows:[gate(16,-6,12),crate(25,2.55,19,'rapid'),gate(36,'×2',23),wave(49,18,'runner',1.35),gate(64,-14,'×2'),wave(80,22,'heavy',-.85),gate(94,28,'×2'),crate(103,-2.65,35,'pulse'),gate(115,'÷2',19),wave(129,31,'mech'),gate(145,'×2',23),gate(161,-20,27),finish(188,108)]},
 {name:'최후의 관문',seed:10,speed:9,rows:[gate(16,13,-8),crate(24,-2.50,20,'heavy'),gate(34,'×2',24),wave(48,22,'runner',1.4),gate(64,'÷2','×2'),wave(77,31,'heavy',-.95),gate(90,32,'×2'),crate(101,2.60,45,'pulse'),gate(112,'×2',-21),wave(125,45,'mech'),gate(139,28,'×2'),wave(153,54,'heavy',-.8),gate(167,'×2',46),finish(190,205)]}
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
