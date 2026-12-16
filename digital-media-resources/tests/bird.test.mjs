import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {createSimpleBird} from '../dist/client/bird/simple-bird.js';
import {startClipsAtZero} from '../dist/client/bird/animation.js';
const bird=createSimpleBird(null);const near=bird.wings.children[1],wing=near.getObjectByName('Triangular wing'),tip=new T.Vector3();
for(const [angle,expected] of [[55,1],[0,0],[-55,-1]]){bird.setAngle(angle);bird.root.updateMatrixWorld(true);tip.fromBufferAttribute(wing.geometry.attributes.position,2).applyMatrix4(wing.matrixWorld);assert(expected===0?Math.abs(tip.y)<1e-8:Math.sign(tip.y)===expected,'Wing projection must change from triangle up to line to triangle down')}
for(const file of ['bird','flying-bird','alex']){
  const raw=await fs.readFile(new URL(`../dist/client/bird/assets/${file}.glb`,import.meta.url)),len=raw.readUInt32LE(12),j=JSON.parse(raw.subarray(20,20+len));
  // Headless validation does not decode textures; production cel shading also uses solid colors.
  j.materials=j.materials?.map(m=>({name:m.name,pbrMetallicRoughness:{baseColorFactor:m.pbrMetallicRoughness?.baseColorFactor||[.5,.5,.5,1]}}));j.images=[];j.textures=[];
  const json=Buffer.from(JSON.stringify(j)),padded=Buffer.alloc(Math.ceil(json.length/4)*4,32);json.copy(padded);const binary=raw.subarray(20+len),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(20+padded.length+binary.length,8);header.writeUInt32LE(padded.length,12);header.writeUInt32LE(0x4e4f534a,16);const b=Buffer.concat([header,padded,binary]);
  const gltf=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');assert(gltf.animations.length>0,`${file} needs animation`);
  startClipsAtZero(gltf.animations);
  const anchor=file==='bird'?gltf.scene.getObjectByName('Armature'):gltf.scene;gltf.scene.updateMatrixWorld(true);const box=new T.Box3().setFromObject(anchor),size=box.getSize(new T.Vector3());assert(size.toArray().every(v=>Number.isFinite(v)&&v>0));
  const mixer=new T.AnimationMixer(gltf.scene);for(const clip of gltf.animations){mixer.stopAllAction();mixer.clipAction(clip).play();assert(clip.duration>0);const samples=[];for(const time of [0,clip.duration/4,clip.duration/2]){mixer.setTime(time);gltf.scene.updateMatrixWorld(true);let value=0;gltf.scene.traverse(o=>{if(o.isMesh){const pos=o.geometry.attributes.position,p=new T.Vector3();for(let i=0;i<Math.min(pos.count,80);i++){o.getVertexPosition(i,p);p.applyMatrix4(o.matrixWorld);assert(p.toArray().every(Number.isFinite));value+=p.x*.3+p.y*.7+p.z*.13}}});samples.push(value)}assert(samples.some(v=>Math.abs(v-samples[0])>1e-6),`${file}/${clip.name} must change poses`)}
  console.log(`PASS ${file}: ${gltf.animations.length} rigged motion(s), finite sampled vertices; bounds ${size.toArray().map(v=>v.toFixed(2))}`);
}
console.log('PASS simple bird: triangle up, exact edge-on line, triangle down.');
