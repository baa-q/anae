/* Original SVG illustration. Board geometry belongs to the physics module. */
export const artDefs=`
 <linearGradient id="pin-room" x2="0" y2="1"><stop stop-color="#485276"/><stop offset=".56" stop-color="#353956"/><stop offset="1" stop-color="#272437"/></linearGradient>
 <linearGradient id="pin-hair" x2=".5" y2="1"><stop stop-color="#754943"/><stop offset="1" stop-color="#3b2c39"/></linearGradient>
 <linearGradient id="pin-coat" x2=".8" y2="1"><stop stop-color="#ff9e85"/><stop offset="1" stop-color="#c55467"/></linearGradient>
 <linearGradient id="pin-blanket" x2="1" y2="1"><stop stop-color="#91e2c0"/><stop offset="1" stop-color="#4b989a"/></linearGradient>
 <linearGradient id="pin-flame-outer" x2=".3" y2="1"><stop stop-color="#ffcc6d"/><stop offset=".66" stop-color="#fc8060"/><stop offset="1" stop-color="#c75261"/></linearGradient>
 <linearGradient id="pin-flame-inner" x2="0" y2="1"><stop stop-color="#fff9b3"/><stop offset="1" stop-color="#ffab5d"/></linearGradient>
 <linearGradient id="pin-treasure" x2=".35" y2="1"><stop stop-color="#b77b62"/><stop offset="1" stop-color="#60394e"/></linearGradient>
 <radialGradient id="pin-firelight"><stop stop-color="#ffae665c"/><stop offset="1" stop-color="#ff906000"/></radialGradient>
 <radialGradient id="pin-chest-light"><stop stop-color="#ffdb753c"/><stop offset="1" stop-color="#ffe09d00"/></radialGradient>
`;

export const family=`
 <g class="pin-family-anchor" transform="translate(94 343)">
 <ellipse cx="-2" cy="25" rx="44" ry="5" fill="#201e2ed0"/>
 <g class="pin-family">
  <path d="M-34 5q-3-16 17-20q13-7 23 4L8 4q15 1 19 12q2 7-10 9h-45q-12-3-6-20z" fill="url(#pin-coat)" stroke="#4d3549" stroke-width="2.4"/>
  <path d="M-21 20q-7-9 2-16m-12 15q5 3 16 4" fill="none" stroke="#ac5265" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M-21 23h13q4 3 0 4h-21q-5-2-1-4zM12 23q15-3 16 1q0 3-9 3H7q-5-2 5-4z" fill="#f0aa79" stroke="#684354" stroke-width="1.3"/>
  <g class="pin-family-face">
   <path d="M-36-38q-8-8 2-14q8-4 13 3q6-8 16-2q15 8 13 24q4 10-4 16q-6 7-21 7q-17 0-20-16z" fill="url(#pin-hair)" stroke="#402c3f" stroke-width="2.2"/>
   <path d="M-36-42q-9-5-11 3q-2 7 6 8q4 0 9-5z" fill="#8f5754" stroke="#462f43" stroke-width="1.5"/>
   <path d="M-38-42l-5 2l5 4z" fill="#fbbe79"/>
   <path d="M-17-43q9 3 18 10q5 12-2 20q-5 7-17 6q-12-1-17-10q-6-10 2-18q10-1 16-8z" fill="#ffcfaa" stroke="#5e3e49" stroke-width="1.8"/>
   <path d="M-33-19q-4-9 0-14q6-5 14-9q5 8 19 10l-1-5q-5-13-18-12q-13 0-17 8q-6 8-1 21z" fill="#764946"/>
   <path d="M-33-34q9-5 14-10" fill="none" stroke="#a77358" stroke-width="1.5" stroke-linecap="round"/>
   <path d="M-17-29q2-2 5 0m8 0q2-2 4 0" fill="none" stroke="#765061" stroke-width="1.4" stroke-linecap="round"/>
   <ellipse class="pin-blink" cx="-14.5" cy="-24.2" rx="1.8" ry="2.7" fill="#3d3047"/><ellipse class="pin-blink" cx="-3.8" cy="-23.9" rx="1.7" ry="2.5" fill="#3d3047"/>
   <circle cx="-15" cy="-25" r=".55" fill="#fffbef"/><circle cx="-4" cy="-24.8" r=".55" fill="#fffbef"/>
   <ellipse cx="-21" cy="-19.5" rx="3.8" ry="1.8" fill="#f49595" opacity=".83"/>
   <path class="pin-mouth pin-mouth-idle" d="M-12-17q3 3 6 0" fill="none" stroke="#864e5a" stroke-width="1.4" stroke-linecap="round"/>
   <path class="pin-mouth pin-mouth-win" d="M-14-18q6 4 11 0q-4 9-11 0" fill="#c76472" stroke="#854354" stroke-width="1.1"/>
   <path class="pin-mouth pin-mouth-worry" d="M-13-15q4-4 8-1" fill="none" stroke="#864e5a" stroke-width="1.4" stroke-linecap="round"/>
  </g>
  <path d="M-8-10q-7-4-13-3l-1 4q4 5 14 5l10-4l-4-3z" fill="#fae39d" stroke="#87604e" stroke-width="1.2"/>
  <g class="pin-baby">
   <path d="M6-7q7-12 20-5q13 8 10 20q-2 13-16 13q-16 0-20-15q-3-6 6-13z" fill="url(#pin-blanket)" stroke="#3d6570" stroke-width="2"/>
   <path d="M2 8q10 3 19 11m13-15q-14 1-24 11" fill="none" stroke="#e1f3cf" stroke-opacity=".76" stroke-width="1.5"/>
   <ellipse cx="19" cy="-6" rx="11" ry="10" fill="#ffd6b1" stroke="#6c5360" stroke-width="1.5"/>
   <path d="M13-14q2-6 7-2q1 1-2 3q4-1 6 1" fill="none" stroke="#98705d" stroke-width="1.4" stroke-linecap="round"/>
   <ellipse cx="16" cy="-7" rx="1.2" ry="1.7" fill="#4c364d"/><ellipse cx="23" cy="-6.7" rx="1.2" ry="1.7" fill="#4c364d"/>
   <path d="M18-3q2 2 4 0" fill="none" stroke="#a85b68" stroke-width="1.1" stroke-linecap="round"/>
   <ellipse cx="12.5" cy="-3" rx="2" ry="1" fill="#ee9e9d"/><ellipse cx="26" cy="-2.6" rx="2" ry="1" fill="#ee9e9d"/>
  </g>
  <path d="M-24-2q7 9 18 11L9 8q8-4 10 0q3 5-8 7q-20 3-33-4" fill="#ffc7a1" stroke="#9b655f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g class="pin-celebration" fill="#ffe19e"><path d="M19-41l3 6l6 2l-6 2l-3 6l-2-6l-6-2l6-2z"/><path d="M34-31l2 4l4 1l-4 1l-2 4l-1-4l-4-1l4-1z"/></g>
 </g>`;

export function flame(f){
 const burner=f.y+f.h-6,c=f.x+f.w/2;
 return `<g id="pin-stove"><ellipse cx="${c}" cy="${burner-11}" rx="44" ry="35" fill="url(#pin-firelight)" id="pin-fireglow"/>
 <rect x="${f.x+4}" y="${burner}" width="${f.w-8}" height="12" rx="5" fill="#7f5360" stroke="#e5a676" stroke-width="1.5"/>
 <path d="M${f.x+12} ${burner+6}h${f.w-24}" stroke="#e9a275" stroke-opacity=".72" stroke-width="2" stroke-dasharray="4 3"/>
 <g id="pin-fire" transform="translate(${c} ${burner+1})">
 <g id="pin-fire-strength"><g class="pin-flame-outer"><path d="M-24-2q-8-10-3-19q1 5 8 6q-5-12 8-25q-2 10 4 13q11-10 11-20q14 12 10 24q5-3 8-10q9 9 4 18q7 0 10-5q3 13-7 19z" fill="url(#pin-flame-outer)" stroke="#d97768" stroke-width="1.1"/>
 <path class="pin-flame-heart" d="M-15-2q-5-5 2-14q-1 5 3 6q7-5 9-16q7 8 4 14q5-1 9-7q7 12-1 17z" fill="url(#pin-flame-inner)"/></g>
 <g class="pin-embers" fill="#ffe6a0"><circle cx="-15" cy="-38" r="1.7"/><circle cx="18" cy="-35" r="1.3"/><circle cx="10" cy="-46" r="1.25"/><circle cx="-3" cy="-48" r="1.1"/><circle cx="23" cy="-28" r="1.15"/></g></g>
 </g><path id="pin-wet-ashes" d="M${c-22} ${burner+3}q12-7 24-2t22-1q-7 7-24 7t-22-4Z" fill="#91cfe5" opacity="0"/></g>`;
}

export const treasure=`
 <g id="pin-receptacle">
 <ellipse cx="276" cy="352" rx="62" ry="44" fill="url(#pin-chest-light)"/>
 <ellipse cx="276" cy="376" rx="43" ry="4" fill="#241e33"/>
 <path d="M235 346q40-10 81 0l-7 31h-68z" fill="url(#pin-treasure)" stroke="#494053" stroke-width="2"/>
 <path d="M239 351q36 9 74 0m-72 14q34 9 69 0" fill="none" stroke="#e4af78" stroke-width="1" opacity=".7"/>
 <path d="M247 348l4 29m49-30l-4 30" stroke="#edbc7c" stroke-width="3"/>
 <ellipse cx="276" cy="347" rx="42" ry="6" fill="#ebae72" stroke="#503b4c" stroke-width="2"/>
 <ellipse cx="276" cy="347" rx="35" ry="3.6" fill="#463647"/>
 <g id="pin-chest-fill" fill="url(#brass)" visibility="hidden"></g>
 <rect x="266" y="355" width="20" height="13" rx="4" fill="#ffd486" stroke="#7e5251" stroke-width="1.7"/>
 <path d="M276 358a2 2 0 011 3.8l1 2.3h-4l1-2.3a2 2 0 011-3.8" fill="#674555"/>
 </g>`;

export const goldCoin='<circle r="4.9" cx=".65" cy=".65" fill="#9b5c35"/><circle r="4.5" fill="url(#brass)" stroke="#ffeab1" stroke-width=".8"/><circle r="3.15" fill="none" stroke="#ca8b50" stroke-width=".7"/><path d="M0-2l.65 1.35L2 0l-1.35.65L0 2l-.65-1.35L-2 0l1.35-.65z" fill="#fff2a9"/><path d="M-3-2.6l1.4-.65" stroke="#fffbee" stroke-linecap="round" stroke-width=".6"/>';
