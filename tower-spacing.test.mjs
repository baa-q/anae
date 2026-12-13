import assert from 'node:assert/strict';
import test from 'node:test';
import {freeCenter} from './tower-spacing.mjs';
test('a safe landing stays put, including an empty floor',()=>{
 assert.equal(freeCenter(55,6,[]),55);
 assert.equal(freeCenter(55,6,[[64,73]]),55);
});
test('an overlapping hero sidesteps toward the closer clear space',()=>{
 assert.equal(freeCenter(55,6,[[42,56]]),62.75);
 assert.equal(freeCenter(53,6,[[50,64]]),43.25);
});
test('do not stop on a second object or move through a wall',()=>{
 assert.equal(freeCenter(59,6,[[50,60],[65,71]]),43.25);
 assert.equal(freeCenter(72,6,[[65,78]]),58.25);
});
