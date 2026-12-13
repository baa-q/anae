import test from 'node:test';
import assert from 'node:assert/strict';
import {installAnalytics,playMetrics} from './arcade-analytics.mjs';
test('game, reach, attempt, fail, clear, retry, and replay are independent counters',()=>{
 const out=[],m=playMetrics((name,data)=>out.push([name,data]));
 m.enter(1);m.attempt(-1);m.attempt(1);m.fail(1);m.retry(1);m.attempt(1);m.fail(1);m.retry(1);m.attempt(1);m.clear(1);
 m.enter(2);m.enter(2);m.attempt(2);m.clear(2,'rated_low');m.finish();m.finish();m.donate();m.replay();m.attempt(1);
 const count=n=>out.filter(([v])=>v==='arcade_'+n).length;
 assert.equal(count('game_start'),2);
 assert.equal(count('stage_reach'),3);
 assert.equal(count('stage_attempt'),5);
 assert.equal(count('stage_fail'),2);
 assert.equal(count('stage_retry'),2);
 assert.equal(count('stage_clear'),2);
 assert.equal(count('game_clear'),1);
 assert.equal(count('game_replay'),1);
 assert.equal(count('support_click'),1);
});
test('after market victory, optional orders can still be played without recounting the base victory',()=>{
 const out=[],m=playMetrics((event,meta)=>out.push([event,meta]));
 m.attempt(1);m.clear(1);m.finish(true);
 m.attempt(2);m.fail(2,'timeout');m.retry(2);m.attempt(2);m.clear(2);m.finish();
 assert.equal(out.filter(([k])=>k==='arcade_game_clear').length,1);
 assert.equal(out.filter(([k,p])=>k==='arcade_stage_attempt'&&p.stage===2).length,2);
});
const id='G-ARCADEQA01';
const setup=(url='https://baa-q.github.io/anae/house.html?private=flag',opts={},off=null)=>{
 const scripts=[];const win={location:new URL(url),navigator:opts,localStorage:{getItem:()=>off}};
 const doc={head:{append:tag=>scripts.push(tag)},createElement:()=>({})};
 return {win,doc,scripts,measurementId:id,version:'v3'};
};
test('production only; no advertising, custom identifier, or original query data',()=>{
 for(const config of [setup('http://localhost:8050/anae/house.html'),setup(undefined,{globalPrivacyControl:true}),setup(undefined,{doNotTrack:'1'}),setup(undefined,{},'1'),{...setup(),measurementId:null}]){
  installAnalytics('house',config)('arcade_game_start');assert.equal(config.scripts.length,0);
 }
 const c=setup(),send=installAnalytics('house',c);
 send('unapproved_event',{stage:1});assert.equal(c.scripts.length,0);
 send('arcade_stage_attempt',{stage:3,outcome:'personal data',name:'do not include'});send('arcade_game_start');
 assert.equal(c.scripts.length,1);
 const cmds=c.win.dataLayer.map(a=>Array.from(a));
 const config=cmds.find(a=>a[0]==='config');
 assert.equal(config[2].allow_google_signals,false);assert.equal(config[2].allow_ad_personalization_signals,false);assert.equal(config[2].send_page_view,false);
 const event=cmds.find(a=>a[0]==='event');
 assert.deepEqual(event[2],{send_to:id,arcade_game:'house',arcade_stage:'3',arcade_release:'v3',page_location:'https://baa-q.github.io/anae/house.html',page_referrer:''});
 c.win['ga-disable-'+id]=true;send('arcade_game_replay');assert.equal(c.win.dataLayer.length,cmds.length);
});

test('water metrics use the sole canonical water path, stripping query values',()=>{
 const c=setup('https://baa-q.github.io/anae/water.html?v=1&discard=secret'),send=installAnalytics('water',c);
 send('arcade_stage_attempt',{stage:6});
 const event=c.win.dataLayer.map(a=>Array.from(a)).find(a=>a[0]==='event');
 assert.deepEqual(event[2],{send_to:id,arcade_game:'water',arcade_stage:'6',arcade_release:'v3',page_location:'https://baa-q.github.io/anae/water.html',page_referrer:''});
 const wrong=setup('https://baa-q.github.io/anae/tower.html');installAnalytics('water',wrong)('arcade_game_start');assert.equal(wrong.scripts.length,0);
});
