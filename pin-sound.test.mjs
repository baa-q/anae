import test from 'node:test';import assert from 'node:assert/strict';
import {createPinSound} from './pin-sound.mjs';
test('game touch initializes sound, objects trigger different sounds, and mute stops them',()=>{
 let ctx; const notes=[];
 const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
 const node=(type)=>({gain:param(),frequency:param(),Q:param(),connect(){},start(){notes.push(type)},stop(){}});
 class Mock {
  constructor(){ctx=this;this.currentTime=1;this.sampleRate=24000;this.state='running';}
  createGain(){return node('gain');}createOscillator(){return node('tone');}
  createBufferSource(){return node('hiss');}createBiquadFilter(){return node('filter');}
  createBuffer(_,length){const data=new Float32Array(length);return {getChannelData:()=>data};}
 }
 const s=createPinSound(Mock);s.play('coin');assert.equal(notes.length,0);
 s.ready();s.play('coin');assert.deepEqual(notes,['hiss','hiss','hiss']);s.play('coin');assert.equal(notes.length,3);
 ctx.currentTime+=.2;s.play('coin-impact',85);assert.equal(notes.length,4);s.play('coin-impact',40);assert.equal(notes.length,4);
 ctx.currentTime+=.2;s.play('quench');assert.equal(notes.length,7);const n=notes.length;
 ctx.currentTime+=.2;assert.equal(s.mute(true),true);s.play('bridge');assert.equal(notes.length,n);
 assert.equal(s.mute(false),false);s.play('bridge');assert.ok(notes.length>n);
});
