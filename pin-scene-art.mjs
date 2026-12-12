/* Optional painterly asset layer; interactive geometry is rendered separately. */
const assets=['snow','hearth','greenhouse','workshop','dawn'];
const familyFile='./pin-family-story.webp?v=8';
function dim(){return '<rect width="360" height="480" fill="#243750" opacity=".18"/>';}
export function sceneArt(stage,layer='background'){
 const theme=assets[stage]||assets[0];
 if(layer==='family'){
  return `<g class="pin-story-family" aria-hidden="true"><ellipse cx="175" cy="437" rx="77" ry="8" fill="#332737" fill-opacity=".25"/><image x="104" y="315" width="186" height="124" href="${familyFile}" preserveAspectRatio="xMaxYMax meet"/></g>`;
 }
 return `<g class="pin-story-background" aria-hidden="true"><image x="0" y="0" width="360" height="480" preserveAspectRatio="xMidYMid slice" href="./pin-stage-${theme}.webp?v=8"/>${dim()}</g>`;
}
