import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { BASE, LIMITS, POSES } from '../dist/client/poses.js';
import { createRig,jawPoint,lipPoint,tonguePoint } from '../dist/client/rig.js';
import { prepareDrag,applyDrag } from '../dist/client/manipulate.js';
const rig=createRig();const skullTransform=rig.skull.matrixWorld.elements.slice();
const skullPositions=rig.skull.children.filter(x=>x.isMesh).map(x=>x.getWorldPosition(new T.Vector3()).toArray());
let count=0;
for(const [name,pose] of Object.entries(POSES)){
  rig.update(pose.values);
  assert.deepEqual(rig.skull.matrixWorld.elements,skullTransform);
  assert.deepEqual(rig.skull.children.filter(x=>x.isMesh).map(x=>x.getWorldPosition(new T.Vector3()).toArray()),skullPositions);
  for(const p of [new T.Vector3(0,-.14,1.04),new T.Vector3(.59,-.185,.5)])assert.ok(p.clone().applyMatrix4(rig.jaw.matrixWorld).distanceTo(jawPoint(p,pose.values))<1e-10,`${name}: jaw transform agrees`);
  rig.root.traverse(m=>{if(m.geometry){for(const attr of ['position','normal']){const a=m.geometry.attributes[attr];if(a)for(const value of a.array)assert.ok(Number.isFinite(value),`${name}: finite ${attr}`)}}});
  for(const [part,h] of Object.entries(rig.handleMap))assert.ok(h.position.toArray().every(Number.isFinite),`${name}: handle ${part}`);
  count++;
}
assert.ok(Math.abs(lipPoint(Math.PI/2,POSES.m.values).y-lipPoint(3*Math.PI/2,POSES.m.values).y)<1e-8,'M fully seals lips');
rig.update({...BASE,jaw:0});
const upperTooth=rig.skull.children.find(x=>x.name==='Upper tooth'),lowerTooth=rig.jaw.children.find(x=>x.name==='Lower tooth');
const upperBounds=new T.Box3().setFromObject(upperTooth),lowerBounds=new T.Box3().setFromObject(lowerTooth);
assert.ok(upperBounds.min.y-lowerBounds.max.y>.015,'Closed lips retain a natural space between the teeth');
assert.ok(lipPoint(Math.PI/2,POSES.ah.values).y-lipPoint(3*Math.PI/2,POSES.ah.values).y>.5,'AH opens mouth');
assert.ok(lipPoint(0,POSES.ee.values).x>lipPoint(0,POSES.oo.values).x*2,'EE spreads and OO rounds');
for(const part of Object.keys(rig.handleMap)){
  const start=prepareDrag(POSES.ah.values,part);
  const s=applyDrag(start,part,new T.Vector3(.15,-.15,.15));
  assert.notDeepEqual(start,s,`${part}: drag changes pose`);
  assert.deepEqual(POSES.ah.values,{...POSES.ah.values},'presets unchanged');
  rig.update(s);
  for(const [key,[lo,hi]] of Object.entries(LIMITS))assert.ok(s[key]>=lo&&s[key]<=hi);
  const extreme=applyDrag(start,part,new T.Vector3(999,-999,999));
  rig.update(extreme);
  rig.root.traverse(m=>{if(m.geometry?.attributes.position)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))});
}
assert.throws(()=>applyDrag(BASE,'bad',new T.Vector3()));
assert.throws(()=>applyDrag(BASE,'upper',new T.Vector3(NaN,0,0)));
const start={...POSES.ah.values};rig.update(start);const fixedLip=rig.handleMap.upper.position.clone();
const moved=applyDrag(prepareDrag(start,'upper'),'upper',new T.Vector3(0,.12,0));rig.update(moved);assert.ok(rig.handleMap.upper.position.y>fixedLip.y);assert.equal(moved.jaw,start.jaw,'lip dragging does not move jaw');
const tongueStart=rig.handleMap.tongueTip.position.clone();rig.update(applyDrag(start,'tongueTip',new T.Vector3(0,.1,.1)));assert.ok(rig.handleMap.tongueTip.position.distanceTo(tongueStart)>.02,'tongue geometry follows dragging');
const camera=new T.PerspectiveCamera(34,1.3,.1,50);camera.position.set(3.7,1.85,7.4);camera.lookAt(0,.55,0);camera.updateMatrixWorld();
rig.setMode('xray');
for(const [part,h] of Object.entries(rig.handleMap)){
  const p=h.position.clone().project(camera);const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(p.x,p.y),camera);assert.ok(ray.intersectObject(h).length,`${part}: projected grab point is raycastable`);
}
for(const mode of ['skin','xray','skull','cutaway']){const before=rig.state;rig.setMode(mode);assert.deepEqual(rig.state,before,`${mode}: preserves edits`);assert.equal(rig.skin.visible,['skin','xray'].includes(mode))}
rig.setMode('skin');assert.equal(rig.mouthBackdrop.visible,true,'Skin reference view has a dark inner mouth');
for(const mode of ['xray','skull','cutaway']){rig.setMode(mode);assert.equal(rig.mouthBackdrop.visible,false,`${mode}: dark cavity stays hidden`)}
const html=fs.readFileSync('dist/client/index.html','utf8');for(const asset of ['app.js','rig.js','poses.js','manipulate.js','style.css','vendor/three.module.min.js','vendor/three.core.min.js','vendor/OrbitControls.js','vendor/THREE-LICENSE.txt'])assert.ok(fs.existsSync('dist/client/'+asset),`local asset ${asset}`);
assert.ok(!html.includes("getContext('2d')"),'old 2D viewer replaced');
console.log(`PASS: ${count} instant poses, fixed skull, articulated jaw, deformable geometry, seven draggable parts, bounds, raycasting, five layers, dark reference cavity, and self-hosted assets.`);
