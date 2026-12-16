import assert from 'node:assert/strict';
import {dictionary} from '../dist/client/vendor/cmudict.js';
import {analyzeSentence,frameAt,guideText} from '../dist/client/sentence.js';
import {POSES} from '../dist/client/poses.js';
const p=analyzeSentence('My phone can ship.',dictionary);
assert.deepEqual(p.words[0].steps.map(s=>s.shape),['m','ah','ee']);
assert.equal(p.words[1].steps[0].shape,'f');
assert.equal(p.words[3].steps[0].shape,'ch');
assert.equal(frameAt(p,0).shape,'m');
assert.equal(frameAt(p,p.duration),null);
for(const f of p.frames){assert.ok(POSES[f.shape]);assert.ok(f.end>f.start)}
assert.equal(analyzeSentence("don't",dictionary).unknown.length,0);
const luzia=analyzeSentence('Luzia',dictionary);assert.equal(luzia.unknown.length,0);assert.equal(luzia.words[0].pronunciation,'L UW1 Z IY0 AH0');assert.deepEqual(luzia.words[0].steps.map(s=>s.shape),['l','oo','s','ee','ah']);
assert.deepEqual(analyzeSentence('xyzqv 123',dictionary).unknown,['xyzqv','123']);
assert.throws(()=>analyzeSentence('',dictionary));
assert.throws(()=>analyzeSentence('...',dictionary));
assert.throws(()=>analyzeSentence('a'.repeat(301),dictionary));
const guide=guideText(p);assert.ok(guide.includes('2. phone'));assert.ok(guide.includes('F ->'));assert.ok(guide.includes('MOUTH SHAPES USED'));
console.log('Sentence pronunciation, ordered visemes, timing, unknown words and TXT guide passed.');
