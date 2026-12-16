import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import worker from '../dist/server/index.js';
import {POSES} from '../dist/client/poses.js';
class FakeDb{
  rows=new Map();
  prepare(sql){const db=this;return{args:[],bind(...args){this.args=args;return this},async all(){return{results:[...db.rows].map(([viseme_id,values_json])=>({viseme_id,values_json}))}},async run(){if(sql.startsWith('INSERT'))db.rows.set(this.args[0],this.args[1]);else if(sql.includes('NOT LIKE')){for(const key of db.rows.keys())if(!key.includes(':'))db.rows.delete(key)}else if(sql.includes('LIKE')){const prefix=String(this.args[0]||'').replace('%','');for(const key of db.rows.keys())if(key.startsWith(prefix))db.rows.delete(key)}else if(sql.includes('WHERE viseme_id'))db.rows.delete(this.args[0]);else if(sql.startsWith('DELETE'))db.rows.clear();return{success:true}}}}
}
const assetPaths=[],db=new FakeDb(),assets={fetch:async request=>{const path=new URL(request.url).pathname;assetPaths.push(path);return path.endsWith('/index.html')?new Response('asset-ok'):new Response('not-found',{status:404})}},env={DB:db,ASSETS:assets,PRESET_PIN_HASH:createHash('sha256').update('2468').digest('hex')},call=(path,options={})=>worker.fetch(new Request('https://example.test'+path,{...options,headers:{origin:'https://example.test','content-type':'application/json',...(options.headers||{})}}),env);
const noSecret=await worker.fetch(new Request('https://example.test/api/presets/unlock',{method:'POST',body:JSON.stringify({pin:'2468'})}),{DB:db});
assert.equal(noSecret.status,403,'Unconfigured Worker rejects edits');
let response=await call('/api/presets');assert.equal(response.status,200);assert.deepEqual((await response.json()).presets,{});
const oldPose={...POSES.s.values};delete oldPose.lowerSkinDepth;db.rows.set('s',JSON.stringify(oldPose));response=await call('/api/presets');assert.equal((await response.json()).presets.s.lowerSkinDepth,0,'older shared poses receive the new skin default');db.rows.clear();
response=await call('/api/presets/s',{method:'PUT',body:JSON.stringify({pin:'0000',values:POSES.s.values})});assert.equal(response.status,403);
response=await call('/api/presets/s',{method:'PUT',body:JSON.stringify({pin:'2468',values:{...POSES.s.values,jaw:.27}})});assert.equal(response.status,200);
response=await call('/api/presets');assert.equal((await response.json()).presets.s.jaw,.27);
response=await call('/api/presets',{headers:{'x-viseme-version':'v16'}});assert.deepEqual((await response.json()).presets,{},'Version 16 starts with its improved built-in defaults');
response=await call('/api/presets/m',{method:'PUT',headers:{'x-viseme-version':'v16'},body:JSON.stringify({pin:'2468',values:{...POSES.m.values,width:.52}})});assert.equal(response.status,200);assert.ok(db.rows.has('v16:m'));
response=await call('/api/presets',{headers:{'x-viseme-version':'v16'}});assert.equal((await response.json()).presets.m.width,.52,'Version 16 saved poses use a separate namespace');
response=await call('/api/presets/s',{method:'DELETE',body:JSON.stringify({pin:'2468'})});assert.equal(response.status,200);assert.equal(db.rows.has('s'),false);assert.equal(db.rows.has('v16:m'),true,'Deleting an older pose does not remove Version 16');
response=await call('/api/presets',{method:'DELETE',headers:{'x-viseme-version':'v16'},body:JSON.stringify({pin:'2468'})});assert.equal(response.status,200);assert.equal(db.rows.size,0);
response=await call('/');assert.equal(response.status,200);assert.equal(await response.text(),'asset-ok');assert.equal(assetPaths.at(-1),'/index.html');
response=await call('/versions/v11/');assert.equal(response.status,200);assert.equal(assetPaths.at(-1),'/versions/v11/index.html');
console.log('PASS: shared viseme worker reads publicly, rejects a wrong PIN, saves and resets globally, and resolves homepage and version assets.');
