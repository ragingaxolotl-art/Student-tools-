import assert from 'node:assert/strict';
import {DEFAULTS,sphereHit,illumination,renderScene,cameraFor,project} from '../dist/client/lighting/render.js';
assert.equal(sphereHit(0,1,5,0,0,-1),4);
assert.equal(sphereHit(3,1,5,0,0,-1),Infinity);
assert(illumination(1,0,-1,0,1,0,DEFAULTS).blocked,'Sphere must cast a shadow opposite the light');
assert(!illumination(-2,0,2,0,1,0,DEFAULTS).blocked,'Surface facing the light must remain illuminated');
const right={...DEFAULTS,x:3,z:-3};
assert(illumination(-1,0,1,0,1,0,right).blocked,'Moving the light must move the shadow');
assert(!illumination(1,0,-1,0,1,0,right).blocked,'Former shadow position must receive light');
assert.equal(illumination(-2,0,2,0,1,0,{...DEFAULTS,brightness:0}).power,0);
assert.equal(illumination(-2,0,2,0,1,0,{...DEFAULTS,brightness:200}).power,2*illumination(-2,0,2,0,1,0,DEFAULTS).power);
const low=illumination(2,0,-2,0,1,0,{...DEFAULTS,y:2}),high=illumination(2,0,-2,0,1,0,{...DEFAULTS,y:8});assert(low.blocked&&!high.blocked,'Raising the light must shorten the shadow');
const off=renderScene({...DEFAULTS,brightness:0},100,80),on=renderScene(DEFAULTS,100,80);assert(on.pixels.reduce((a,b)=>a+b,0)>off.pixels.reduce((a,b)=>a+b,0));
const p=project([0,1,0],cameraFor(DEFAULTS,100,80),100,80);assert(p.every(Number.isFinite));
for(const s of [{...DEFAULTS,x:-6,y:.3,z:-6},{...DEFAULTS,x:0,y:1,z:0},{...DEFAULTS,x:6,y:8,z:6,brightness:200}])assert.equal(renderScene(s,32,24).pixels.length,32*24*4);
console.log('PASS: sphere intersections, cast-shadow direction, height, brightness, render output, slider extremes.');
for(const [width,height] of [[900,600],[360,420],[1200,400]])for(const distance of [4.5,8.8,15]){
  const c=cameraFor({...DEFAULTS,distance},width,height),center=[0,1,0],p=project(center,c,width,height),right=project(center.map((v,i)=>v+c.right[i]),c,width,height),up=project(center.map((v,i)=>v+c.up[i]),c,width,height);
  assert(Math.abs(Math.hypot(right[0]-p[0],right[1]-p[1])-Math.hypot(up[0]-p[0],up[1]-p[1]))<1e-8,'Zoom and responsive aspect ratios must keep equal horizontal/vertical scale');
}
const fixed=cameraFor(DEFAULTS,1088,600),center=project([0,1,0],fixed,1088,600),edge=project([1,1,0],fixed,1088,600);
assert(Math.abs(2*(edge[0]-center[0])/600-.5)<1e-8,'Sphere must match reference at half the scene height');
console.log('PASS: fixed reference size and round sphere across wide/narrow layouts.');
