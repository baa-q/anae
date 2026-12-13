import {GA_MEASUREMENT_ID} from './arcade-analytics-config.mjs?v=1';
const BASE='https://baa-q.github.io';
const PATHS={lobby:'/anae/',bridge:'/anae/bridge.html',pins:'/anae/pins.html',ice:'/anae/ice.html',archer:'/anae/archer.html',house:'/anae/house.html',tower:'/anae/tower.html',water:'/anae/water.html',dog:'/anae/dog.html',park:'/anae/park.html'};
const EVENTS=new Set(['arcade_home_view','arcade_game_start','arcade_stage_reach','arcade_stage_attempt','arcade_stage_clear','arcade_stage_fail','arcade_stage_retry','arcade_game_clear','arcade_game_fail','arcade_game_replay','arcade_support_click']);
export const validMeasurementId=id=>typeof id==='string'&&/^G-[A-Z0-9]{6,16}$/.test(id)?id:null;
function allowedBrowser(win,id){
 if(win['ga-disable-'+id]||win.navigator?.globalPrivacyControl===true||['1','yes'].includes(win.navigator?.doNotTrack)||win.doNotTrack==='1')return false;
 try{if(win.localStorage?.getItem('anae-stats-off')==='1')return false;}catch{return false;}
 return true;
}
export function installAnalytics(game,{win=globalThis.window,doc=globalThis.document,measurementId=GA_MEASUREMENT_ID,version=''}={}){
 const id=validMeasurementId(measurementId),path=PATHS[game];
 const no=()=>{};
 if(!id||!path||win?.location?.origin!==BASE||!(win.location.pathname===path||(game==='lobby'&&win.location.pathname==='/anae/index.html'))||!doc?.head||!allowedBrowser(win,id))return no;
 let loaded=false;
 return (event,{stage,outcome}={})=>{
  if(!EVENTS.has(event)||!allowedBrowser(win,id))return;
  try{
   if(!loaded){
    win.dataLayer=win.dataLayer??[];
    win.gtag=win.gtag??function(){win.dataLayer.push(arguments);};
    win.gtag('js',new Date());
    win.gtag('set','url_passthrough',false);
    win.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
     cookie_expires:60*60*24*90,page_location:BASE+path,page_referrer:''});
    const script=doc.createElement('script');script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    script.async=true;script.referrerPolicy='no-referrer';doc.head.append(script);loaded=true;
   }
   const params={send_to:id,arcade_game:game,page_location:BASE+path,page_referrer:''};
   if(/^v\d{1,4}$/.test(version))params.arcade_release=version;
   if(Number.isInteger(stage)&&stage>=1&&stage<=40)params.arcade_stage=String(stage);
   if(['miss','clear','timeout','rated_high','rated_mid','rated_low','hero','gate','barrier','wave','draw'].includes(outcome))params.arcade_outcome=outcome;
   win.gtag('event',event,params);
  }catch{/* Statistics cannot disable a game. */}
 };
}
export function playMetrics(emit=()=>{}){
 let started=false,over=false,failed=false,completed=false;
 const reached=new Set();
 const send=(event,stage,outcome)=>{try{emit('arcade_'+event,{stage,outcome});}catch{}};
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=40;
 function start(){
  if(started||over)return;
  started=true;send('game_start');
 }
 function enter(stage){
  if(!started||over||!valid(stage)||reached.has(stage))return;
  reached.add(stage);send('stage_reach',stage);
 }
 return {
  enter,
  begin(stage){if(over||!valid(stage))return;start();enter(stage);},
  attempt(stage){if(over||!valid(stage))return;start();enter(stage);send('stage_attempt',stage);},
  clear(stage,outcome='clear'){if(started&&valid(stage)&&reached.has(stage))send('stage_clear',stage,outcome);},
  fail(stage,outcome='miss'){if(started&&valid(stage)&&reached.has(stage))send('stage_fail',stage,outcome);},
  retry(stage){if(started&&valid(stage)&&reached.has(stage))send('stage_retry',stage);},
  finish(continuePlay=false){if(started&&!completed){completed=true;over=!continuePlay;send('game_clear');}},
  gameFail(outcome='miss'){if(started&&!over&&!failed){failed=true;send('game_fail',undefined,outcome);}},
  replay(){if(started)send('game_replay');this.reset();},
  donate(){if(completed)send('support_click');},
  reset(){started=false;over=false;failed=false;completed=false;reached.clear();}
 };
}
export function analyticsFor(game){
 const version=globalThis.document?.querySelector('[data-release="'+(game==='lobby'?'site':game)+'"] b')?.textContent??'';
 return installAnalytics(game,{version});
}
export function gameMetrics(game){return playMetrics(analyticsFor(game));}
