// Original vector artwork for the fixed 640 × 800 quarter-view world.
// Runtime places avatars, currents, build machines and interaction pads over this static ground.
const use=(id,x,y,s=1)=>`<use href="#river-${id}" transform="translate(${x} ${y}) scale(${s})"/>`;
const fr=(i,k=0)=>((Math.sin((i+1)*127.1+(k+1)*311.7)*43758.5453)%1+1)%1;
const along=(a,b,step,fn)=>Array.from({length:Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step)+1},(_,i,all)=>i).map((i,_,arr)=>{const t=i/(arr.length-1);return fn(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),i);}).join('');
const forest=Array.from({length:53},(_,i)=>{
 const x=fr(i)*680-20,y=115+.56*x-96-fr(i,2)*(60+Math.max(0,x*.35)),s=.45+fr(i,3)*.65;
 return {x,y,s,alt:i%4===0};
}).filter(p=>p.y>1).sort((a,b)=>a.y-b.y);
// A clear snow apron frames the fence. Near pines sit in loose edge clusters,
 // not a continuous wall; scattered shadows and stones read as separate depth layers.
const foreground=[
 {x:9,y:605,s:.84,alt:true},{x:55,y:638,s:1.05},{x:-15,y:681,s:.69},
 {x:99,y:718,s:.56,alt:true},{x:151,y:767,s:.88},{x:42,y:792,s:.64},
 {x:590,y:603,s:.50},{x:630,y:636,s:.88,alt:true},{x:598,y:680,s:1.02},
 {x:632,y:731,s:.79},{x:534,y:774,s:.67,alt:true},{x:609,y:823,s:1.06}
];
const tree=({x,y,s,alt})=>use(alt?'bluepine':'pine',x.toFixed(1),y.toFixed(1),s.toFixed(2));
const fence=(a,b)=>along(a,b,14,(x,y,i)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" style="color:${['#b57c60','#ad7458','#bd8d6b','#b68261'][i%4]}"><use href="#river-log"/></g>`);
const waterTexture=Array.from({length:35},(_,i)=>{
 const x=fr(i,8)*650-5,y=115+.56*x+(fr(i,9)-.5)*120,w=5+33*fr(i,10),op=(.12+.22*fr(i,7)).toFixed(2);
 return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q${(w*.47).toFixed(0)} ${(w*.16).toFixed(0)} ${w.toFixed(0)} ${(w*.56).toFixed(0)}" fill="none" stroke="#ccfaff" stroke-width="${i%3?1.8:3}" opacity="${op}" stroke-linecap="round"/>`;
}).join('');
const grit=Array.from({length:42},(_,i)=>{
 const x=fr(i,7)*566+40,y=fr(i,13)*318+328;
 return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(1.1+fr(i,14)*3).toFixed(1)}" ry=".85" fill="${i%3===0?'#ffdfba':'#987158'}" opacity=".25"/>`;
}).join('');
export function riverSvg(){return `
<defs>
 <linearGradient id="river-snow-fill" x1="0" x2=".56" y2="1"><stop stop-color="#d1dce5"/><stop offset=".48" stop-color="#e7edf1"/><stop offset="1" stop-color="#afbfcf"/></linearGradient>
 <linearGradient id="river-water-fill" x1=".18" x2=".72" y2=".75"><stop stop-color="#3b7f9e"/><stop offset=".41" stop-color="#86c5da"/><stop offset=".76" stop-color="#58a6c1"/><stop offset="1" stop-color="#3c7d9e"/></linearGradient>
 <linearGradient id="river-dirt" x1=".08" x2=".76" y2="1"><stop stop-color="#d9b6a6"/><stop offset="1" stop-color="#bc9388"/></linearGradient>
 <linearGradient id="river-pineleaf" x1="0" x2="1" y2=".8"><stop stop-color="#9dbaca"/><stop offset=".5" stop-color="#7d99ad"/><stop offset="1" stop-color="#546d88"/></linearGradient>
 <linearGradient id="river-roof" x1=".25" x2=".72" y2="1"><stop stop-color="#f1f4f4"/><stop offset="1" stop-color="#c0cbd3"/></linearGradient>
 <linearGradient id="river-parka" x1="0" x2="1" y2=".65"><stop stop-color="#6fcfe9"/><stop offset=".48" stop-color="#289cd1"/><stop offset="1" stop-color="#195274"/></linearGradient>
 <linearGradient id="river-fishskin" x1=".18" x2=".84" y2="1"><stop stop-color="#8ac6d0"/><stop offset=".40" stop-color="#638ea4"/><stop offset="1" stop-color="#304f73"/></linearGradient>
 <radialGradient id="river-cast-shadow"><stop stop-color="#556074" stop-opacity=".42"/><stop offset=".62" stop-color="#657586" stop-opacity=".25"/><stop offset="1" stop-color="#6a788a" stop-opacity="0"/></radialGradient>
 <linearGradient id="river-steel-table" x1=".06" x2=".75" y2="1"><stop stop-color="#e8edf0"/><stop offset=".55" stop-color="#b4bec5"/><stop offset="1" stop-color="#80909e"/></linearGradient>
 <linearGradient id="river-log-cut" x1="0" x2=".81" y2="1"><stop stop-color="#f5d6ac"/><stop offset="1" stop-color="#cca27c"/></linearGradient>
 <linearGradient id="river-gold-wood" x1=".2" x2=".67" y2="1"><stop stop-color="#f5cd91"/><stop offset="1" stop-color="#c99758"/></linearGradient>
 <pattern id="river-ice-cracks" patternUnits="userSpaceOnUse" width="156" height="132"><path d="m-8 57 39 21 19-12 19 13 30-1m20-39 25 13 18-5m-104 69 18-16 27 12m42-12 18 9" stroke="#9ee1ea" stroke-width="1.9" fill="none" opacity=".33"/></pattern>
 <clipPath id="river-flow-clip"><path d="M0 43 640 402v144L0 187Z"/></clipPath>
 <clipPath id="river-yard-clip"><path d="M26 456 251 325 602 522 377 655Z"/></clipPath>
 <g id="river-pine">
  <ellipse cx="13" cy="6" rx="35" ry="12" transform="rotate(15 13 6)" fill="url(#river-cast-shadow)"/>
  <path d="M-6-15h12v17l-6 4-6-4Z" fill="#795d51"/><path d="M0-6h6V2L0 6Z" fill="#544e57"/>
  <path d="M0-73Q14-49 20-40l-8-1 16 20c-3 10-22 19-30 18-10 2-25-2-28-10l15-24-8-1Q-10-53 0-73Z" fill="url(#river-pineleaf)" stroke="#8296a7" stroke-width=".66"/>
  <path d="M1-72Q13-49 19-42L7-43l2 8-11-4-12 4-8-5Q-9-53 1-72Z" fill="#f0f7f9"/>
  <path d="M5-49q10 15 21 26L12-24l1 8-12-7-13 2-6 6-9-1 12-22 6 1Z" fill="#dce8ee"/>
  <path d="M13-40 27-22 16-18l-7-2 1-13Z" fill="#8baec1" opacity=".74"/>
  <path d="M-5-69 0-73l-4 33-12 6-6-6Z" fill="#f6fbfc" opacity=".64"/>
 </g>
 <g id="river-bluepine"><use href="#river-pine"/><path d="M1-70 23-23 13-10 2-6 7-23 5-31Z" fill="#52728e" opacity=".22"/></g>
 <g id="river-log">
  <ellipse cx="3" cy="3.5" rx="10" ry="5.4" fill="url(#river-cast-shadow)"/>
  <path d="M-6.4-15V-1q0 4.6 6.4 4.6T6.4-1v-14Z" fill="currentColor" stroke="#8c6657" stroke-width=".75"/>
  <path d="M.9-16h5.4V-1Q6.2 2.4.9 3.6Z" fill="#704c3f" opacity=".28"/>
  <path d="M-4.6-13V0M3-12V1" stroke="#ecd0ad" stroke-width=".53" opacity=".33"/>
  <ellipse cy="-15" rx="6.45" ry="4.2" fill="url(#river-log-cut)" stroke="#a17455" stroke-width=".66"/>
  <ellipse cy="-15" rx="3.9" ry="2.45" fill="none" stroke="#91745d" stroke-width=".65" opacity=".55"/>
  <ellipse cy="-15" rx="1.9" ry="1.14" fill="none" stroke="#91745d" stroke-width=".46" opacity=".61"/>
  <path d="m.3-15 2.5 3.4" stroke="#9f7259" stroke-width=".46" opacity=".6"/>
 </g>
 <g id="river-rock"><ellipse cx="4" cy="3" rx="21" ry="8" fill="#617990" opacity=".21"/><path d="m-18-4 12-14 18-3 10 12-2 13-24 4-15-6Z" fill="#86a3b8"/><path d="m-18-4 12-14 18-3 10 12-13 5-16 4Z" fill="#eef6fa"/><path d="m10-4 12-5-2 13-24 4v-8Z" fill="#7493aa"/></g>
 <g id="river-fisher">
  <ellipse cx="2" cy="2.2" rx="19.5" ry="7" fill="#35485f" opacity=".35"/>
  <path d="M-10-9h8v9l-4 2h-7l-2-4Zm11-1h8l4 9-4 3H3L0-2Z" fill="#39475b" stroke="#21374f" stroke-width="1.4"/>
  <path d="M-11-28Q0-36 12-29l4 17-5 7-19 1-7-6Z" fill="url(#river-parka)" stroke="#2a4b66" stroke-width="1.8"/>
  <path d="m-11-13 20 3 6-4-1 6-5 4-16 1-5-4Z" fill="#e1eff0"/><path d="m1-30 3 23m-11-10 3 3" stroke="#174d70" stroke-width="1.3" opacity=".8"/>
  <path d="M-10-29q-7 2-8 10l3 6 4-1 4-12m18-2q6 2 9 11l-1 4-5 1-4-11" fill="#2787b7" stroke="#294f6b" stroke-width="1.3"/>
  <path d="M-17-18q-2 6 1 7t5-4Zm32-2 4 1 1 4-4 3-3-5Z" fill="#caa877"/>
  <path d="M-11-35q-5-13 5-18 14-4 19 6 3 8-2 15L-2-27Z" fill="#dce8e7" stroke="#526a78" stroke-width="1.4"/>
  <path d="M-8-42q2-11 12-10 9 2 10 10l-7 2-11-3Z" fill="url(#river-parka)"/>
  <ellipse cx="4" cy="-37" rx="7.7" ry="7.5" fill="#dfad88"/>
  <path d="M-1-34q5 5 12-1l-2 5-5 3-6-4Z" fill="#eaf1ec"/>
  <circle cx="7" cy="-39" r="1.45" fill="#2c3f52"/><path d="m11-36 2 1-2 1Z" fill="#9a6759"/>
 </g>
 <g id="river-helper"><use href="#river-fisher"/><path d="M-11-46q4-8 13-7l9 4 3 7-7 2-12-3-6 1Z" fill="#657f98"/><path d="M-10-14 0-12l3 7-9 3-6-3Z" fill="#344f68" opacity=".7"/></g>
 <g id="river-guest"><use href="#river-helper"/><path d="M-9-42q-1-9 10-10 10 0 12 10l-6 2-12-3Z" fill="#9b8682"/></g>
 <!-- Fish are styled in the reference silhouette, but friendly and with no gore. -->
 <g id="river-prey">
  <ellipse cy="5" rx="26" ry="11" fill="#285b75" opacity=".31"/>
  <path d="m-17-1-14-10 3 9-4 9 15-5Z" fill="#507888" stroke="#355b77" stroke-width="1.25"/>
  <path d="M-11-8Q0-20 14-13l9 7q12 7 2 13-15 12-31 5-18-6-11-14Z" fill="url(#river-fishskin)" stroke="#365775" stroke-width="1.4"/>
  <path d="M-2-12q3-7 9-11l9 10Z" fill="#517a97"/><path d="m-2 0-7 7 12 1 6-2Z" fill="#406783" opacity=".83"/>
  <path d="M13 4q6 7 14-1-3 8-13 7Z" fill="#c5e4e7"/>
  <circle cx="19" cy="-2" r="3.1" fill="#f6fbeb"/><circle cx="20" cy="-2" r="1.6" fill="#253a4a"/><path d="m-10-6 7-5 13 1" stroke="#c2e8ed" opacity=".38" stroke-width="1.8" fill="none" stroke-linecap="round"/>
 </g>
 <g id="river-steak"><ellipse cy="4" rx="15" ry="5" fill="#4d5167" opacity=".27"/><path d="M-14-4 10-8l6 8-5 5-23-2Z" fill="#b9a899" stroke="#756e6e"/><path d="M-14-6 10-10l6 8-6 5-22-2Z" fill="#ffedd6" stroke="#d1a588"/><path d="M-9-4 2-8l10 4-3 5-17-2Z" fill="#e99276"/><path d="M-5-3q6-3 12 0l-4 3Z" fill="#faccaa"/><path d="m-13-7 19-3-5 3-10 2Z" fill="#edf4dc" opacity=".93"/></g>
 <g id="river-note"><path d="m-12-2 13-7 13 6v4L1 8l-13-5Z" fill="#2d762e" stroke="#265b28" stroke-width="1"/><path d="m-12-3 13-7 13 6-13 8Z" fill="#7bd54b"/><path d="m-8-3 9-5 9 4-8 5Z" fill="none" stroke="#c1ef87" stroke-width=".9"/><ellipse cx="1" cy="-4" rx="3" ry="1.4" fill="#398c34"/></g>
 <g id="river-tool">
  <ellipse cy="4" rx="25" ry="10" fill="#465768" opacity=".32"/><path d="m-20 1 3-18 12-7 20 2 7 15v8l-19 9Z" fill="#365674" stroke="#29465c" stroke-width="1.7"/><path d="m-22-4 1-10 11-9 19-3 12 9 3 10-21 12Z" fill="#d4e9e9"/><path d="m-15-9 3-11 14-5 13 6 3 11-15 8Z" fill="#cd7955" stroke="#844d3c" stroke-width="1.8"/><path d="m3-26 12 7 3 11-15 8Z" fill="#b56046"/><path d="M3-18q-4-24 7-49l30-41" fill="none" stroke="#794f43" stroke-width="5.6" stroke-linecap="round"/><path d="M2-19q-4-25 6-49l31-42" fill="none" stroke="#e7ad61" stroke-width="2.8" stroke-linecap="round"/><path d="m39-110 28 20" stroke="#deeaf5" stroke-width="1.7"/><circle cx="67" cy="-90" r="4.4" fill="#f79b7f" stroke="#f8e3c5" stroke-width="1.2"/><circle cx="3" cy="-20" r="5.3" fill="#a4b4af"/>
 </g>
</defs>
<rect width="640" height="800" fill="url(#river-snow-fill)"/>
<!-- Angular snow strata inside the scene replace the old distant horizon. -->
<path d="M0 11 105 0l82 21 61-9 98 43 110 22 192 105v88L0 35Z" fill="#edf2f5"/>
<path d="M0 58 84 57l79 35 109 25 59 43 39 7 77 57 141 69 53 12v50L0 90Z" fill="#bbccd9" opacity=".55"/>
<path d="M0 566 153 608l82 39 42 58 112 30 66 65H0Z" fill="#cedee9"/>
<path d="M640 541 602 582l-55 21-40 46-53 30-1 48-55 72h242Z" fill="#cadde7"/>
<path d="m0 630 96 5 72 37 40 60 108 30 95 38H0Z" fill="#e5eef3"/>
<path d="M640 648 578 664l-58 53-51 16-23 67h194Z" fill="#e9f4f8"/>
<path d="M0 52 640 410v141L0 193Z" fill="#769daf" opacity=".37"/>
<path d="M0 41 640 400v150L0 191Z" fill="#f0f8fb"/>
<path d="M0 47 640 405v138L0 185Z" fill="url(#river-water-fill)"/>
<path d="M0 47 640 405v138L0 185Z" fill="url(#river-ice-cracks)"/>
<path d="M0 58 640 416m0 112L0 170" stroke="#b5edf9" stroke-width="2" opacity=".54" fill="none"/>
<path d="M0 45 640 403m0 140L0 185" stroke="#f0f6f7" stroke-width="3" opacity=".83" fill="none"/>
<g clip-path="url(#river-flow-clip)">${waterTexture}</g>
<g>${forest.map(tree).join('')}</g>
<g opacity=".86">${[[18,278,.9],[56,316,.8],[82,266,.53],[596,593,.67],[561,666,.65],[16,537,.63],[94,544,.61],[482,737,.87]].map(([x,y,s])=>use('rock',x,y,s)).join('')}</g>
<!-- Yard: two thick visible faces and stained orange soil inside the round log fence. -->
<path d="M20 459 251 332 611 532 379 680Z" fill="#666777" opacity=".22"/>
<path d="M26 456 377 655 602 522v15L376 672 26 470Z" fill="#9f766b" stroke="#926d63" stroke-width="1.1"/>
<path d="m377 655 225-133v15L376 672Z" fill="#815f59"/>
<path d="M26 456 251 325 602 522 377 655Z" fill="url(#river-dirt)" stroke="#ad847b" stroke-width="2"/>
<path d="M37 455 251 333 590 523 377 646Z" fill="none" stroke="#ead0bf" opacity=".38" stroke-width="2"/>
<g clip-path="url(#river-yard-clip)">${grit}<path d="m209 387 169 87 110 58m-268-9 158 75 68 5" fill="none" stroke="#a97e65" stroke-width="5" opacity=".092" stroke-linecap="round"/></g>
<!-- Back fence/shore hatch is open by the rod, as in the reference. -->
${fence([27,455],[140,388])}
${fence([187,360],[246,327])}
<g aria-hidden="true"><ellipse cx="128" cy="405" rx="91" ry="19" fill="url(#river-cast-shadow)" transform="rotate(-13 128 405)"/></g>
<!-- Counter faces the players below it. -->
<g transform="translate(170 443)" data-world-id="market">
 <ellipse cx="2" cy="5" rx="79" ry="17" fill="url(#river-cast-shadow)" transform="rotate(-16 2 5)"/><path d="m-69 5 118-30 26 13L-41 22Z" fill="#775d54" opacity=".15"/>
 <path d="m-67-10 110-34 27 16v13L-41 20-67 7Z" fill="#956345" stroke="#8d624d" stroke-width="1.05"/>
 <path d="m-67-10 110-34 27 16-111 36Z" fill="url(#river-gold-wood)" stroke="#936b4c" stroke-width="1.1"/>
 <path d="m-67-10 110-34 27 16-2 2-27-15-106 33Z" fill="#ffe5ad" opacity=".67"/>
 <path d="M-57-11 51-43m-98 44 108-35m-94 55V10m81-21v11" fill="none" stroke="#a26c45" opacity=".64" stroke-width="1.25"/>
 <path d="m-43 8 109-35v2L-43 11Z" fill="#fff0bf" opacity=".48"/>
 <path d="m-63 6 19 10m86-28 20-6m-19-12 12 7" fill="none" stroke="#815942" opacity=".52" stroke-width=".8"/>
 <g opacity=".88"><use href="#river-steak" transform="translate(32 -26) scale(.43)"/><use href="#river-steak" transform="translate(45 -19) scale(.38)"/><use href="#river-note" transform="translate(-44 -1) scale(.34)"/></g>
</g>
<!-- Brown cabin split into left/right wall planes; roof and working window on shore. -->
<!-- Recruitment cabin on the same ground axes as the yard. -->
<g transform="translate(250 321)" data-world-id="hire">
 <ellipse cx="9" cy="13" rx="48" ry="16" fill="url(#river-cast-shadow)" transform="rotate(14 9 13)"/>
 <path d="M-46 1-3-23 45 4v5L2 33-46 6Z" fill="#718c9d" stroke="#627d92" stroke-width=".85"/>
 <path d="M-46 1-3-23 45 4 2 28Z" fill="#a8c9d6" stroke="#758fa2" stroke-width=".85"/>
 <path d="M-41 1-3-20 39 4M-36 5 7-19M-28 9 15-15M-20 13 23-11M-12 17 31-7" fill="none" stroke="#e1eef0" stroke-width=".72"/>
 <path d="M-38-27 0-48 0-11-38 10Z" fill="#84aab9" stroke="#627f92" stroke-width="1"/>
 <path d="M0-48 37-27V10L0 31Z" fill="#c1e0e8" stroke="#627f92" stroke-width="1"/>
 <path d="M-38-27 0-6 0 31-38 10Z" fill="#9ebfce" stroke="#627f92" stroke-width="1"/>
 <path d="M-34-23-3-6m-31-10L-3 1m-31-10L-3 8m-31-10L-3 15m-31-10L-3 22M3-1l30-17M3 6l30-17M3 13 33-4M3 20 33 3" fill="none" stroke="#7398ad" stroke-width=".8" opacity=".68"/>
 <path d="M-38-26v36l4 2v-36ZM-2-6v35l3 2V-4Zm37-21v36l3-1v-36Z" fill="#e2eceb"/>
 <path d="M5 23V0l15-8v23Z" fill="#f3dfb2" stroke="#ffffff" stroke-width="2.8"/>
 <path d="M8 21V1l10-5v19Z" fill="#edae65"/><path d="M9 17V4l7-4v13Z" fill="#ffe4ad"/>
 <path d="M7 24l12-7 6 3-13 7z" fill="#e5f2f4" stroke="#738e9c" stroke-width=".6"/>
 <circle cx="15" cy="11" r="1" fill="#966642"/>
 <path d="M22 2v-11l9-5v11Z" fill="#ffe3ac" stroke="#edf4f1" stroke-width="2.4"/>
 <path d="M26-11V0m-4-5 9-5" fill="none" stroke="#9a845f" stroke-width=".7"/>
 <path d="M-30-11v11l17 9V-2Z" fill="#f3d594" stroke="#dfe9e6" stroke-width="2.2"/>
 <path d="m-30-5 17 9m-8-11v11" fill="none" stroke="#9d8566" stroke-width=".75"/>
 <path d="M-46-29-18-70 24-46-3-5Z" fill="#728a9f" stroke="#5b768c" stroke-width="1.05"/>
 <path d="M-18-70 0-72 44-47 24-46Z" fill="#8099ad" stroke="#5b768c" stroke-width="1.05"/>
 <path d="M24-46 44-47 41-28-3-5Z" fill="#7894aa" stroke="#5b768c" stroke-width="1.05"/>
 <path d="M-47-32-20-73 0-75 44-50 26-47-2-8Z" fill="url(#river-roof)" stroke="#859dae" stroke-width="1.05"/>
 <path d="M-20-73 25-48-2-8-47-32Z" fill="#f3f8f7" stroke="#a4b9c5" stroke-width=".72"/>
 <path d="M-15-70 1-72l39 22-14 1Z" fill="#dce8ed"/>
 <path d="M-47-32-2-8l4-4 5 1 4-6 4 1 2-4 8-8-6 3-5 6-9 3-4 5-3-1Z" fill="#d1e3eb" opacity=".88"/>
 <g transform="translate(-22 12)"><ellipse cx="2" cy="7" rx="10" ry="4.8" fill="#65787d" opacity=".35"/><path d="M-2-16h2v22h-2" fill="#788c95"/><circle cx="-1" cy="-11" r="10" fill="#39858e" stroke="#e7f7ef" stroke-width="1.4"/><circle cx="-4" cy="-13" r="2" fill="#ffe6a8"/><circle cx="2" cy="-12" r="1.85" fill="#ffe6a8"/><path d="M-7-8q3-3.4 6 .4m0 .8q2.6-3.3 6 .3" fill="none" stroke="#fff1c8" stroke-width="1.35" stroke-linecap="round"/></g>
</g>
<!-- Cutter: a steel work surface and a recessed dark toothed trough. -->
<g transform="translate(282 489)" data-world-id="cut">
 <ellipse cx="14" cy="13" rx="75" ry="19" fill="url(#river-cast-shadow)" transform="rotate(29 14 13)"/><path d="m-50-15 35-17 101 56-37 22Z" fill="#806461" opacity=".28"/>
 <path d="m-49-17 30-18 100 55v7L48 47-49-9Z" fill="#885f50" stroke="#795242" stroke-width="1.6"/>
 <path d="m-49-17 30-18 100 55-33 20Z" fill="#b2a6a4" stroke="#837873" stroke-width="1.2"/>
 <path d="m-15 .1 23-13 65 35-24 14Z" fill="#655f6b" stroke="#70616c" stroke-width="1.2"/>
 ${Array.from({length:9},(_,j)=>`<path d="M${(-7+j*7).toFixed(0)} ${(-2+j*3.8).toFixed(1)}l7-4 3 10-8 3Z" fill="${j%2?'#9c918e':'#ad9b98'}" stroke="#695c62" stroke-width=".7"/>`).join('')}
 <path d="m-45-20 25-16 36 23-28 16Z" fill="url(#river-steel-table)" stroke="#777a83" stroke-width="1.1"/>
 <path d="m-44-20 24-14 35 21" fill="none" stroke="#edf3f4" stroke-width="1.6"/>
 <path d="m-42-19 29 19 26-13m-23 19 58 32 27-15" fill="none" stroke="#e6d9d3" stroke-width="1" opacity=".67"/>
 <path d="m-42-13 24 14m24-14 63 35" fill="none" stroke="#554e58" opacity=".42"/>
 <circle cx="-36" cy="-21" r="1" fill="#677284"/><circle cx="49" cy="34" r="1.1" fill="#e0d9da"/>
 <path d="m-17-13 9-1 8 5-8 5-11-5Z" fill="#b2c86c" stroke="#697b4b" stroke-width="1"/>
</g>
<!-- Non-interactive foreground fence is drawn after the yard to keep the raised edge legible. -->
${fence([26,456],[377,655])}
${fence([377,655],[602,522])}
<path d="m47 673 83 16 66 51 96 47M552 640l-38 28-22 4-45 39" fill="none" stroke="#91a5bd" opacity=".36" stroke-width="3"/>
<g opacity=".84">${[[104,646,.61],[166,679,.42],[277,720,.72],[378,763,.62],[544,711,.50],[575,582,.56],[26,738,.56]].map(([x,y,s])=>use('rock',x,y,s)).join('')}</g>
<g>${foreground.map(tree).join('')}</g>
`;}
