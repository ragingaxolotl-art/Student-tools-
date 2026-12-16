import assert from 'node:assert/strict';
import {DOLL} from '../dist/client/lighting/doll-data.js';
import {HAND} from '../dist/client/lighting/hand-data.js';
import {objectQuery} from '../dist/client/lighting/objects.js';
import {renderScene,DEFAULTS,HAND_DEFAULTS,cameraFor,project,illumination} from '../dist/client/lighting/render.js';
assert(DOLL.indices.length/3<=14500,'Lightweight silhouette-preserving triangle budget');
assert(DOLL.positions.every(Number.isFinite)&&DOLL.normals.every(Number.isFinite));
const ys=DOLL.positions.filter((_,i)=>i%3===1);assert.equal(Math.min(...ys),0);assert.equal(Math.max(...ys),2.6);
const q=objectQuery({object:'pose'});assert(q.matte);assert(!q.contains(6,8,6));
let hits=0,shadow=0,lit=0;
for(let x=-1.3;x<1.3;x+=.06)for(let y=.05;y<2;y+=.06){const h=q.hit(x,y,5,0,0,-1);if(h){assert(Object.values(h).every(Number.isFinite));assert(Math.abs(Math.hypot(h.nx,h.ny,h.nz)-1)<1e-5);hits++}}
for(let x=-2;x<2;x+=.12)for(let z=-2;z<2;z+=.12){if(illumination(x,0,z,0,1,0,{...DEFAULTS,object:'pose'},q).blocked)shadow++;else lit++}
assert(hits>50);assert(shadow>0&&lit>0,'Actual cast shadow and unshadowed floor');
const s={...DEFAULTS,object:'pose',pitch:.08};const start=performance.now();const a=renderScene(s,640,400);console.log('640px render:',Math.round(performance.now()-start),'ms');
const b=renderScene({...s,x:3,brightness:35},120,80);assert(a.pixels.some(v=>v!==0));assert(b.pixels.every(Number.isFinite));
console.log('PASS: lightweight pose, normalized smooth normals, fixed scale, floor contact, shadows, render.');
assert(HAND.indices.length/3<=12500,'Hand triangle budget');
assert(HAND.positions.every(Number.isFinite)&&HAND.normals.every(Number.isFinite));
const handY=HAND.positions.filter((_,i)=>i%3===1);assert.equal(Math.min(...handY),0);assert.equal(Math.max(...handY),2.6);
const hand=objectQuery({object:'hand'});assert(hand.matte);assert(!hand.contains(6,8,6));
let handHits=0,handShadows=0;
for(let x=-1;x<1;x+=.07)for(let y=.05;y<2;y+=.07){const h=hand.hit(x,y,5,0,0,-1);if(h){assert(Object.values(h).every(Number.isFinite));handHits++}}
for(let x=-2;x<2;x+=.1)for(let z=-2;z<2;z+=.1)if(illumination(x,0,z,0,1,0,{...DEFAULTS,object:'hand'},hand).blocked)handShadows++;
assert(handHits>40&&handShadows>0);
const hStart=performance.now();renderScene({...s,object:'hand'},640,400);console.log('Hand 640px render:',Math.round(performance.now()-hStart),'ms');
console.log('PASS: lightweight hand, smooth normals, floor contact, visible palm geometry, cast shadows.');
const reference={...DEFAULTS,...HAND_DEFAULTS,object:'hand'},camera=cameraFor(reference,900,600),center=project([0,0,0],camera,900,600),light=project([reference.x,reference.y,reference.z],camera,900,600);
assert(light[0]<center[0],'Reference light starts on screen-left');
let shadowX=0,shadowCount=0;
for(let x=-4;x<=4;x+=.12)for(let z=-4;z<=4;z+=.12){if(illumination(x,0,z,0,1,0,reference,hand).blocked){shadowX+=project([x,0,z],camera,900,600)[0]-center[0];shadowCount++}}
assert(shadowCount>0&&shadowX/shadowCount>0,'Reference shadow extends screen-right');
