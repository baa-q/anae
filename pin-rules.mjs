const level=(name,coins,pins,hint)=>({name,coins,pins,hint});
export const levels=[
 level('첫 금화',12,[{id:'gold',label:'금화 핀',at:0,kind:'gold'}],'불길을 옆 통으로 빼낸 다음 금화 핀을 뽑으세요.'),
 level('한 번 식혀요',18,[{id:'water',label:'물 핀',at:0,kind:'water'},{id:'gold',label:'금화 핀',at:1,kind:'gold'}],'물을 내려 불길을 끄고, 그다음 금화를 보내세요.'),
 level('안전한 옆길',22,[{id:'gold',label:'금화 핀',at:0,kind:'gold'},{id:'route',label:'옆길 핀',at:1,kind:'route'}],'옆길 핀을 뽑으면 금화가 불길을 피해 돌아가요.'),
 level('통부터 열어요',28,[{id:'gold',label:'금화 핀',at:0,kind:'gold'},{id:'water',label:'물 핀',at:1,kind:'water'},{id:'drain',label:'배수구 핀',at:2,kind:'drain'}],'배수구, 물, 금화 순서. 배수구가 닫힌 채 물을 내리면 통이 넘쳐요.'),
 level('마지막 금화 꾸러미',36,[{id:'drain',label:'배수구 핀',at:0,kind:'drain'},{id:'water',label:'물 핀',at:1,kind:'water'},{id:'gold',label:'금화 핀',at:2,kind:'gold'},{id:'exit',label:'출구 핀',at:3,kind:'exit'}],'배수구·물로 길을 준비하고 금화를 내린 뒤, 출구를 열어 전달하세요.')
];
levels[0].pins.unshift({id:'side',label:'불길 빼는 핀',at:1,kind:'side'});
export function initialPin(){return {pulled:[],phase:'play',hazard:true,route:false,held:false,coins:0,message:''};}
export function pullPin(l,s,id){
 if(s.phase!=='play'||s.pulled.includes(id))return s;
 const pin=l.pins.find(k=>k.id===id);
 if(!pin)return s;
 const n={...s,pulled:[...s.pulled,id],message:''};
 const lost=msg=>({...n,phase:'lost',message:msg});
 const win=()=>({...n,phase:'won',held:false,coins:l.coins,message:'금화 '+l.coins+'개 전달 성공!'});
 switch(pin.kind){
  case 'side': return {...n,hazard:false,message:'불길이 옆 통으로 빠졌어요.'};
  case 'route': return {...n,route:true,message:'금화가 돌아갈 옆길이 열렸어요.'};
  case 'drain': return {...n,message:'배수구를 열었어요.'};
  case 'water':
   if(l.pins.some(p=>p.kind==='drain')&&!s.pulled.includes('drain'))return lost('배수구가 닫혀 있어 물이 넘쳤어요.');
   return {...n,hazard:false,message:'물로 불길을 껐어요!'};
  case 'gold':
   if(s.hazard&&!s.route)return lost('금화가 불길에 떨어졌어요. 다른 핀부터 뽑아보세요.');
   if(l.pins.some(p=>p.kind==='exit'))return {...n,held:true,message:'금화가 아래 통에 도착했어요. 이제 출구를 열어요.'};
   return win();
  case 'exit':
   if(!s.held)return lost('금화가 오기 전에 출구가 열려버렸어요.');
   return win();
 }
 return s;
}
