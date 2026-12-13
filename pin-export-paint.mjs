import {levels} from './pin-rules.mjs';
import {potMasks} from './pin-board-art.mjs';
import {writeFileSync} from 'node:fs';
const svg=(body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 360 480">${body}</svg>`;
for(let i=0;i<levels.length;i++){
 const a=potMasks(levels[i],i);
 for(const [kind,body] of Object.entries(a))writeFileSync('/tmp/pin22-'+i+'-'+kind+'.svg',svg(body));
}
