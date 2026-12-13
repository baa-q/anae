import test from 'node:test';
import assert from 'node:assert/strict';
import {makeIceCanvas} from './ice-model-canvas.mjs';
import {TILE} from './ice-model-sprites.mjs';

test('the swimming atlas and the carried fish never share an image cache slot', () => {
 const savedImage=globalThis.Image,savedDpr=globalThis.devicePixelRatio;
 const loaded=[],draws=[];
 class FakeImage {
  set src(value){this.url=new URL(value);loaded.push(this.url.pathname.split('/').at(-1));this.onload?.();}
 }
 globalThis.Image=FakeImage;
 globalThis.devicePixelRatio=1;
 try {
  for(const cargoFirst of [false,true]){
   loaded.length=0;draws.length=0;
   const ctx={setTransform(){},clearRect(){},drawImage(...args){draws.push(args);}};
   const renderer=makeIceCanvas({dataset:{},getContext(){return ctx;}},true);
   renderer.begin({x:0,y:0,w:640,h:800},{w:640,h:800},{x:0,y:0,zoom:1});
   const mesh=()=>renderer.add('fish',550,380,1,4,3);
   const cargo=()=>renderer.extra('fish',530,400,31,19.5,550,402);
   for(const draw of cargoFirst?[cargo,mesh]:[mesh,cargo])assert.equal(draw(),true);
   renderer.finish([]);
   assert.deepEqual(loaded.slice().sort(),['ice-cargo-fish-24.webp','ice-model-fish.webp']);
   assert.equal(draws.length,2);
   assert.match(draws[0][0].url.pathname,/\/ice-model-fish\.webp$/);
   assert.deepEqual(draws[0].slice(1,5),[4*TILE,3*TILE,TILE,TILE]);
   assert.match(draws[1][0].url.pathname,/\/ice-cargo-fish-24\.webp$/);
   assert.deepEqual(draws[1].slice(1),[530,400,31,19.5]);
  }
 }finally{
  if(savedImage===undefined)delete globalThis.Image;else globalThis.Image=savedImage;
  if(savedDpr===undefined)delete globalThis.devicePixelRatio;else globalThis.devicePixelRatio=savedDpr;
 }
});
