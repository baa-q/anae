const enemy=(id,value,floor,requires=[],boss=false)=>({id,value,floor,requires,kind:'enemy',boss});
const gem=(id,value,floor,requires=[],kind='add')=>({id,value,floor,requires,kind});
export const stages=[
 {title:'처음엔 작은 놈부터',power:5,tip:'나보다 숫자가 작은 적만 이겨요. 같은 숫자도 패배!',nodes:[enemy('a',3,0),enemy('b',8,1),gem('g',2,1,['a']),enemy('c',17,2,['b'],true)]},
 {title:'보물 앞의 문지기',power:7,tip:'🔒 방은 아래층을 통과해야 열려요.',nodes:[enemy('a',5,0),enemy('b',11,1,['a']),gem('g',4,2,['b']),enemy('c',25,3,['b'],true)]},
 {title:'두 갈래 계단',power:8,tip:'같은 층이라도 지금 이길 수 있는 쪽부터.',nodes:[enemy('a',6,0),enemy('b',16,1,['a']),enemy('c',12,1,['a']),gem('g',7,2,['b']),enemy('d',48,3,['b','c'],true)]},
 {title:'달콤한 두 배',power:9,tip:'두 배 보석은 한 번만 쓸 수 있어요.',nodes:[gem('x',2,0,[],'times'),enemy('a',8,0),enemy('b',30,1,['a']),gem('g',3,2,['b']),enemy('c',63,3,['b'],true)]},
 {title:'먼저 열 방은?',power:11,tip:'적을 잡으면 그 숫자만큼 내 힘이 커져요.',nodes:[enemy('a',10,0),enemy('b',18,1,['a']),gem('g',8,1,['a']),enemy('c',34,2,['a']),enemy('d',20,2,['a']),enemy('e',88,3,['b','c','d'],true)]},
 {title:'두 배를 아껴라',power:10,tip:'먼저 더할까, 먼저 두 배로 만들까?',nodes:[gem('x',2,0,[],'times'),gem('g',5,1),enemy('a',25,2,['g','x'],true)]},
 {title:'경비병의 금고',power:13,tip:'보석을 지키는 경비병과 옆길을 살펴보세요.',nodes:[enemy('a',12,0),gem('x',2,0,[],'times'),enemy('b',24,1,['a']),enemy('c',45,1,['a']),gem('g',9,2,['b']),enemy('d',97,3,['c','b'],true)]},
 {title:'탑 꼭대기의 골렘',power:14,tip:'마지막 골렘까지. 두 배를 쓸 순간이 중요해요.',nodes:[enemy('a',10,0),enemy('b',13,0),gem('g',6,1,['a']),gem('x',2,1,['b'],'times'),enemy('c',38,2,['a','b']),enemy('d',65,3,['c']),enemy('e',259,4,['d'],true)]}
];
export const startStage=stage=>({power:stage.power,used:[],phase:'play',last:null});
export const available=(state,node)=>state.phase==='play'&&!state.used.includes(node.id)&&node.requires.every(id=>state.used.includes(id));
export const valueLabel=n=>n.kind==='enemy'?String(n.value):n.kind==='add'?'+'+n.value:'×'+n.value;
export function play(stage,state,id){
 const n=stage.nodes.find(x=>x.id===id);
 if(!n||!available(state,n))return state;
 if(n.kind==='enemy'&&n.value>=state.power)return {...state,phase:'fail',last:id};
 const power=n.kind==='times'?state.power*n.value:state.power+n.value,used=[...state.used,id];
 const done=stage.nodes.every(x=>x.kind!=='enemy'||used.includes(x.id));
 return {power,used,phase:done?'clear':'play',last:id};
}
// Enumerate every distinct legal decision order (including losses), independent of the UI.
export function solve(stage){
 const successes=[],losses=[];
 function visit(state,path){
  if(state.phase==='clear'){successes.push(path);return;}
  if(state.phase==='fail'){losses.push(path);return;}
  const options=stage.nodes.filter(n=>available(state,n));
  if(!options.length){losses.push(path);return;}
  for(const n of options)visit(play(stage,state,n.id),[...path,n.id]);
 }
 visit(startStage(stage),[]);
 return {successes,losses};
}
