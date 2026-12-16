import assert from 'node:assert/strict';
import {objectQuery,FISH_NAMES,OBJECTS} from '../dist/client/lighting/objects.js';
import {FISH} from '../dist/client/lighting/fish-data.js';
import {DEFAULTS,renderScene,illumination} from '../dist/client/lighting/render.js';
assert.equal(OBJECTS.length,7);assert.equal(FISH_NAMES.length,3);
for(const [object,expected] of [['sphere',4],['egg',4.18],['cylinder',4.15],['cone',4.5]]){
 const q=objectQuery({object});assert(Math.abs(q.hit(0,1,5,0,0,-1).t-expected)<1e-7,`${object} front intersection`);assert(q.contains(0,.8,0));assert(!q.contains(5,5,5));
 assert(illumination(.5,0,-.5,0,1,0,{...DEFAULTS,object}).blocked,`${object} casts a shadow`);
}
assert.deepEqual(OBJECTS.map(o=>o[0]),['sphere','egg','cylinder','cone','fish','pose','hand']);
const egg=objectQuery({object:'egg'});
assert(egg.hit(0,.5,5,0,0,-1).t<egg.hit(0,1.5,5,0,0,-1).t,'Egg is fuller below than above');
const cone=objectQuery({object:'cone'});
assert.equal(cone.hit(0,-1,0,0,1,0).t,1,'Cone has a solid base');
assert.equal(cone.hit(0,1,5,0,0,-1).ny,1/Math.sqrt(5),'Cone side normal slopes upward');
const hashes=[];
for(let fish=0;fish<3;fish++){
 const q=objectQuery({object:'fish',fish});let hits=0;for(let x=-1.5;x<=1.5;x+=.15)for(let y=.1;y<=2;y+=.15){const h=q.hit(x,y,5,0,0,-1);if(h){assert(Object.values(h).every(Number.isFinite));hits++}}assert(hits>10,`Fish ${fish+1} is visible on its own`);
 const p=FISH[fish].positions;assert(Math.abs(Math.min(...p.filter((v,i)=>i%3===1)))<1e-4,'Fish rests on the surface');
 const image=renderScene({...DEFAULTS,object:'fish',fish},90,70);hashes.push(image.pixels.reduce((sum,n,i)=>sum+n*(i%31),0));
}
assert.equal(new Set(hashes).size,3,'Three independently rendered fish choices');
console.log('PASS: seven object choices, primitive intersections and shadows, three distinct separated fish, floor contact.');
