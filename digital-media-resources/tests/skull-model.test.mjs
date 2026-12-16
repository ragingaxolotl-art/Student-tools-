import assert from 'node:assert/strict';
import {createRig} from '../dist/client/rig.js';
const rig=createRig();
const cranium=rig.skull.getObjectByName('Cranial vault'),jaw=rig.jaw.getObjectByName('Mandibular body and rami');
assert(cranium&&jaw,'Original simplified skull and jaw must be restored');
assert(!rig.skull.getObjectByName('Supplied skull'),'Uploaded skull must not appear');
rig.root.updateMatrixWorld(true);
const fixed=cranium.matrixWorld.clone(),before=jaw.matrixWorld.clone();
rig.update({...rig.state,jaw:.9});rig.root.updateMatrixWorld(true);
assert(fixed.equals(cranium.matrixWorld),'Cranium stays fixed');
assert(!before.equals(jaw.matrixWorld),'Original mandible follows the jaw control');
for(const mode of ['skin','xray','skull','cutaway','mouth']){
  rig.setMode(mode);
  assert.equal(cranium.visible,mode!=='mouth');assert.equal(jaw.visible,mode!=='mouth');
  assert.equal(rig.skull.getObjectByName('Upper tooth').visible,true,'Original teeth remain visible in every layer');
}
console.log('PASS: original skull restored, articulated mandible, fixed cranium, all anatomy layers.');
