/* Optional painterly asset layer; interactive geometry is rendered separately. */
const assets=['snow','hearth','greenhouse','workshop','dawn','snow'];
const familyFile='./pin-family-mended-24.webp';
function dim(){return '<rect width="360" height="480" fill="#243750" opacity=".18"/>';}
export function sceneArt(stage,layer='background'){
 const theme=assets[stage]||assets[0];
 if(layer==='family'){
  return `<g class="pin-story-family" aria-hidden="true"><ellipse cx="182" cy="448" rx="93" ry="8" fill="#332737" fill-opacity=".25"/><image x="102" y="316" width="192" height="133" href="${familyFile}" preserveAspectRatio="xMaxYMax meet"/></g>`;
 }
 return `<g class="pin-story-background" aria-hidden="true"><image x="0" y="0" width="360" height="480" preserveAspectRatio="xMidYMid slice" href="./pin-stage-${theme}.webp?v=8"/>${dim()}</g>`;
}
