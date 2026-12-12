import {levels,initialPin,pullPin} from './pin-rules.mjs?v=3';
const $=x=>document.getElementById(x), board=$('pin-board');
const S='http://www.w3.org/2000/svg';
const style={gold:'#a87843',water:'#426688',side:'#824654',route:'#567662',drain:'#526074',exit:'#795980'};
const icon={gold:'금화',water:'물',side:'불길',route:'옆길',drain:'배수구',exit:'출구'};
const locations=[[37,88],[202,88],[37,207],[202,207]];
let idx=0,state=initialPin(),awarded=new Set(),total=0;
try{const raw=JSON.parse(localStorage.getItem('baaq.pin.progress')??'[]');if(Array.isArray(raw))awarded=new Set(raw.filter(n=>Number.isInteger(n)&&levels[n]));}catch{}
for(const n of awarded)total+=levels[n].coins;
function draw(){
 const l=levels[idx],s=state;
 $('pin-level').textContent=(idx+1)+' / '+levels.length+' · '+l.name;
 $('pin-total').textContent='전달한 금화 '+total+'개';
 $('pin-message').textContent=s.message||'어느 핀부터 뽑을까요?';
 $('pin-next').hidden=s.phase!=='won';$('pin-next').textContent=idx<levels.length-1?'다음 퍼즐':'처음부터 즐기기';
 $('pin-hint').disabled=s.phase!=='play';
 const pipes=l.pins.map(p=>{
  const [x,y]=locations[p.at],removed=s.pulled.includes(p.id);
  const assets=p.kind==='gold'?Array.from({length:6},(_,i)=>'<circle cx="'+(x+35+i%3*27)+'" cy="'+(y+47-Math.floor(i/3)*13)+'" r="8" stroke="#ffe48a" stroke-width="2" fill="#d98c3f"/>').join(''):p.kind==='water'?'<path d="M'+(x+22)+' '+(y+45)+'q24 -12 48 0t42 1v15h-90z" fill="#7dccef" opacity=".82"/>':p.kind==='side'?'<path d="M'+(x+60)+' '+(y+24)+'q-24 25 0 29q22 -3 3 -26l-3 12z" fill="#ff895d"/>':'<path d="M'+(x+42)+' '+(y+36)+'h43v20h-43z" stroke="#f1c885" fill="#f1c88535" stroke-width="3" rx="5"/>';
  const dim=removed?(p.kind==='gold'||p.kind==='water'||p.kind==='side'?.10:.46):1;
  return '<path d="M'+(x+59)+' '+(y+93)+' V'+(y+112)+' H180 V320" fill="none" stroke="'+style[p.kind]+'" opacity=".55" stroke-width="7" stroke-linejoin="round"/>'+
  '<rect x="'+x+'" y="'+(y-13)+'" width="121" height="101" rx="12" fill="'+style[p.kind]+'33" stroke="'+style[p.kind]+'" stroke-width="2"/>'+
  '<text class="chamber-label" x="'+(x+60)+'" y="'+(y+8)+'" text-anchor="middle" fill="#f9e5ba" font-size="13" font-weight="800">'+icon[p.kind]+'</text>'+
  '<g opacity="'+dim+'">'+assets+'</g>'+
  '<g data-pin="'+p.id+'" role="button" tabindex="'+(removed||s.phase!=='play'?-1:0)+'" aria-label="'+p.label+'" aria-disabled="'+(removed||s.phase!=='play')+'"><rect x="'+(x-6)+'" y="'+(y+43)+'" width="134" height="46" rx="7" fill="transparent"/><g class="pinbar"><rect x="'+(x-5)+'" y="'+(y+63)+'" width="127" height="7" rx="4" fill="#ffcd6b"/><circle cx="'+(x+119)+'" cy="'+(y+66)+'" r="11" fill="#ffe397" stroke="#b26c34" stroke-width="2"/><circle cx="'+(x+119)+'" cy="'+(y+66)+'" r="4" fill="#42304b"/></g></g>';
 }).join('');
 let flow='';
 if(s.pulled.length){
  const last=l.pins.find(p=>p.id===s.pulled.at(-1));const [a,b]=locations[last.at];
  const shade=s.phase==='lost'?'#ff8061':last.kind==='water'?'#8fe1ff':'#ffdc7f';
  for(let i=0;i<6;i++)flow+='<circle r="'+(5+i%3)+'" fill="'+shade+'" stroke="#ffffff5c"><animateMotion path="M'+(a+60+(i%3-1)*9)+' '+(b+66)+' V'+(b+105)+' L180 316 L'+(s.phase==='won'?218+i*5:171+i*3)+' '+(s.phase==='won'?354:328)+'" dur="'+(.54+i*.055)+'s" begin="'+(i*.045)+'s" fill="freeze"/></circle>';
 }
 board.innerHTML='<defs><pattern id="grain" width="34" height="25" patternUnits="userSpaceOnUse"><path d="M0 24h34M18 0v24" stroke="#c8816a" stroke-opacity=".13"/></pattern></defs><rect width="360" height="400" fill="url(#grain)"/><path d="M18 62L180 22l162 40" fill="none" stroke="#d2936e" stroke-width="9" stroke-linecap="round"/><path d="M22 369h315" stroke="#a26965" stroke-width="5"/><text x="180" y="49" text-anchor="middle" fill="#fff0cb" font-size="12" font-weight="900">금화 전달 작전</text>'+pipes+'<rect x="143" y="305" width="75" height="32" rx="6" fill="'+(s.hazard&&!s.route?'#a73c4c':'#235b60')+'" stroke="#f0aa8377"/><text x="181" y="326" text-anchor="middle" fill="#fff" font-size="12" font-weight="850">'+(s.hazard&&!s.route?'뜨거운 통':s.route?'안전한 옆길':'안전해요')+'</text><rect x="208" y="345" width="49" height="22" rx="5" fill="#8d563b" stroke="#f9bd7b"/><g transform="translate(280 335)"><circle cx="0" cy="0" r="10" fill="#ffd1ac"/><path d="M-8 11h16l7 27h-30z" fill="#e398aa"/><circle cx="26" cy="12" r="7" fill="#ffcca7"/><path d="M20 20h12l4 17H16z" fill="#9dc8d6"/></g>'+flow;
}
function play(id){
 const prev=state;state=pullPin(levels[idx],state,id);
 if(state===prev)return;
 if(state.phase==='won'&&!awarded.has(idx)){
  awarded.add(idx);total+=state.coins;
  try{localStorage.setItem('baaq.pin.progress',JSON.stringify([...awarded]));}catch{}
 }
 draw();
 if(state.phase==='won')$('pin-next').focus();
 else if(state.phase==='lost')$('pin-reset').focus();
 else board.querySelector('[data-pin][aria-disabled=false]')?.focus();
}
board.addEventListener('click',e=>{const b=e.target.closest('[data-pin]');if(b)play(b.dataset.pin);});
board.addEventListener('keydown',e=>{const b=e.target.closest('[data-pin]');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();play(b.dataset.pin);}});
$('pin-hint').onclick=()=>{$('pin-message').textContent=levels[idx].hint;};
$('pin-next').onclick=()=>{idx=(idx+1)%levels.length;state=initialPin();draw();};
$('pin-reset').onclick=()=>{state=initialPin();draw();};
draw();
