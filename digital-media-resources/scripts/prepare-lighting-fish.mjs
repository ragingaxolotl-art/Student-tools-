import fs from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
const bytes=fs.readFileSync(process.argv[2]),gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
gltf.scene.updateMatrixWorld(true);const fish=[];
gltf.scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld),p=geometry.attributes.position,n=geometry.attributes.normal,box=new T.Box3().setFromBufferAttribute(p),center=box.getCenter(new T.Vector3());
  let xx=0,xz=0,zz=0;for(let i=0;i<p.count;i++){const x=p.getX(i)-center.x,z=p.getZ(i)-center.z;xx+=x*x;xz+=x*z;zz+=z*z}
  const angle=.5*Math.atan2(2*xz,xx-zz);geometry.translate(-center.x,0,-center.z);geometry.rotateY(angle);
  geometry.computeBoundingBox();const size=geometry.boundingBox.getSize(new T.Vector3()),scale=Math.min(2/size.y,3.2/size.x,2/size.z);
  const rotatedCenter=geometry.boundingBox.getCenter(new T.Vector3());geometry.translate(-rotatedCenter.x,-geometry.boundingBox.min.y,-rotatedCenter.z);geometry.scale(scale,scale,scale);
  // Bake each source fish separately; do not carry the other fish into the scene.
  fish.push({name:`Fish ${fish.length+1}`,positions:Array.from(p.array,v=>+v.toFixed(5)),normals:Array.from(n.array,v=>+v.toFixed(5)),indices:Array.from(geometry.index.array)});
});
fs.writeFileSync(process.argv[3],`// Adapted from “Fishes” by VivernaNeva, CC BY 4.0. https://skfb.ly/6UvGL\nexport const FISH=${JSON.stringify(fish)};\n`);console.log(`Prepared ${fish.length} individual fish.`);
