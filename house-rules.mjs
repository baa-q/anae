const item=(id,label)=>Object.freeze({id,label});
export const ITEMS=Object.freeze({
 tape:item('tape','테이프'),window:item('window','창문 교체'),
 paper:item('paper','새 벽지'),news:item('news','신문지'),
 paint:item('paint','방습 페인트'),roof:item('roof','지붕 수리')
});
const response=(fx,text)=>Object.freeze({fx,text});
export const ROOMS=Object.freeze([
 Object.freeze({
  id:'wind',title:'눈바람이 들어와요',prompt:'깨진 창문 사이로 눈이 날려요. 뭘 고칠까요?',
  clue:'창틀은 멀쩡하지만 유리 한 칸이 깨져 있어요.',targets:['tape','window'],
  correct:'window',success:response('window','탁! 새 창문이 닫히자 눈바람이 멎었어요.'),
  misses:Object.freeze({tape:response('tape','잠깐 막혔지만, 바람에 테이프가 툭 떨어졌어요.')})
 }),
 Object.freeze({
  id:'damp',title:'깨끗해 보이면 끝?',prompt:'누수는 막았는데 벽에 얼룩이 남았어요. 이제 뭘 할까요?',
  clue:'천장에서는 물이 떨어지지 않지만 벽에 작은 물방울이 맺혀 있어요.',targets:['paper','news','paint'],
  correct:'paint',success:response('paint','벽을 말리고 방습 페인트를 칠했어요. 얼룩이 다시 번지지 않아요.'),
  misses:Object.freeze({
   paper:response('mold','깨끗해진 줄 알았는데… 습기 때문에 벽지가 들뜨고 반점이 올라왔어요.'),
   news:response('news','신문지가 습기를 빨아들여 금세 축 늘어졌어요.')
  })
 }),
 Object.freeze({
  id:'leak',title:'아까랑 같은 얼룩?',prompt:'새 얼룩이 또 생겼어요. 이번에도 같은 방법이면 될까요?',
  clue:'이번엔 천장 틈에서 물이 떨어져 벽을 타고 내려와요.',targets:['paint','paper','roof'],
  correct:'roof',success:response('roof','지붕 틈이 막히자 똑똑 떨어지던 물이 멎었어요. 이제 따뜻하게 쉴 수 있어요.'),
  misses:Object.freeze({
   paint:response('wash','색은 잠깐 깨끗해졌지만, 위에서 흐르는 물에 페인트가 다시 번졌어요.'),
   paper:response('mold','새 벽지를 붙여도 위에서 계속 물이 떨어져 가장자리부터 들떴어요.')
  })
 })
]);
export function freshHouse(){return {room:0,phase:'choose',selected:null,wrong:0,result:null};}
export function chooseHouse(s,id){
 const room=ROOMS[s.room];
 if(s.phase!=='choose'||!room.targets.includes(id))return s;
 const correct=id===room.correct;
 return {...s,selected:id,phase:'show',wrong:s.wrong+Number(!correct),
  result:{correct,...(correct?room.success:room.misses[id])}};
}
export function settleHouse(s){return s.phase==='show'?{...s,phase:s.result.correct?'clear':'miss'}:s;}
export function continueHouse(s){
 if(s.phase==='miss')return {...s,phase:'choose',selected:null,result:null};
 if(s.phase!=='clear')return s;
 if(s.room+1===ROOMS.length)return {...s,phase:'finished'};
 return {...s,room:s.room+1,phase:'choose',selected:null,result:null};
}
