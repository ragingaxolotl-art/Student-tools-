import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createPresetStore,verifyEditorPin} from '../dist/client/preset-store.js';
import {POSES} from '../dist/client/poses.js';

assert.ok(fs.existsSync('.github/workflows/pages.yml'),'GitHub Pages workflow exists');
assert.ok(fs.existsSync('dist/client/.nojekyll'),'GitHub Pages bypasses Jekyll processing');
for(const file of ['dist/client/index.html','dist/client/anatomy.html','dist/client/alien/index.html','dist/client/shapes/index.html']){
  const html=fs.readFileSync(file,'utf8');
  assert.equal(/(?:src|href)="\/(?:version-nav|vendor)/.test(html),false,`${file} uses repository-relative assets`);
}
for(const dir of fs.readdirSync('dist/client/versions')){
  const file=`dist/client/versions/${dir}/index.html`;if(!fs.existsSync(file))continue;
  const html=fs.readFileSync(file,'utf8');assert.ok(html.includes('../../version-nav.js'),`${dir} uses the shared repository-relative navigation`);
}

const data=new Map();
const previous=globalThis.localStorage;
globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
const unavailable=async()=>new Response('not found',{status:404});
const local=await createPresetStore(unavailable);assert.equal(local.mode,'browser');
await local.save('m',{...POSES.m.values,width:.51},'2468');
const reloaded=await createPresetStore(unavailable);assert.equal(reloaded.get('m').width,.51,'static-host adjustments persist in the browser');
assert.equal(await verifyEditorPin('',unavailable),false);assert.equal(await verifyEditorPin('2468',unavailable),true);assert.equal(await verifyEditorPin('2468',unavailable),true);assert.equal(await verifyEditorPin('9942',unavailable),false);
if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;
console.log('PASS: GitHub Pages assets are subpath-safe and viseme edits fall back to browser storage.');
