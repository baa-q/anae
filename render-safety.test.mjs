import test from 'node:test';import assert from 'node:assert/strict';
import {renderSafety,stableViewport} from './render-safety.mjs';
function fixture(gpu){const events={};let swaps=0;const canvas={addEventListener:(name,fn)=>events[name]=fn};const fallback={tag:'2d'};
 const ctl=renderSafety({gpu,canvas,makeFallback:()=>fallback,onSwap:()=>swaps++});return {ctl,events,fallback,swaps:()=>swaps};}
test('loss swaps renderer exactly once without resetting caller state',()=>{
 let prevented=false;const g={getContext:()=>({isContextLost:()=>false})};const {ctl,events,fallback,swaps}=fixture(g);const state={score:37,progress:82};
 assert.equal(ctl.now(),g);events.webglcontextlost({preventDefault:()=>prevented=true});assert.ok(prevented);
 assert.equal(ctl.now(),fallback);assert.equal(ctl.recover(),fallback);assert.equal(swaps(),1);assert.deepEqual(state,{score:37,progress:82});
});
test('detects a missing GPU context even without an event',()=>{
 const {ctl,fallback,swaps}=fixture({getContext:()=>({isContextLost:()=>true})});
 assert.equal(ctl.now(),fallback);assert.equal(swaps(),1);const f=fixture(null);assert.equal(f.ctl.now(),f.fallback);
});
test('transient WebView sizing never shrinks or clears canvas to zero',()=>{
 const last={width:390,height:760};assert.equal(stableViewport({width:0,height:0},last),last);
 assert.equal(stableViewport({width:389.92,height:760.1},last),last);
 assert.deepEqual(stableViewport({width:390,height:780},last),{width:390,height:780});
});
