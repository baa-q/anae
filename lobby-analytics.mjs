import {analyticsFor} from './arcade-analytics.mjs?v=1';
import {GA_MEASUREMENT_ID} from './arcade-analytics-config.mjs?v=1';
const send=analyticsFor('lobby');
send('arcade_home_view');
window.addEventListener('pageshow',e=>{if(e.persisted)send('arcade_home_view');});
const details=document.getElementById('arcade-stats');
if(GA_MEASUREMENT_ID&&details){
 details.hidden=false;
 const control=document.getElementById('arcade-stats-opt');
 try{
  control.checked=localStorage.getItem('anae-stats-off')!=='1';
  control.addEventListener('change',()=>{
   if(control.checked)localStorage.removeItem('anae-stats-off');
   else localStorage.setItem('anae-stats-off','1');
   window['ga-disable-'+GA_MEASUREMENT_ID]=!control.checked;
  });
 }catch{control.disabled=true;}
}
