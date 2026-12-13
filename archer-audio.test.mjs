import test from 'node:test';
import assert from 'node:assert/strict';
import {makeArcherAudio} from './archer-audio.mjs';
test('first gesture unlocks bow and hit playback; rapid volleys and mute are bounded',()=>{
 let ctx,played=0;const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
 const node=()=>({frequency:param(),gain:param(),Q:{},connect(){},start(){played++;},stop(){}});
 class Audio {
  constructor(){ctx=this;this.currentTime=1;this.sampleRate=100;this.state='running';}
  createGain(){return node();}createOscillator(){return node();}createBiquadFilter(){return node();}createBufferSource(){return node();}
  createBuffer(){return {getChannelData:()=>new Float32Array(20)};}
 }
 const a=makeArcherAudio(Audio);
 assert.equal(a.play('bow'),false);assert.equal(a.unlock(),true);assert.equal(a.play('bow'),true);
 assert.equal(a.play('bow'),false);assert.equal(a.play('hit'),true);assert.equal(played,4);
 a.mute(true);ctx.currentTime+=1;assert.equal(a.play('buy'),false);assert.equal(played,4);
 a.mute(false);assert.equal(a.play('buy'),true);assert.equal(played,7);
});
test('a coin plays a staggered metallic ring; hero and gate damage differ',()=>{
 let ctx;const events=[];const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
 function node(kind){return {frequency:{...param(),setValueAtTime(value){this.value=value;}},gain:param(),Q:{},connect(){},start(at){events.push({kind,at,freq:this.frequency.value});},stop(){}};}
 class Audio{constructor(){ctx=this;this.currentTime=1;this.sampleRate=100;this.state='running';}createGain(){return node('gain');}createOscillator(){return node('voice');}createBiquadFilter(){return node('filter');}createBufferSource(){return node('noise');}createBuffer(){return {getChannelData:()=>new Float32Array(20)};}}
 const a=makeArcherAudio(Audio);assert.ok(a.unlock());assert.ok(a.play('coin'));assert.equal(a.play('coin'),false);
 const strikes=events.splice(0);assert.ok(strikes.filter(e=>e.freq>1500).length>=4);assert.ok(strikes.some(e=>e.at>1.025));assert.ok(strikes.some(e=>e.kind==='noise'));
 ctx.currentTime+=1;assert.ok(a.play('hero-damage'));assert.equal(a.play('hero-damage'),false);const hero=events.splice(0);assert.ok(a.play('damage'));assert.ok(hero.filter(e=>e.kind==='voice').length>events.filter(e=>e.kind==='voice').length);
 a.mute(true);assert.equal(a.play('hero-damage'),false);
});
