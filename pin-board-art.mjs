import {brushSprite} from './pin-brush-art.mjs?v=22';
import {sceneArt} from './pin-scene-art.mjs?v=8';
import {artDefs,flame} from './pin-art.mjs?v=22';
const line=s=>'M'+s.x1+' '+s.y1+'L'+s.x2+' '+s.y2;
const cavities=[
 ['M55 56Q85 39 119 56V141L133 181L153 210L182 237L220 251Q292 260 286 321L274 350L243 358L212 337L166 314L126 284L92 243L68 195L55 140Z'],
 ['M244 52Q272 37 304 52V128L302 142L264 158L214 181L166 201L121 224L96 225V204L167 171L209 146L244 121Z','M96 211L140 217L167 251L214 266L254 284L274 309V350L244 362L230 346L196 306L159 277L116 251L96 237Z','M133 58Q162 48 191 58V117H133Z'],
 ['M55 46Q85 29 115 46V122L142 140L180 150L217 179L249 205L276 254L284 296L274 350L247 360L212 292L168 250L148 306V269L133 227L107 199L78 181L55 151Z'],
 ['M61 53Q94 41 127 53V130L145 150L154 179L153 224L146 245L171 254L222 280L258 307L274 350L245 366L217 345L174 311L140 289L106 267L98 246L104 240L93 208L78 173L61 148Z','M226 55Q262 43 298 55V131L279 170L233 168L226 132Z'],
 ['M41 43Q72 29 103 43V120L111 143L131 155L157 187L190 211L216 247L243 258L273 267V351L219 360L216 282L190 248L153 230L123 209L86 190L56 164L41 130Z','M268 45Q296 32 324 45V112L306 151L283 192L270 226L273 267L243 258L220 235L212 209L220 185L249 148L268 115Z','M137 58Q166 49 197 58V117H137Z']
];
const rims=[['#ffa68c','#d38373','#75404c'],['#eeb37d','#c58061','#70414a'],['#ffd2a8','#d48e7e','#80536c'],['#ffcb9a','#c38c70','#67404e'],['#ffcd9a','#d39171','#825258']];

const label={gold:'금화',water:'물',route:'다리',weight:'저울추',exit:'출구'};
const glass='M221 381Q247 373 273 381L268 410Q265 420 247 420Q229 420 226 410Z';
function jar(){return `<g class="pin-jar">
 ${brushSprite('jar',211,372,72,53)}
 <g clip-path="url(#pin-jar-mask)"><g id="pin-chest-fill" fill="url(#pin-gold-face)"></g></g>
 ${brushSprite('glass',218,380,56,37)}
 </g>`;}
function weightScene(scale,lock){
 if(!scale)return '';
 const pan=x=>`<path d="M${x-5} 171l-14 17m24-17 14 17" fill="none" stroke="#e9c784" stroke-width="1.15"/>${brushSprite('pan',x-21,182,42,18)}`;
 return `<g id="pin-scale">
 <path d="M282 165v65m-21 1h42" stroke="#673a48" stroke-width="8" stroke-linecap="round"/>
 <path d="M282 167v60m-18 1h36" stroke="#ffc87c" stroke-width="4" stroke-linecap="round"/>
 <path id="pin-scale-link-shadow" d="M112 244 191 228 305 179" fill="none" stroke="#432f46" stroke-width="3.2"/>
 <path id="pin-scale-link" d="M112 244 191 228 305 179" fill="none" stroke="#fac281" stroke-width="1.35"/>
 <g id="pin-scale-arm">
  <path d="M251 170Q267 163 282 173Q296 163 309 170" fill="none" stroke="#a45c4b" stroke-width="6" stroke-linecap="round"/>
  <path d="M251 169Q267 162 282 172Q296 162 309 169" fill="none" stroke="#ffda97" stroke-width="2.7" stroke-linecap="round"/>
  ${pan(257)}${pan(307)}
  <g id="pin-seated-weight" opacity="0" transform="translate(255 174)">${cargoArt.weight}</g>
 </g>
 <circle cx="282" cy="173" r="5.2" fill="#a65b44" stroke="#ffe3a5" stroke-width="1.6"/>
 <circle cx="282" cy="172.5" r="1.55" fill="#fae595"/>
 </g>
 <g id="pin-latch"><path d="${line(lock)}" stroke="#ae724e" stroke-width="8" stroke-linecap="round"/><path d="${line(lock)}" stroke="#ffe2ad" stroke-width="2.3" stroke-linecap="round"/></g>`;}
export function potMasks(level,idx){
 const walls=level.rails.map(({svg})=>`<path d="${svg}" fill="none" stroke="#fff" stroke-width="13"/>`).join('');
 const inside=cavities[idx].map(d=>`<path d="${d}" fill="#fff"/>`).join('');
 // The paint uses the exact same curves as the solver; it is a separate art layer.
 return {walls:`<g stroke-linecap="round" stroke-linejoin="round">${walls}</g>`,inside};
}
export function boardArt(level,idx,{backdrop=true}={}){
 const rim=rims[idx], tubes=cavities[idx];
 const rails=level.rails.map(({svg})=>`<path d="${svg}" fill="none" stroke="#492e44" stroke-opacity=".74" stroke-width="15"/><path d="${svg}" fill="none" stroke="url(#pin-rail)" stroke-width="10.5"/><path transform="translate(0 -2)" d="${svg}" fill="none" stroke="#fff1d6" stroke-opacity=".67" stroke-width="2.2"/>`).join('');
 return `<defs>${artDefs}<image id="pin-brush-sheet" href="./pin-brush-22.webp" width="392" height="520"/>
 <linearGradient id="pin-tube" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#322139"/><stop offset=".45" stop-color="${rim[2]}"/><stop offset="1" stop-color="#a56770"/></linearGradient>
 <linearGradient id="pin-rail" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffddae"/><stop offset=".4" stop-color="${rim[0]}"/><stop offset=".8" stop-color="${rim[1]}"/><stop offset="1" stop-color="#ac6870"/></linearGradient>
 <linearGradient id="pin-glass" x1="0" x2="1" y1="0" y2=".76"><stop stop-color="#b6f3ff" stop-opacity=".67"/><stop offset=".25" stop-color="#74b3ef" stop-opacity=".41"/><stop offset=".59" stop-color="#399bc4" stop-opacity=".35"/><stop offset=".89" stop-color="#95e7ee" stop-opacity=".64"/><stop offset="1" stop-color="#f9ffff" stop-opacity=".78"/></linearGradient>
 <linearGradient id="pin-rim-blue" x2="0" y2="1"><stop stop-color="#d1b9ff"/><stop offset=".55" stop-color="#8c6adb"/><stop offset="1" stop-color="#4e4594"/></linearGradient>
 <radialGradient id="pin-gold-face" cx=".35" cy=".26" r=".81"><stop stop-color="#fff2a3"/><stop offset=".58" stop-color="#ffd058"/><stop offset="1" stop-color="#f19b28"/></radialGradient>
 <linearGradient id="pin-brass" x2=".22" y2="1"><stop stop-color="#ffe899"/><stop offset=".55" stop-color="#e9a64f"/><stop offset="1" stop-color="#a85640"/></linearGradient>
 <radialGradient id="pin-stone" cx=".27" cy=".21" r=".85"><stop stop-color="#9da5b5"/><stop offset=".54" stop-color="#5f6a82"/><stop offset="1" stop-color="#363b54"/></radialGradient>
 <linearGradient id="pin-pin" x2="0" y2="1"><stop stop-color="#e5fdff"/><stop offset=".26" stop-color="#82e2ff"/><stop offset=".6" stop-color="#50bafa"/><stop offset="1" stop-color="#307ac5"/></linearGradient>
 <linearGradient id="pin-ring" x2=".83" y2="1"><stop stop-color="#d8fbff"/><stop offset=".23" stop-color="#8fe7ff"/><stop offset=".64" stop-color="#55bfff"/><stop offset="1" stop-color="#2263b1"/></linearGradient>
 <linearGradient id="pin-eclipse" x2="0" y2="1"><stop stop-color="#101940" stop-opacity=".37"/><stop offset=".34" stop-color="#252241" stop-opacity=".06"/><stop offset="1" stop-color="#201838" stop-opacity=".11"/></linearGradient>
 <clipPath id="pin-jar-mask"><path d="${glass}"/></clipPath>
 </defs>${backdrop?`<rect width="360" height="480" fill="url(#pin-room)"/>${sceneArt(idx,'background')}<rect width="360" height="480" fill="url(#pin-eclipse)"/>`:''}
 ${sceneArt(idx,'family')}
 <image class="pin-clay-tube" href="./pin-pot-${idx+1}-paint.webp?v=22" x="0" y="0" width="360" height="480" data-painted-pot="${idx+1}"/>
 ${level.heat?flame(level.heat):''}
 <g id="pin-detour" visibility="hidden" stroke-linecap="round" fill="none">${level.deckRail?`<path d="${level.deckRail.svg}" stroke="#38525b" stroke-width="12"/><path d="${level.deckRail.svg}" stroke="#a4d1b3" stroke-width="7"/><path d="${level.deckRail.svg}" stroke="#e4f4c8" stroke-width="2"/>`:''}</g>
 ${weightScene(level.scale,level.lock)}
 ${jar()}
 <g id="pin-bars">${level.pins.map(p=>{
  const dx=p.x2-p.x1,dy=p.y2-p.y1,dd=Math.hypot(dx,dy),len=dd+46,angle=Math.atan2(dy,dx)*180/Math.PI;
  return `<g id="pin-wall-${p.id}" class="pin-track" style="--pin-dx:${dx/dd*len}px;--pin-dy:${dy/dd*len}px">
   <g transform="translate(${p.x2} ${p.y2}) rotate(${angle})">
    ${brushSprite('shaft',-dd-4,-12,dd-5,24)}${brushSprite('ring',-21,-21,42,42)}
   </g></g><text x="${(p.x1+p.x2)/2}" y="${(p.y1+p.y2)/2+20}" class="pin-label" id="pin-label-${p.id}" text-anchor="middle">${p.id==='right'?'오른쪽 금화':label[p.kind]}</text>`;
 }).join('')}</g>
 <g id="pin-bodies"></g><g id="pin-particles"></g>`;
}
export const cargoArt={
 gold:brushSprite('coin',-5.6,-5.6,11.2,11.2),
 water:brushSprite('water',-4.4,-6,8.8,11.6),
 weight:brushSprite('stone',-14,-14,28,28)
};
