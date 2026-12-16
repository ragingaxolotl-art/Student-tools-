import * as T from 'three';
import { createRig } from '../dist/client/rig.js';
import { POSES } from '../dist/client/poses.js';
const rig=createRig();rig.update(POSES.rest.values);rig.root.updateMatrixWorld(true);
const skin=rig.skin.children.filter(m=>['Deformable facial skin','Back of head'].includes(m.name));
const ray=new T.Raycaster(),dir=new T.Vector3(0,0,-1);
for(const m of [...rig.skull.children,...rig.jaw.children]){
  if(!m.geometry||m.name.includes('tooth'))continue;let bad=0,max=0,none=0,examined=0;
  const a=m.geometry.attributes.position;
  for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/100))){const v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);ray.set(new T.Vector3(v.x,v.y,5),dir);const hits=ray.intersectObjects(skin);examined++;if(!hits.length){none++;continue}const front=hits.find(h=>h.object.name==='Deformable facial skin')?.point.z??Infinity,back=hits.at(-1).point.z;const protrusion=Math.max(v.z-front,back-v.z);if(protrusion>.005){bad++;max=Math.max(max,protrusion)}}
  console.log(m.name,{bad,none,examined,max:max.toFixed(3)});
}
