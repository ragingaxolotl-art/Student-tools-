import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { dictionary } from '../dist/client/vendor/cmudict.js';
import {
  forms, prompts, moods, generate, freshPoem, syllables, rhymes, nextLines, useDictionary
} from '../dist/client/poem-generator/verse.js';
import { details, promptFields } from '../dist/client/poem-generator/prompts.js';
import { plainText } from '../dist/client/poem-generator/export.js';

const seed = {topic:'dragon',detail:'curious',place:'library',mood:'dreamy',shape:'diamond',count:3};
const lines = draft=>draft.body.split('\n').filter(Boolean);
const counts = {
  quick:12, free:10, line:1, haiku:3, acrostic:6, cinquain:5, tanka:5, limerick:5, couplets:6,
  sonnet:14, villanelle:19, narrative:12, love:8, concrete:9, alliteration:5
};
useDictionary(dictionary);

test('the picker offers all 14 forms and the alliteration tool',()=>{
  assert.deepEqual(Object.keys(forms).sort(),Object.keys(counts).sort());
  for (const [form,n] of Object.entries(counts)) {
    const d=generate({...seed,form});
    assert.equal(lines(d).length,n,form);
    assert.ok(d.title && !/undefined|null|\[object /.test(d.body));
    assert.match(d.title+'\n'+d.body,/dragon/i,form);
  }
});

test('each format can give the same prompt different poems, independent of the title', t=>{
  // A repeatable pseudo-random sequence keeps the variation check reproducible.
  let state=53;
  t.mock.method(Math,'random',()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296));
  for (const form of Object.keys(forms)) {
    const input={...seed,form,words:Object.fromEntries(promptFields(form,seed.count).map(k=>[k,details[k][1]]))};
    const history=[];
    for (let n=0;n<30;n++) {
      const draft=freshPoem(input,history);
      assert.notEqual(draft.body,history[0]?.body,form);
      history.unshift({input,...draft});
    }
    assert.equal(new Set(history.map(d=>d.body)).size,30,form);
  }
});

test('haiku and tanka follow their syllable patterns with every preset and long prompts',()=>{
  for (const [topic,detail,place] of [...prompts,['a mysterious invisible dragon','iridescent','an extraordinary planet'],['breeze','soft','lake']]) {
    for (const mood of Object.keys(moods)) {
      for (const form of ['haiku','tanka']) {
        const draft=generate({topic,detail,place,mood,form});
        assert.deepEqual(lines(draft).map(syllables),form==='haiku'?[5,7,5]:[5,7,5,7,7],draft.body);
      }
    }
  }
});
test('acrostic uses the topic including its article and omits spaces and punctuation',()=>{
  for (const topic of ['The Moon','River otter','R-E-D','Quartz','Été','a fox','Supercalifragilistic']) {
    const d=generate({...seed,form:'acrostic',topic});
    assert.equal(lines(d).map(line=>line[0]).join(''),topic.toUpperCase().replace(/[^\p{L}]/gu,''));
  }
  for (const topic of ['   ','123','?','x'.repeat(33)]) assert.throws(()=>generate({...seed,form:'acrostic',topic}));
});
test('sonnets use seven rhymes, limericks use two, and each pair of couplets rhymes',()=>{
  function endings(d) {
    return lines(d).map(s=>{
      const key=s.toLowerCase().match(/[a-z]+/g).at(-1);
      const pronunciation=dictionary[key].split(' ');
      return pronunciation.slice(pronunciation.findLastIndex(word=>/[12]$/.test(word))).join(' ').replace(/\d/g,'');
    });
  }
  function scheme(d) {
    const ends=endings(d);
    const distinct=[...new Set(ends)];
    return ends.map(e=>'ABCDEFGH'[distinct.indexOf(e)]).join('');
  }
  for (const mood of Object.keys(moods)) {
    for (const [topic,detail,place] of prompts) {
      const input={topic,detail,place,mood};
      const sonnet=generate({...input,form:'sonnet'});
      assert.equal(scheme(sonnet),'ABABCDCDEFEFGG',sonnet.body);
      assert.deepEqual(lines(sonnet).map(syllables),Array(14).fill(10),sonnet.body);
      const limerick=generate({...input,form:'limerick'});
      assert.equal(scheme(limerick),'AABBA',limerick.body);
      for (const form of ['quick','couplets']) {
        const couplets=generate({...input,form,count:6});
        const ends=endings(couplets);
        for (let i=0;i<ends.length;i+=2) assert.equal(ends[i],ends[i+1],couplets.body);
      }
    }
  }
});
test('villanelle refrains and didactic cinquain word counts',()=>{
  const poem=lines(generate({...seed,form:'villanelle'}));
  for (const i of [5,11,17]) assert.equal(poem[i],poem[0]);
  for (const i of [8,14,18]) assert.equal(poem[i],poem[2]);
  for (const mood of Object.keys(moods)) {
    const five=lines(generate({...seed,form:'cinquain',mood}));
    assert.deepEqual(five.map(l=>l.split(/\s+/).length),[1,2,3,4,1]);
  }
});
test('custom length, shapes, line suggestions and letter choices',()=>{
  for (const count of [1,2,3,4,5,6]) {
    assert.equal(generate({...seed,form:'free',count}).body.split('\n\n').length,count);
    assert.equal(lines(generate({...seed,form:'couplets',count})).length,count*2);
  }
  for (const shape of ['diamond','hourglass']) assert.equal(generate({...seed,form:'concrete',shape}).center,true);
  const character=generate({...seed,form:'limerick',character:'name',topic:'remy'});
  assert.match(character.body,/^Curious Remy .*\n.*\n.*\n.*\nThey /);
  const first=generate({...seed,form:'line'}).body;
  const options=nextLines(seed,first);
  assert.equal(options.length,3);
  assert.ok(!options.includes(first));
  for (const topic of 'abcdefghijklmnopqrstuvwxyz') assert.match(generate({...seed,form:'alliteration',topic}).title,new RegExp(topic,'i'));
});
test('word tools use sounds and plain text preserves stanza breaks and literal input',()=>{
  assert.ok(rhymes('white').includes('night'));
  assert.ok(rhymes('fox').includes('box'));
  assert.ok(rhymes('spoon').includes('moon'));
  assert.ok(!rhymes('moon').includes('moon'));
  assert.equal(syllables('An invisible dragon'),7);
  const draft={title:'A & B',author:'Writer',body:'The <stars>\nshine\n\non us.'};
  assert.equal(plainText(draft),'A & B\nby Writer\n\nThe <stars>\nshine\n\non us.');
  assert.equal(plainText({...draft,author:''}),'A & B\n\n'+draft.body);
});
test('navigation reaches the same generator from both site menus and Lab Sim',()=>{
  const content=file=>readFileSync(new URL(file,import.meta.url),'utf8');
  assert.ok(content('../dist/client/lab-sim/index.html').includes('/Student-tools-/digital-media-resources/poem-generator/'));
  assert.ok(content('../dist/client/version-nav.js').includes("['poem-generator/','Poem Generator',isPoem]"));
  assert.ok(content('../../site-overrides/version-nav.js').includes("'digital-media-resources/poem-generator/'"));
  for(const file of ['index.html','prompts.js','app.js','poem.css','icons.js','verse.js','export.js','quill.svg','forest.webp','coast.webp','sky.webp'])
    assert.ok(existsSync(new URL('../dist/client/poem-generator/'+file,import.meta.url)),file);
});

test('all nine Quick poem inputs appear in the body, with fresh lines on repeated clicks',t=>{
  let state=431;
  t.mock.method(Math,'random',()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296));
  const input={...seed,form:'quick',count:2,words:{
    quality:'fierce',animal:'gecko',action:'skating',color:'emerald',object:'telescope',sound:'squeak'
  }};
  const history=[];
  for(let i=0;i<30;i++) {
    const draft=freshPoem(input,history);
    for (const word of [input.topic,input.place,input.detail,...Object.values(input.words)])
      assert.ok(draft.body.toLowerCase().includes(word),word+' missing from '+draft.body);
    assert.equal(lines(draft).length,8);
    if (history.length) assert.ok(lines(draft).filter(l=>lines(history[0]).includes(l)).length<=1,draft.body);
    history.unshift({...draft,input});
  }
  assert.ok(new Set(history.flatMap(lines)).size>150);
  for(const count of [2,3,4,5,6]) assert.equal(lines(generate({...input,count})).length,4*count);
});

test('longer forms incorporate every extra prompt in the poem',()=>{
  for(const form of ['couplets','quick','narrative','free','sonnet','villanelle','limerick','love','alliteration','concrete']){
    for (const count of [1,3,6]) {
      const words=Object.fromEntries(promptFields(form,count).map(k=>[k,details[k][1]]));
      const d=generate({...seed,form,count,words});
      for (const word of Object.values(words)) {
        assert.ok(d.body.toLowerCase().includes(word.toLowerCase()),form+' missing '+word);
      }
    }
  }
  assert.equal(promptFields('couplets',6).length,12);
});
