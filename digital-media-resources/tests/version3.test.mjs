import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import { BASE, POSES } from '../dist/client/poses.js';
import { createRig,lipPoint,lipSurface } from '../dist/client/rig.js';
import { applyDrag } from '../dist/client/manipulate.js';
for(const depth of [-1,0,1])for(const pucker of [0,.5,1]){
  const s={...POSES.ah.values,seal:1,lipDepth:depth,pucker};
  for(let i=0;i<=64;i++){const a=i*Math.PI/64;assert.ok(lipPoint(a,s).distanceTo(lipPoint(2*Math.PI-a,s))<1e-10,'Full-width lip contact');assert.ok(lipSurface(a,Math.PI,s).distanceTo(lipSurface(2*Math.PI-a,Math.PI,s))<1e-10,'Shared mesh seam');}
  const moved=applyDrag(s,'upper',new T.Vector3(0,0,.1));assert.equal(moved.seal,1,'Depth drag keeps lips closed');
}
for(const upperLipDepth of [-1,0,1])for(const lowerLipDepth of [-1,0,1]){
  const s={...POSES.rest.values,seal:1,upperLipDepth,lowerLipDepth};
  assert.ok(Math.abs(lipPoint(Math.PI/2,s).y-lipPoint(3*Math.PI/2,s).y)<1e-10,'Lip closure keeps the vertical seam closed');
  if(upperLipDepth!==lowerLipDepth)assert.ok(Math.abs(lipPoint(Math.PI/2,s).z-lipPoint(3*Math.PI/2,s).z)>.30,'Sealed lips retain independent depth');
}
const neutral={...BASE,jaw:.08},tucked={...neutral,lowerLipDepth:-1};
assert.ok(lipPoint(3*Math.PI/2,tucked).z<lipPoint(3*Math.PI/2,neutral).z-.30,'Lower lip depth moves the lower lip decisively inward');
const neutralInner=lipSurface(3*Math.PI/2,Math.PI,neutral),tuckedInner=lipSurface(3*Math.PI/2,Math.PI,tucked);
assert.ok(tuckedInner.z<neutralInner.z&&tuckedInner.y>neutralInner.y,'Inward lower lip rolls up and back over the lower teeth');
const lowerDrag=applyDrag(neutral,'lower',new T.Vector3(0,0,-.11));assert.ok(lowerDrag.lowerLipDepth<0);assert.equal(lowerDrag.upperLipDepth,0);assert.equal(lowerDrag.lipDepth,0);
const normalUpper=lipSurface(Math.PI/2,0,neutral,'upper'),thinUpper=lipSurface(Math.PI/2,0,{...neutral,upperLipThickness:0},'upper');
const normalLower=lipSurface(3*Math.PI/2,0,neutral,'lower'),thinLower=lipSurface(3*Math.PI/2,0,{...neutral,lowerLipThickness:0},'lower');
assert.ok(normalUpper.distanceTo(thinUpper)>.10,'Upper thickness independently collapses to zero');
assert.ok(normalLower.distanceTo(thinLower)>.10,'Lower thickness independently collapses to zero');
const thicknessRig=createRig();thicknessRig.update({...neutral,lowerLipThickness:0});assert.equal(thicknessRig.lowerLip.visible,false);assert.equal(thicknessRig.upperLip.visible,true);
thicknessRig.update({...neutral,upperLipThickness:0,lowerLipThickness:1});assert.equal(thicknessRig.upperLip.visible,false);assert.equal(thicknessRig.lowerLip.visible,true);
const skinRig=createRig(),face=skinRig.skin.children.find(m=>m.name==='Deformable facial skin'),lowerCenter=96*77;
skinRig.update({...neutral,lowerLipThickness:0,lowerLipDepth:0,lowerSkinDepth:0});const neutralSkin={y:face.geometry.attributes.position.getY(lowerCenter),z:face.geometry.attributes.position.getZ(lowerCenter)};
skinRig.update({...neutral,lowerLipThickness:0,lowerLipDepth:-1,lowerSkinDepth:0});const tuckedSkin={y:face.geometry.attributes.position.getY(lowerCenter),z:face.geometry.attributes.position.getZ(lowerCenter)};
assert.ok(tuckedSkin.z<neutralSkin.z-.20&&tuckedSkin.y>neutralSkin.y+.03,'Labiomental skin follows a hidden tucked lower lip');
skinRig.update({...neutral,lowerLipThickness:0,lowerLipDepth:-1,lowerSkinDepth:1});assert.ok(face.geometry.attributes.position.getZ(lowerCenter)>tuckedSkin.z+.10,'Lower-lip skin depth independently controls the fold');
assert.ok(lipPoint(0,{...neutral,pucker:1}).x<lipPoint(0,neutral).x,'Pucker narrows lips');
// Source history lives in a different repository. Compare with its original file hashes.
const archive=JSON.parse(fs.readFileSync(new URL('./archive-sha256.json', import.meta.url),'utf8'));
for(const [file,expected] of Object.entries(archive)){
  assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),expected, file+' differs from its archived version');
}
for(const page of ['dist/client/index.html','dist/client/versions/v2/index.html','dist/client/versions/v4/index.html','dist/client/versions/v5/index.html','dist/client/versions/v6/index.html','dist/client/versions/v7/index.html','dist/client/versions/v8/index.html','dist/client/versions/v9/index.html','dist/client/versions/v10/index.html','dist/client/versions/v11/index.html','dist/client/versions/v12/index.html','dist/client/versions/v13/index.html','dist/client/versions/v15/index.html']){const html=fs.readFileSync(page,'utf8');assert.ok(html.includes('version-nav.js'));assert.ok(html.includes('version-nav.css'));}
const rig=createRig(),ray=new T.Raycaster(),dir=new T.Vector3(0,0,-1),skin=[...rig.skin.children.filter(m=>['Deformable facial skin','Back of head'].includes(m.name)),...rig.jaw.children.filter(m=>['Lower facial envelope','Chin soft tissue'].includes(m.name))];
let samples=0,bad=[];
const fitStates={...POSES,thinTucked:{values:{...POSES.rest.values,upperLipThickness:0,lowerLipThickness:0,upperLipDepth:-1,lowerLipDepth:-1,lowerSkinDepth:-.5}},thinForward:{values:{...POSES.rest.values,upperLipThickness:0,lowerLipThickness:0,upperLipDepth:1,lowerLipDepth:1,lowerSkinDepth:1}}};
for(const [name,p] of Object.entries(fitStates)){
 rig.update(p.values);
 for(const m of [...rig.skull.children,...rig.jaw.children]){if(!m.geometry||m.name.includes('tooth')||m.name.includes('gingiva')||['Floor of mouth','Hard palate','Maxilla','Facial bones and eye sockets','Lower facial envelope','Chin soft tissue'].includes(m.name))continue;const a=m.geometry.attributes.position;
  for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/50))){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);ray.set(new T.Vector3(v.x,v.y,5),dir);const hits=ray.intersectObjects(skin);samples++;if(hits.length<2)continue;const front=hits[0].point.z,back=hits.at(-1).point.z,d=Math.max(v.z-front,back-v.z);if(d>.01)bad.push({name,mesh:m.name,d})}
 }
}
console.log('Fit samples:',samples,'protrusions:',bad.length,'worst:',bad.sort((a,b)=>b.d-a.d).slice(0,3));
assert.equal(bad.length,0,'Bones stay inside skin across presets');
assert.equal(rig.skin.children.filter(m=>m.name==='Deformable facial skin').length,1,'Skin uses one continuous head shell');
assert.equal(rig.skin.children.some(m=>m.name==='Back of head'),false,'No separate back-of-head seam remains');
console.log('PASS: full closure, independent depth/pucker, original version retained, version navigation, and skull/skin fit.');
