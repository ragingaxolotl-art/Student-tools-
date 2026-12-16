import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {createRig,lipPoint,tonguePoint} from '../dist/client/rig.js';
import {POSES} from '../dist/client/poses.js';
const rig=createRig();
const source=fs.readFileSync('dist/client/rig.js','utf8');
assert.equal(source.includes('avoidTeeth'),false,'Automatic tooth-avoidance projection is removed');
for(const [id,pose] of Object.entries(POSES))for(const [u,v] of [[.1,0],[.5,Math.PI/2],[.9,Math.PI]]){
  const point=tonguePoint(u,v,pose.values);
  assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z),`${id} tongue stays finite`);
}
assert.ok(POSES.f.values.jaw<=.10,'F/V jaw remains nearly closed');
assert.equal(POSES.f.values.upper,0,'F/V does not raise the upper lip');
assert.ok(lipPoint(3*Math.PI/2,POSES.f.values).y<=-.04,'F/V lower lip remains beneath the upper incisors');
const top=id=>{rig.update(POSES[id].values);return{middle:rig.tongue.geometry.attributes.position.getY(31*27+7),tip:rig.tongue.geometry.attributes.position.getY(51*27+7)}};
const sProfile=top('s'),tProfile=top('t'),lProfile=top('l');
assert.ok(sProfile.middle>sProfile.tip+.12,'S/Z keeps a raised middle and low tip');
assert.ok(tProfile.tip>tProfile.middle+.08,'T/D/N mirrors S/Z with a raised tip and lower middle');
assert.ok(lProfile.tip>lProfile.middle+.08,'L mirrors S/Z with a raised tip and lower middle');
rig.setMode('mouth');assert.equal(rig.skin.visible,false);assert.equal(rig.mouthBackdrop.visible,true);assert.ok(rig.skull.children.filter(m=>m.visible).every(m=>['Upper tooth','Upper gingiva'].includes(m.name)));assert.ok(rig.jaw.children.filter(m=>m.visible).every(m=>['Lower tooth','Lower gingiva'].includes(m.name)));
console.log('PASS: tongue uses direct authored controls without tooth avoidance; 16 presets and mouth-only isolation work.');
