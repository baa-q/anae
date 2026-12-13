import test from 'node:test';import assert from 'node:assert/strict';
import {cameraTarget,smoothCamera,pointOnMap} from './ice-follow-camera.mjs';
const scene={x:0,y:80.94,w:393,h:690.12},viewport={w:393,h:852};
test('close mobile camera pans with player, clamping both edges of the map',()=>{
 const left=cameraTarget({x:42,y:175},scene,viewport),right=cameraTarget({x:600,y:650},scene,viewport);
 assert.ok(left.zoom>1.52&&left.zoom<1.54);assert.ok(left.x===0);assert.ok(right.x<left.x);
 assert.ok(scene.x+right.x+scene.w*right.zoom>=viewport.w-1e-7);
 assert.ok(scene.y+right.y+scene.h*right.zoom>=viewport.h-1e-7);
 const a=cameraTarget({x:306,y:416},scene,viewport),b=cameraTarget({x:400,y:483},scene,viewport);
 assert.ok(b.x<a.x&&b.y<a.y);assert.ok(smoothCamera(a,b,.016).x<a.x&&smoothCamera(a,b,.016).x>b.x);
});
test('taps land at the correct world location regardless of zoom and camera motion',()=>{
 for(const hero of [{x:220,y:370},{x:396,y:525},{x:532,y:410}]){
  const {x,y,zoom}=cameraTarget(hero,scene,viewport),rect={left:scene.x+x,top:scene.y+y,width:scene.w*zoom,height:scene.h*zoom};
  const hit=pointOnMap(rect.left+hero.x/640*rect.width,rect.top+hero.y/800*rect.height,rect);
  assert.ok(Math.abs(hit.x-hero.x)<1e-7&&Math.abs(hit.y-hero.y)<1e-7);
 }
});
