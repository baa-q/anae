import assert from 'node:assert/strict';
import test from 'node:test';
import {freeCenter,attackSpot} from './tower-spacing.mjs';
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
test('adjacent enemies on either side can be struck without crossing them',()=>{
 assert.deepEqual(attackSpot({x:66.36,y:55.15},50.3,55.15),{x:66.36,y:55.15,face:-1});
 assert.deepEqual(attackSpot({x:35,y:55},50,55),{x:35,y:55,face:1});
});
test('distance and ledge changes pick an approach on the current side when space allows',()=>{
 assert.deepEqual(attackSpot({x:72,y:70},50,55),{x:64,y:55,face:-1});
 assert.deepEqual(attackSpot({x:27,y:70},50,55),{x:36,y:55,face:1});
 assert.deepEqual(attackSpot({x:73,y:70},70,55),{x:56,y:55,face:1});
});
test('the oversized final boss moves the approach back without changing ordinary fights',()=>{
 assert.deepEqual(attackSpot({x:36,y:29},55,11.44,27),{x:28,y:11.44,face:1});
 assert.deepEqual(attackSpot({x:72,y:29},55,11.44,27),{x:28,y:11.44,face:1});
 assert.deepEqual(attackSpot({x:28,y:11.44},55,11.44,27),{x:28,y:11.44,face:1});
});
