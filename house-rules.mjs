const item=(id,label)=>Object.freeze({id,label});
export const ITEMS=Object.freeze({
 tape:item('tape','테이프'),window:item('window','창문 교체'),
 paper:item('paper','새 벽지'),news:item('news','신문지'),
 paint:item('paint','방습 페인트'),roof:item('roof','지붕 수리'),
 cushion:item('cushion','쿠션 올리기'),wedge:item('wedge','받침 쐐기'),
 bowl:item('bowl','대야 받치기'),towel:item('towel','수건 감기'),gasket:item('gasket','고무 패킹 교체'),
 logs:item('logs','장작 더 넣기'),broom:item('broom','재 쓸기'),vent:item('vent','굴뚝 통로 열기'),
 rug:item('rug','깔개 덮기'),glue:item('glue','목공풀로 붙이기'),plank:item('plank','마른 판자로 교체'),
 blackout:item('blackout','암막 커튼'),sheer:item('sheer','얇은 커튼'),screen:item('screen','가림판'),
 flatmat:item('flatmat','얇고 넓은 매트'),smallmat:item('smallmat','작은 매트'),
 pendant:item('pendant','천장등'),deskLamp:item('deskLamp','책상 스탠드'),candle:item('candle','초')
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
  id:'chair',title:'춤추는 의자',prompt:'의자가 꼼짝꼼짝 춤을 춰요. 어떻게 멈출까요?',
  clue:'앉는 곳은 멀쩡해요. 빈 의자를 살짝 밀어도 한쪽 모서리가 들썩여요.',targets:['cushion','wedge'],
  correct:'wedge',success:response('chair-ok','딱! 쐐기를 끼우니 의자가 얌전해졌어요. 쿠션도 이제 미끄럼틀을 못 타요.'),
  misses:Object.freeze({cushion:response('chair-cushion','푹신해졌지만 의자는 더 크게 덜컥! 쿠션이 데굴데굴 굴러갔어요.')})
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
  correct:'roof',success:response('roof','지붕 틈이 막히자 물이 멎었어요. 비가 더 들어오지 않으니 안쪽도 마저 고칠 수 있겠어요.'),
  misses:Object.freeze({
   paint:response('wash','색은 잠깐 깨끗해졌지만, 위에서 흐르는 물에 페인트가 다시 번졌어요.'),
   paper:response('mold','새 벽지를 붙여도 위에서 계속 물이 떨어져 가장자리부터 들떴어요.')
  })
 }),
 Object.freeze({
  id:'floor',title:'삐걱이는 바닥',prompt:'한 발을 디딜 때마다 바닥이 푹 꺼져요. 뭘 바꿔야 할까요?',
  clue:'주변 판자는 단단한데, 이 판자만 물을 먹어 부풀고 밟으면 가운데가 휘어요.',targets:['rug','glue','plank'],
  correct:'plank',success:response('floor-ok','물 먹은 판자를 빼고 마른 판자를 딱 맞춰 끼웠어요. 쿵쿵 걸어도 이제 바닥이 흔들리지 않아요!'),
  misses:Object.freeze({
   rug:response('floor-rug','깔개 때문에 티는 안 났지만, 밟자 깔개째 푹! 발자국 모양 웅덩이가 생겼어요.'),
   glue:response('floor-glue','눌러 붙여 봤지만 젖은 나무가 또 휘면서 풀 자국이 갈라졌어요. 판자는 그대로 삐걱!')
  })
 }),
 Object.freeze({
  id:'sink',title:'찬장 안의 작은 폭포',prompt:'설거지만 하면 싱크대 아래가 물바다가 돼요. 뭘 해 볼까요?',
  clue:'수도꼭지는 멀쩡해요. 물이 배수구를 지날 때만 아래 배관 이음새에 물방울이 맺혀요.',targets:['bowl','towel','gasket'],
  correct:'gasket',success:response('sink-ok','고무 패킹을 갈자 물이 배관 안으로만 슝! 찬장 속 물웅덩이가 더 커지지 않아요.'),
  misses:Object.freeze({
   bowl:response('sink-bowl','대야가 물을 받아 주지만, 차오르더니 찰랑! 넘친 물이 다시 바닥으로 흘렀어요.'),
   towel:response('sink-towel','수건이 물을 먹고 무거워지더니 철퍼덕! 이음새는 여전히 새고 있어요.')
  })
 }),
 Object.freeze({
  id:'hearth',title:'연기가 방으로 돌아와요',prompt:'벽난로에 불을 피웠더니 연기가 위로 빠지지 않고 방으로 와요. 뭘 확인할까요?',
  clue:'장작에 불은 잘 붙었고 재도 많지 않아요. 그런데 연기가 굴뚝 입구 바로 아래에서 맴돌아요.',targets:['logs','broom','vent'],
  correct:'vent',success:response('hearth-ok','굴뚝 길을 열자 연기가 위로 쏙! 까만 구름이 사라지고 불꽃만 따뜻하게 남았어요.'),
  misses:Object.freeze({
   logs:response('hearth-logs','장작을 더 넣자 불은 커졌지만 연기도 더 뿜어져 나왔어요. 방이 구름 속처럼 뿌예졌어요.'),
   broom:response('hearth-broom','바닥의 재는 치웠지만 빗자루가 재 먼지를 폴폴 날렸어요. 연기는 여전히 안 빠져요.')
  })
 }),
 Object.freeze({
  id:'curtain',title:'눈부신 책 읽기',prompt:'아이가 낮에 책을 읽고 싶대요. 그런데 햇빛이 쨍해서 자꾸 눈을 찡그려요.',
  clue:'책에 비치는 햇빛만 부드러워지면 좋겠어요. 창밖도 여전히 보이면 좋겠고요.',targets:['blackout','sheer','screen'],
  correct:'sheer',success:response('curtain-ok','얇은 커튼 사이로 햇빛이 부드럽게 퍼져요. 아이가 창가에서 책을 활짝 펼쳤어요!'),
  misses:Object.freeze({
   blackout:response('curtain-blackout','눈부심은 사라졌어요. 그런데 대낮에 방이 깜깜해져 책도 안 보여요!'),
   screen:response('curtain-screen','가림판이 창문을 통째로 막았어요. 책도 창밖 풍경도 안 보여요.')
  })
 }),
 Object.freeze({
  id:'rug',title:'문 앞에 깔개를 놓아요',prompt:'발이 시리지 않게 깔개를 놓고 싶어요. 문도 활짝 열 수 있을까요?',
  clue:'문 아래 틈이 좁아요. 마루가 매끈해서 발에 밀리는 깔개는 조심해야 해요.',targets:['rug','flatmat','smallmat'],
  correct:'flatmat',success:response('rug-ok','문이 매트 위로 스르륵 지나가요. 매트가 밀리지 않으니 발도 포근하고 안전해요!'),
  misses:Object.freeze({
   rug:response('rug-thick','두툼한 깔개에 문이 턱! 문이 반쯤 열린 채 멈췄어요.'),
   smallmat:response('rug-slip','문은 열렸지만 작은 매트가 발끝에 슥 밀려나갔어요. 밟기에는 불안해요!')
  })
 }),
 Object.freeze({
  id:'lamp',title:'책상 위에 밤이 왔어요',prompt:'방 안은 밝은데 책상에 앉으면 그림이 잘 안 보여요. 어디를 밝혀 볼까요?',
  clue:'책상 위 선반이 위에서 오는 빛을 가려요. 선반 아래만 그늘이 져 있어요.',targets:['pendant','deskLamp','candle'],
  correct:'deskLamp',success:response('lamp-ok','스탠드를 켜자 책상 위가 환해졌어요. 선반 밑에 숨었던 그림이 짠! 보이네요.'),
  misses:Object.freeze({
   pendant:response('lamp-pendant','천장등을 켜도 선반이 빛을 막아요. 방은 환해졌지만 종이는 여전히 그늘에 있어요.'),
   candle:response('lamp-candle','작은 불빛이 아른거리지만 종이 끝까지는 닿지 않아요. 종이 옆에 불을 두는 건 위험해요.')
  })
 })
]);
export function freshHouse(){return {room:0,phase:'choose',selected:null,wrong:0,result:null,fixed:Object.freeze([])};}
export function chooseHouse(s,id){
 const room=ROOMS[s.room];
 if(s.phase!=='choose'||!room.targets.includes(id))return s;
 const correct=id===room.correct;
 return {...s,selected:id,phase:'show',wrong:s.wrong+Number(!correct),
  result:{correct,...(correct?room.success:room.misses[id])}};
}
export function settleHouse(s){
 if(s.phase!=='show')return s;
 if(!s.result.correct)return {...s,phase:'miss'};
 return {...s,phase:'clear',fixed:Object.freeze([...s.fixed,ROOMS[s.room].id])};
}
export function continueHouse(s){
 if(s.phase==='miss'||(s.phase==='show'&&s.result?.correct===false))return {...s,phase:'choose',selected:null,result:null};
 if(s.phase!=='clear')return s;
 if(s.room+1===ROOMS.length)return {...s,phase:'finished'};
 return {...s,room:s.room+1,phase:'choose',selected:null,result:null};
}
