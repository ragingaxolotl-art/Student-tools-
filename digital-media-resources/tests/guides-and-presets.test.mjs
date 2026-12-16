import assert from 'node:assert/strict';
import {createPresetStore,verifyEditorPin} from '../dist/client/preset-store.js';
import {guideFrames} from '../dist/client/visual-guide.js';
import {POSES} from '../dist/client/poses.js';
const shared={};
const api=async(url,options={})=>{const method=options.method||'GET',id=url.split('/').pop(),body=options.body?JSON.parse(options.body):{};
  if(method!=='GET'&&body.pin!=='2468')return Response.json({error:'Incorrect PIN.'},{status:403});
  if(method==='GET')return Response.json({presets:shared});
  if(url.endsWith('/unlock'))return Response.json({ok:true});
  if(method==='PUT'){shared[id]=body.values;return Response.json({ok:true})}
  if(method==='DELETE'&&url.endsWith('/api/presets')){for(const key of Object.keys(shared))delete shared[key];return Response.json({ok:true})}
  if(method==='DELETE'){delete shared[id];return Response.json({ok:true})}
  return Response.json({error:'Not found'},{status:404});
};
const store=await createPresetStore(api),changed={...POSES.s.values,jaw:.31,tongueMiddle:.44};
await store.save('s',changed,'2468');assert.equal(store.has('s'),true);assert.equal(store.get('s').jaw,.31);
const reloaded=await createPresetStore(api);assert.equal(reloaded.get('s').tongueMiddle,.44,'shared pose survives reload');
await reloaded.reset('s','2468');assert.deepEqual(reloaded.get('s'),POSES.s.values,'single reset restores default');
await reloaded.save('t',{...POSES.t.values,jaw:.22},'2468');await reloaded.save('l',{...POSES.l.values,jaw:.23},'2468');await reloaded.resetAll('2468');assert.deepEqual(reloaded.ids(),[],'reset all clears shared poses');
assert.equal(await verifyEditorPin('2468',api),true);assert.equal(await verifyEditorPin('9942',api),false);
const plan={words:[{word:'map'}],frames:[{shape:'m',phone:'M',wordIndex:0},{shape:'ah',phone:'AE',wordIndex:0},{shape:'m',phone:'P',wordIndex:0}]};
assert.deepEqual(guideFrames(plan).map(x=>[x.shape,x.phone,x.word]),[['m','M','map'],['ah','AE','map'],['m','P','map']]);
console.log('PASS: PIN unlock, shared pose persistence, resets, and ordered visual-guide frames.');
